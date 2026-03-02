<template>
  <div class="catalog-page">
    <!-- Restaurant Details View -->
    <RestaurantDetails
      v-if="showDetails && selectedRestaurantId"
      :restaurantId="selectedRestaurantId"
      :user="user"
      @close="closeDetails"
      @navigate="navigateToRestaurant"
      @show-auth="showAuthModal = true"
    />

    <!-- User Profile View -->
    <UserProfile
      v-else-if="showProfile && user"
      :user="user"
      :userProfile="userProfile"
      @close="showProfile = false"
      @view-restaurant="viewRestaurantFromProfile"
      @profile-updated="handleProfileUpdated"
    />

    <!-- Bookings Page View -->
    <BookingsPage
      v-else-if="showBookings && user"
      :user="user"
      @close="showBookings = false"
      @view-restaurant="viewRestaurantFromProfile"
    />

    <!-- Admin Panel View -->
    <AdminPanel
      v-else-if="showAdmin && isAdmin"
      :user="user"
      @close="showAdmin = false"
    />

    <!-- Catalog View -->
    <template v-else>
      <!-- Auth Modal -->
      <AuthModal
        v-if="showAuthModal"
        @close="showAuthModal = false"
        @success="handleAuthSuccess"
      />

      <!-- Edit Modal -->
      <RestaurantEditModal
        v-if="showEditModal"
        :restaurant="editingRestaurant"
        @close="showEditModal = false"
        @success="handleEditSuccess"
      />

      <!-- Header -->
      <header class="page-header">
        <div class="container">
          <div class="header-content">
            <div class="logo-area">
              <h1> Каталог ресторанов</h1>
            </div>
            <div class="auth-area">
              <div v-if="user" class="user-info">
                <span class="user-email">{{ user.email }}</span>
                <span v-if="isAdmin" class="admin-badge">Админ</span>
                <button v-if="isAdmin" @click="showAdmin = true" class="btn-auth btn-admin">Админ-панель</button>
                <button @click="showBookings = true" class="btn-auth btn-bookings">Бронирования</button>
                <button @click="showProfile = true" class="btn-auth btn-profile">Личный кабинет</button>
                <button @click="handleLogout" class="btn-auth">Выйти</button>
              </div>
              <button v-else @click="showAuthModal = true" class="btn-auth">Войти</button>
            </div>
          </div>
          <p class="subtitle">Найдите идеальное место для вашего следующего визита</p>
        </div>
      </header>

      <!-- Main Content -->
      <div class="container">
        <div class="content-wrapper">
          <!-- Sidebar with Filters -->
          <aside class="sidebar">
            <FiltersPanel
              :filters="filters"
              @update:filters="handleFiltersChange"
            />
          </aside>

          <!-- Main Content Area -->
          <main class="main-content">
            <!-- Admin Panel -->
            <div v-if="isAdmin" class="admin-panel">
              <h3>Панель администратора</h3>
              <button @click="openAddRestaurant" class="btn-add-restaurant">
                Добавить ресторан
              </button>
            </div>

            <!-- Search Bar -->
            <SearchBar
              v-model="searchQuery"
              :results-count="restaurants.length"
              :show-results="!!searchQuery"
              @search="handleSearch"
            />
            <!-- Loading State -->
            <div v-if="loading && !restaurants.length" class="loading-state">
              <div class="spinner"></div>
              <p>Загрузка ресторанов...</p>
            </div>

            <!-- Empty State -->
            <div v-else-if="!loading && !restaurants.length" class="empty-state">
              <div class="empty-icon"></div>
              <h3>Ничего не найдено</h3>
              <p>Попробуйте изменить параметры поиска или фильтры</p>
              <button @click="resetAll" class="btn-reset">
                Сбросить все фильтры
              </button>
            </div>

            <!-- Restaurants Grid -->
            <div v-else class="restaurants-grid">
              <RestaurantCard
                v-for="restaurant in restaurants"
                :key="restaurant.id"
                :restaurant="restaurant"
                :isAdmin="isAdmin"
                @click="viewRestaurant"
                @book="bookRestaurant"
                @details="viewRestaurantDetails"
                @edit="editRestaurant"
              />
            </div>

            <!-- Load More Button -->
            <div v-if="hasMore && !searchQuery" class="load-more-section">
              <button
                @click="loadMore"
                :disabled="loading"
                class="btn-load-more"
              >
                <span v-if="loading">
                  <span class="spinner-small"></span>
                  Загрузка...
                </span>
                <span v-else>
                  Показать еще
                </span>
              </button>
            </div>

            <!-- Results Count -->
            <div class="results-info" v-if="restaurants.length">
              <p>Показано ресторанов: {{ restaurants.length }}</p>
            </div>
          </main>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase/config';
