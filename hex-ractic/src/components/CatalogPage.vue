<template>
  <div class="catalog-page">
    <!-- Header -->
    <header class="page-header">
      <div class="container">
        <h1>🍽️ Каталог ресторанов</h1>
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
          <!-- Search Bar -->
          <SearchBar
            v-model="searchQuery"
            :results-count="restaurants.length"
            :show-results="!!searchQuery"
            @search="handleSearch"
          />

          <!-- Real-time indicator -->
          <div class="realtime-indicator" v-if="isRealtimeEnabled">
            <span class="pulse"></span>
            <span>Обновления в реальном времени</span>
          </div>

          <!-- Loading State -->
          <div v-if="loading && !restaurants.length" class="loading-state">
            <div class="spinner"></div>
            <p>Загрузка ресторанов...</p>
          </div>

          <!-- Empty State -->
          <div v-else-if="!loading && !restaurants.length" class="empty-state">
            <div class="empty-icon">🔍</div>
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
              @click="viewRestaurant"
              @book="bookRestaurant"
              @details="viewRestaurantDetails"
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
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import RestaurantCard from './RestaurantCard.vue';
import SearchBar from './SearchBar.vue';
import FiltersPanel from './FiltersPanel.vue';
import { restaurantsService } from '../firebase/services.js';

// State
const restaurants = ref([]);
const loading = ref(false);
const searchQuery = ref('');
const hasMore = ref(true);
const lastDoc = ref(null);
const isRealtimeEnabled = ref(true);
let realtimeUnsubscribe = null;

const filters = ref({
  category: '',
  minRating: null,
  priceRange: null,
  tags: [],
  sortBy: 'createdAt-desc'
});

// Load initial restaurants
const loadRestaurants = async (append = false) => {
  if (loading.value) return;

  loading.value = true;

  try {
    const [sortBy, sortOrder] = filters.value.sortBy.split('-');

    const result = await restaurantsService.getAll({
      limit: 12,
      lastDoc: append ? lastDoc.value : null,
      sortBy: sortBy,
      sortOrder: sortOrder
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

// Load more restaurants (pagination)
const loadMore = () => {
  loadRestaurants(true);
};

// Handle search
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

// Handle filters change
const handleFiltersChange = async (newFilters) => {
  filters.value = newFilters;
  lastDoc.value = null;

  if (searchQuery.value) {
    // Если активен поиск, применяем фильтры локально
    handleSearch(searchQuery.value);
  } else {
    // Иначе загружаем с сервера
    loadRestaurants();
  }
};

// Apply filters locally (for search results)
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

  // Apply sorting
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

// Reset all filters and search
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

// Setup real-time updates
const setupRealtime = () => {
  if (realtimeUnsubscribe) {
    realtimeUnsubscribe();
  }

  realtimeUnsubscribe = restaurantsService.subscribeToChanges((updatedRestaurants) => {
    if (!searchQuery.value) {
      // Обновляем только если нет активного поиска
      restaurants.value = updatedRestaurants.slice(0, restaurants.value.length || 12);
    }
  });
};

// Event handlers
const viewRestaurant = (restaurant) => {
  console.log('View restaurant:', restaurant);
  // TODO: Navigate to restaurant page
};

const bookRestaurant = (restaurant) => {
  console.log('Book restaurant:', restaurant);
  // TODO: Open booking modal
};

const viewRestaurantDetails = (restaurant) => {
  console.log('View details:', restaurant);
  // TODO: Navigate to details page
};

// Lifecycle
onMounted(() => {
  loadRestaurants();
  setupRealtime();
});

onUnmounted(() => {
  if (realtimeUnsubscribe) {
    realtimeUnsubscribe();
  }
});

// Watch for sort changes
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
  background: #111; /* Black background */
  color: #eee;
}

.page-header {
  background: #000;
  color: #ff9800; /* Orange text */
  padding: 60px 20px;
  text-align: center;
  border-bottom: 2px solid #ff9800;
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
  border-radius: 4px;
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
  border-radius: 4px;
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
  border-radius: 4px;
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
  border-radius: 4px;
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
