<template>
  <div class="filters-panel">
    <div class="filters-header">
      <h3>🔧 Фильтры</h3>
      <button
        v-if="hasActiveFilters"
        @click="resetFilters"
        class="reset-btn"
      >
        Сбросить все
      </button>
    </div>

    <!-- Категория -->
    <div class="filter-group">
      <label class="filter-label">Категория</label>
      <select v-model="localFilters.category" @change="applyFilters" class="filter-select">
        <option value="">Все категории</option>
        <option value="italian">Итальянская</option>
        <option value="japanese">Японская</option>
        <option value="russian">Русская</option>
        <option value="asian">Азиатская</option>
        <option value="european">Европейская</option>
        <option value="american">Американская</option>
      </select>
    </div>

    <!-- Рейтинг -->
    <div class="filter-group">
      <label class="filter-label">Минимальный рейтинг</label>
      <div class="rating-options">
        <button
          v-for="rating in [3, 4, 4.5]"
          :key="rating"
          @click="selectRating(rating)"
          :class="['rating-btn', { active: localFilters.minRating === rating }]"
        >
          ⭐ {{ rating }}+
        </button>
      </div>
    </div>

    <!-- Ценовой диапазон -->
    <div class="filter-group">
      <label class="filter-label">Ценовой диапазон</label>
      <div class="price-options">
        <button
          v-for="price in [1, 2, 3, 4]"
          :key="price"
          @click="selectPrice(price)"
          :class="['price-btn', { active: localFilters.priceRange === price }]"
        >
          {{ '₽'.repeat(price) }}
        </button>
      </div>
    </div>

    <!-- Теги -->
    <div class="filter-group">
      <label class="filter-label">Особенности</label>
      <div class="tags-list">
        <label
          v-for="tag in availableTags"
          :key="tag"
          class="tag-checkbox"
        >
          <input
            type="checkbox"
            :value="tag"
            v-model="localFilters.tags"
            @change="applyFilters"
          >
          <span>{{ tag }}</span>
        </label>
      </div>
    </div>

    <!-- Сортировка -->
    <div class="filter-group">
      <label class="filter-label">Сортировка</label>
      <select v-model="localFilters.sortBy" @change="applyFilters" class="filter-select">
        <option value="createdAt-desc">Новые первыми</option>
        <option value="createdAt-asc">Старые первыми</option>
        <option value="rating-desc">По рейтингу (↓)</option>
        <option value="rating-asc">По рейтингу (↑)</option>
        <option value="name-asc">По названию (А-Я)</option>
        <option value="name-desc">По названию (Я-А)</option>
      </select>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';

const props = defineProps({
  filters: {
    type: Object,
    default: () => ({
      category: '',
      minRating: null,
      priceRange: null,
      tags: [],
      sortBy: 'createdAt-desc'
    })
  }
});

const emit = defineEmits(['update:filters']);

const availableTags = [
  'Вегетарианское меню',
  'Детское меню',
  'Бизнес-ланч',
  'Доставка',
  'Терраса',
  'Wi-Fi',
  'Парковка',
  'Живая музыка',
  'Караоке',
  'Банкеты'
];

const localFilters = ref({ ...props.filters });

watch(() => props.filters, (newFilters) => {
  localFilters.value = { ...newFilters };
}, { deep: true });

const hasActiveFilters = computed(() => {
  return localFilters.value.category ||
         localFilters.value.minRating ||
         localFilters.value.priceRange ||
         localFilters.value.tags?.length > 0;
});

const selectRating = (rating) => {
  localFilters.value.minRating = localFilters.value.minRating === rating ? null : rating;
  applyFilters();
};

const selectPrice = (price) => {
  localFilters.value.priceRange = localFilters.value.priceRange === price ? null : price;
  applyFilters();
};

const applyFilters = () => {
  emit('update:filters', { ...localFilters.value });
};

const resetFilters = () => {
  localFilters.value = {
    category: '',
    minRating: null,
    priceRange: null,
    tags: [],
    sortBy: 'createdAt-desc'
  };
  applyFilters();
};
</script>

<style scoped>
.filters-panel {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 20px;
}

.filters-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 2px solid #f0f0f0;
}

.filters-header h3 {
  color: #333;
  font-size: 1.2rem;
  margin: 0;
}

.reset-btn {
  background: #f0f0f0;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  color: #666;
  font-size: 0.85rem;
  transition: all 0.2s ease;
}

.reset-btn:hover {
  background: #e0e0e0;
  color: #333;
}

.filter-group {
  margin-bottom: 24px;
}

.filter-label {
  display: block;
  color: #333;
  font-weight: 600;
  margin-bottom: 10px;
  font-size: 0.95rem;
}

.filter-select {
  width: 100%;
  padding: 10px 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 0.95rem;
  color: #333;
  background: white;
  cursor: pointer;
  transition: border-color 0.2s ease;
}

.filter-select:focus {
  outline: none;
  border-color: #667eea;
}

.rating-options, .price-options {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.rating-btn, .price-btn {
  padding: 8px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.9rem;
  color: #666;
}

.rating-btn:hover, .price-btn:hover {
  border-color: #667eea;
  color: #667eea;
}

.rating-btn.active, .price-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-color: #667eea;
  color: white;
}

.tags-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tag-checkbox {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 8px;
  border-radius: 6px;
  transition: background 0.2s ease;
}

.tag-checkbox:hover {
  background: #f8f9fa;
}

.tag-checkbox input {
  margin-right: 10px;
  cursor: pointer;
  width: 18px;
  height: 18px;
}

.tag-checkbox span {
  color: #555;
  font-size: 0.9rem;
}
</style>