import RestaurantCard from './RestaurantCard.vue';
import SearchBar from './SearchBar.vue';
import FiltersPanel from './FiltersPanel.vue';
import AuthModal from './AuthModal.vue';
import RestaurantEditModal from './RestaurantEditModal.vue';
import RestaurantDetails from './RestaurantDetails.vue';
import UserProfile from './UserProfile.vue';
import BookingsPage from './BookingsPage.vue';
import AdminPanel from './AdminPanel.vue';
import { restaurantsService, usersService } from '../firebase/services.js';

const restaurants = ref([]);
const loading = ref(false);
const searchQuery = ref('');
const hasMore = ref(true);
const lastDoc = ref(null);
const isRealtimeEnabled = ref(true);
let realtimeUnsubscribe = null;

const user = ref(null);
const userProfile = ref(null);
const showAuthModal = ref(false);
const showEditModal = ref(false);
const editingRestaurant = ref(null);

const showDetails = ref(false);
const selectedRestaurantId = ref(null);
const showProfile = ref(false);
const showBookings = ref(false);
const showAdmin = ref(false);

const isAdmin = computed(() => {
  return userProfile.value?.role === 'admin';
});

const filters = ref({
  category: '',
  minRating: null,
  priceRange: null,
  tags: [],
  sortBy: 'createdAt-desc'
});

