<template>
  <div class="catalog-page">
    <RestaurantEditModal
      v-if="showEditModal"
      :restaurant="editingRestaurant"
      @close="showEditModal = false"
      @success="handleEditSuccess"
    />

    <header class="page-header">
      <div class="container">
        <div class="header-content">
          <div class="logo-area">
            <h1>Каталог ресторанов</h1>
          </div>
          <div class="auth-area">
            <div v-if="user" class="user-info">
              <span class="user-email">{{ user.email }}</span>
              <span v-if="isAdmin" class="admin-badge">Админ</span>
              <button v-if="isAdmin" @click="router.push('/admin')" class="btn-auth btn-admin">Админ-панель</button>
              <button @click="router.push('/bookings')" class="btn-auth btn-bookings">Бронирования</button>
              <button @click="router.push('/profile')" class="btn-auth btn-profile">Личный кабинет</button>
              <button @click="handleLogout" class="btn-auth">Выйти</button>
            </div>
            <button v-else @click="router.push('/login')" class="btn-auth">Войти</button>
          </div>
        </div>
        <p class="subtitle">Найдите идеальное место для вашего следующего визита</p>
      </div>
    </header>

    <div class="container">
      <div class="content-wrapper">
        <aside class="sidebar">
          <FiltersPanel
            :filters="filters"
            @update:filters="handleFiltersChange"
          />
        </aside>

        <main class="main-content">
          <div v-if="isAdmin" class="admin-panel-bar">
            <h3>Панель администратора</h3>
            <button @click="openAddRestaurant" class="btn-add-restaurant">Добавить ресторан</button>
          </div>

          <SearchBar
            v-model="searchQuery"
            :results-count="restaurants.length"
            :show-results="!!searchQuery"
            @search="handleSearch"
          />

          <div v-if="loading && !restaurants.length" class="loading-state">
            <div class="spinner"></div>
            <p>Загрузка ресторанов...</p>
          </div>

          <div v-else-if="!loading && !restaurants.length" class="empty-state">
            <div class="empty-icon"></div>
            <h3>Ничего не найдено</h3>
            <p>Попробуйте изменить параметры поиска или фильтры</p>
            <button @click="resetAll" class="btn-reset">Сбросить все фильтры</button>
          </div>

          <div v-else class="restaurants-grid">
            <RestaurantCard
              v-for="restaurant in restaurants"
              :key="restaurant.id"
              :restaurant="restaurant"
              :isAdmin="isAdmin"
              @click="viewRestaurant"
              @book="viewRestaurant"
              @details="viewRestaurant"
              @edit="editRestaurant"
            />
          </div>

          <div v-if="hasMore && !searchQuery" class="load-more-section">
            <button @click="loadMore" :disabled="loading" class="btn-load-more">
              <span v-if="loading"><span class="spinner-small"></span> Загрузка...</span>
              <span v-else>Показать ещё</span>
            </button>
          </div>

          <div class="results-info" v-if="restaurants.length">
            <p>Показано ресторанов: {{ restaurants.length }}</p>
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase/config';
import RestaurantCard from '../components/RestaurantCard.vue';
import SearchBar from '../components/SearchBar.vue';
import FiltersPanel from '../components/FiltersPanel.vue';
import RestaurantEditModal from '../components/RestaurantEditModal.vue';
import { restaurantsService, usersService } from '../firebase/services.js';

const router = useRouter();

const restaurants = ref([]);
const loading = ref(false);
const searchQuery = ref('');
const hasMore = ref(true);
const lastDoc = ref(null);
let realtimeUnsubscribe = null;

const user = ref(null);
const userProfile = ref(null);
const showEditModal = ref(false);
const editingRestaurant = ref(null);

const isAdmin = computed(() => userProfile.value?.role === 'admin');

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
    const result = await restaurantsService.filter(filters.value, {
      limit: 12,
      lastDoc: append ? lastDoc.value : null,
      sortBy,
      sortOrder
    });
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

const loadMore = () => loadRestaurants(true);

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
  if (filters.value.category) filtered = filtered.filter(r => r.category === filters.value.category);
  if (filters.value.minRating) filtered = filtered.filter(r => r.rating >= filters.value.minRating);
  if (filters.value.priceRange) filtered = filtered.filter(r => r.priceRange === filters.value.priceRange);
  if (filters.value.tags?.length) filtered = filtered.filter(r => filters.value.tags.every(tag => r.tags?.includes(tag)));
  const [sortBy, sortOrder] = filters.value.sortBy.split('-');
  filtered.sort((a, b) => {
    const aVal = a[sortBy] || '';
    const bVal = b[sortBy] || '';
    return sortOrder === 'asc' ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
  });
  return filtered;
};

const resetAll = () => {
  searchQuery.value = '';
  filters.value = { category: '', minRating: null, priceRange: null, tags: [], sortBy: 'createdAt-desc' };
  loadRestaurants();
};

const viewRestaurant = (restaurant) => {
  router.push(`/restaurant/${restaurant.id}`);
};

const editRestaurant = (restaurant) => {
  editingRestaurant.value = restaurant;
  showEditModal.value = true;
};

const openAddRestaurant = () => {
  editingRestaurant.value = null;
  showEditModal.value = true;
};

const handleEditSuccess = () => loadRestaurants();

const handleLogout = async () => {
  try {
    await signOut(auth);
    userProfile.value = null;
  } catch (error) {
    console.error('Logout error:', error);
  }
};

const loadUserProfile = async (authId) => {
  try {
    const customId = await usersService.getCustomIdByAuthId(authId);
    if (customId) {
      userProfile.value = await usersService.getById(customId);
    } else {
      userProfile.value = null;
    }
  } catch (error) {
    console.error('Error loading user profile:', error);
    userProfile.value = null;
  }
};

const setupRealtime = () => {
  if (realtimeUnsubscribe) realtimeUnsubscribe();
  realtimeUnsubscribe = restaurantsService.subscribeToChanges((updatedRestaurants) => {
    if (!searchQuery.value) {
      restaurants.value = updatedRestaurants.slice(0, restaurants.value.length || 12);
    }
  });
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
  if (realtimeUnsubscribe) realtimeUnsubscribe();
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

.logo-area h1 {
  font-size: 2.5rem;
  margin-bottom: 0;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #ff9800;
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
  background: darkred;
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

.subtitle {
  font-size: 1.2rem;
  opacity: 0.9;
  color: #ddd;
  margin-top: 10px;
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

.loading-state,
.empty-state {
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
  transition: background 0.2s;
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
  transition: all 0.2s;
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

.admin-panel-bar {
  background: #1a1a1a;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.admin-panel-bar h3 {
  color: darkred;
  margin: 0;
  font-size: 1.1rem;
}

.btn-add-restaurant {
  background: darkred;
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
  background: red;
}

@media (max-width: 1024px) {
  .content-wrapper {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .logo-area h1 {
    font-size: 1.5rem;
  }

  .subtitle {
    font-size: 1rem;
  }

  .restaurants-grid {
    grid-template-columns: 1fr;
  }

  .user-email {
    display: none;
  }
}
</style>