const loadRestaurants = async (append = false) => {
  if (loading.value) return;

  loading.value = true;

  try {
    const [sortBy, sortOrder] = filters.value.sortBy.split('-');

    console.log('Загрузка с фильтрами:', {
      category: filters.value.category,
      minRating: filters.value.minRating,
      priceRange: filters.value.priceRange,
      tags: filters.value.tags,
      sortBy,
      sortOrder
    });

    const result = await restaurantsService.filter(filters.value, {
      limit: 12,
      lastDoc: append ? lastDoc.value : null,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    console.log('Получено ресторанов:', result.restaurants.length);

    if (append) {
      restaurants.value = [...restaurants.value, ...result.restaurants];
    } else {
      restaurants.value = result.restaurants;
    }

    lastDoc.value = result.lastDoc;
    hasMore.value = result.hasMore;
  } catch (error) {
    console.error('Ошибка загрузки ресторанов:', error);
  } finally {
    loading.value = false;
  }
};

const loadMore = () => {
  loadRestaurants(true);
};

const handleSearch = async (query) => {
  if (!query.trim()) {
    loadRestaurants();
    return;
  }

  loading.value = true;

  try {
    const results = await restaurantsService.search(query, { limit: 50 });
    restaurants.value = applyFiltersLocally(results);
    hasMore.value = false;
  } catch (error) {
    console.error('Ошибка поиска:', error);
  } finally {
    loading.value = false;
  }
};

const handleFiltersChange = async (newFilters) => {
  filters.value = newFilters;
  lastDoc.value = null;

  if (searchQuery.value) {
    handleSearch(searchQuery.value);
  } else {
    loadRestaurants();
  }
};

const applyFiltersLocally = (items) => {
  let filtered = [...items];

  if (filters.value.category) {
    filtered = filtered.filter(r => r.category === filters.value.category);
  }

  if (filters.value.minRating) {
    filtered = filtered.filter(r => r.rating >= filters.value.minRating);
  }

  if (filters.value.priceRange) {
    filtered = filtered.filter(r => r.priceRange === filters.value.priceRange);
  }

  if (filters.value.tags?.length) {
    filtered = filtered.filter(r => {
      return filters.value.tags.every(tag => r.tags?.includes(tag));
    });
  }

  const [sortBy, sortOrder] = filters.value.sortBy.split('-');
  filtered.sort((a, b) => {
    const aVal = a[sortBy] || '';
    const bVal = b[sortBy] || '';

    if (sortOrder === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  return filtered;
};

const resetAll = () => {
  searchQuery.value = '';
  filters.value = {
    category: '',
    minRating: null,
    priceRange: null,
    tags: [],
    sortBy: 'createdAt-desc'
  };
  loadRestaurants();
};

const setupRealtime = () => {
  if (realtimeUnsubscribe) {
    realtimeUnsubscribe();
  }

  realtimeUnsubscribe = restaurantsService.subscribeToChanges((updatedRestaurants) => {
    if (!searchQuery.value) {
      restaurants.value = updatedRestaurants.slice(0, restaurants.value.length || 12);
    }
  });
};

const viewRestaurant = (restaurant) => {
  selectedRestaurantId.value = restaurant.id;
  showDetails.value = true;
};

const bookRestaurant = (restaurant) => {
  selectedRestaurantId.value = restaurant.id;
  showDetails.value = true;
};

const viewRestaurantDetails = (restaurant) => {
  selectedRestaurantId.value = restaurant.id;
  showDetails.value = true;
};

const closeDetails = () => {
  showDetails.value = false;
  selectedRestaurantId.value = null;
};

const navigateToRestaurant = (restaurantId) => {
  selectedRestaurantId.value = restaurantId;
  showDetails.value = true;
};

const viewRestaurantFromProfile = (restaurantId) => {
  showProfile.value = false;
  selectedRestaurantId.value = restaurantId;
  showDetails.value = true;
};

const handleProfileUpdated = async () => {
  if (user.value) {
    await loadUserProfile(user.value.uid);
  }
};

const editRestaurant = (restaurant) => {
  editingRestaurant.value = restaurant;
  showEditModal.value = true;
};

const openAddRestaurant = () => {
  editingRestaurant.value = null;
  showEditModal.value = true;
};

const handleEditSuccess = () => {
  loadRestaurants();
};

const handleLogout = async () => {
  try {
    await signOut(auth);
    userProfile.value = null;
  } catch (error) {
    console.error('Logout error:', error);
  }
};

const handleAuthSuccess = async () => {
  if (user.value) {
    await loadUserProfile(user.value.uid);
  }
};

const loadUserProfile = async (authId) => {
  try {
    const customId = await usersService.getCustomIdByAuthId(authId);

    if (customId) {
      const profile = await usersService.getById(customId);
      userProfile.value = profile;
    } else {
      console.warn('Маппинг authId -> customId не найден для:', authId);
      userProfile.value = null;
    }
  } catch (error) {
    console.error('Error loading user profile:', error);
    userProfile.value = null;
  }
};

onMounted(() => {
  loadRestaurants();
  setupRealtime();

  onAuthStateChanged(auth, async (currentUser) => {
    user.value = currentUser;
    if (currentUser) {
      await loadUserProfile(currentUser.uid);
    } else {
      userProfile.value = null;
    }
  });
});

onUnmounted(() => {
  if (realtimeUnsubscribe) {
    realtimeUnsubscribe();
  }
});

watch(() => filters.value.sortBy, () => {
  if (!searchQuery.value) {
    lastDoc.value = null;
    loadRestaurants();
  }
});
</script>

<style scoped>
.catalog-page {
  min-height: 100vh;
  background: #111;
  color: #eee;
}

.page-header {
  background: #000;
  color: #ff9800;
  padding: 20px 0;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo-area {
  text-align: left;
}

.auth-area {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
  color: #eee;
}

.user-email {
  font-size: 14px;
}

.admin-badge {
  background: #9c27b0;
  color: #fff;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: bold;
}

.btn-auth {
  background: transparent;
  border: 1px solid #ff9800;
  color: #ff9800;
  padding: 8px 20px;
  border-radius: 24px;
  transition: all 0.3s;
  cursor: pointer;
}

.btn-auth:hover {
  background: #ff9800;
  color: #000;
}

.btn-profile {
  background: #ff9800;
  color: #000;
  font-weight: 600;
}

.btn-profile:hover {
  background: #ffa726;
  color: #000;
}

.btn-bookings {
  background: transparent;
  border-color: #ff9800;
  color: #ff9800;
  font-weight: 600;
}

.btn-bookings:hover {
  background: #ff9800;
  color: #000;
}

.btn-admin {
  background: #111;
  border-color: #ff9800;
  color: #ff9800;
  font-weight: 700;
}

.btn-admin:hover {
  background: #ff9800;
  color: #000;
}

.page-header h1 {
  font-size: 2.5rem;
  margin-bottom: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.subtitle {
  font-size: 1.2rem;
  opacity: 0.9;
  color: #ddd;
}

.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
}

.content-wrapper {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 30px;
  margin-top: -40px;
  position: relative;
  padding-bottom: 60px;
}

.sidebar {
  z-index: 10;
}

.main-content {
  min-height: 600px;
}

.realtime-indicator {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #222;
  border: 1px solid #ff9800;
  padding: 8px 16px;
  border-radius: 4px;
  margin-bottom: 20px;
  font-size: 0.9rem;
  color: #ff9800;
}

.pulse {
  width: 8px;
  height: 8px;
  background: #ff9800;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
}

.loading-state, .empty-state {
  text-align: center;
  padding: 80px 20px;
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 20px;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #333;
  border-top: 4px solid #ff9800;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-state p {
  color: #aaa;
  font-size: 1.1rem;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 20px;
}

.empty-state h3 {
  color: #ff9800;
  font-size: 1.5rem;
  margin-bottom: 12px;
}

.empty-state p {
  color: #aaa;
  margin-bottom: 24px;
}

.btn-reset {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 12px 32px;
  border-radius: 24px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
  text-transform: uppercase;
}

.btn-reset:hover {
  background: #ffa726;
}

.restaurants-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
  margin-bottom: 40px;
}

.load-more-section {
  text-align: center;
  margin: 40px 0;
}

.btn-load-more {
  background: transparent;
  color: #ff9800;
  border: 1px solid #ff9800;
  padding: 14px 48px;
  border-radius: 24px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-transform: uppercase;
}

.btn-load-more:hover:not(:disabled) {
  background: #ff9800;
  color: #000;
}

.btn-load-more:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner-small {
  width: 16px;
  height: 16px;
  border: 2px solid #333;
  border-top: 2px solid #ff9800;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  display: inline-block;
}

.results-info {
  text-align: center;
  color: #888;
  font-size: 0.95rem;
  padding: 20px;
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 16px;
}

.admin-panel {
  background: #1a1a1a;
  border: 1px solid #9c27b0;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
}

.admin-panel h3 {
  color: #9c27b0;
  margin-bottom: 15px;
  font-size: 1.1rem;
}

.btn-add-restaurant {
  background: #9c27b0;
  color: #fff;
  border: none;
  padding: 12px 24px;
  border-radius: 24px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add-restaurant:hover {
  background: #7b1fa2;
}

@media (max-width: 1024px) {
  .content-wrapper {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: static;
  }
}

@media (max-width: 768px) {
  .page-header h1 {
    font-size: 2rem;
  }

  .subtitle {
    font-size: 1rem;
  }

  .restaurants-grid {
    grid-template-columns: 1fr;
  }
}
</style>
