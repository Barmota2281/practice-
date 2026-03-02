<template>
  <div class="filters-panel">
    <div class="filters-header">
      <h3>Фильтры</h3>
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
          {{ '$'.repeat(price) }}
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
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 20px;
  padding: 24px 20px;
  position: sticky;
  top: 20px;
}

.filters-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #333;
}

.filters-header h3 {
  color: #ff9800;
  font-size: 1rem;
  margin: 0;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.reset-btn {
  background: transparent;
  border: 1px solid #333;
  padding: 6px 14px;
  cursor: pointer;
  color: #888;
  font-size: 0.8rem;
  transition: all 0.2s ease;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  border-radius: 20px;
}

.reset-btn:hover {
  border-color: #ff9800;
  color: #ff9800;
}

.filter-group {
  margin-bottom: 28px;
}

.filter-label {
  display: block;
  color: #ddd;
  font-weight: 500;
  margin-bottom: 12px;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.filter-select {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #333;
  border-radius: 12px;
  font-size: 0.9rem;
  color: #eee;
  background: #222;
  cursor: pointer;
  transition: border-color 0.2s ease;
}

.filter-select:focus {
  outline: none;
  border-color: #ff9800;
}

.rating-options, .price-options {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.rating-btn, .price-btn {
  padding: 8px 16px;
  border: 1px solid #333;
  border-radius: 20px;
  background: #222;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.85rem;
  color: #888;
  font-weight: 400;
}

.rating-btn:hover, .price-btn:hover {
  border-color: #ff9800;
  color: #ff9800;
}

.rating-btn.active, .price-btn.active {
  background: #ff9800;
  border-color: #ff9800;
  color: #000;
}

.tags-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tag-checkbox {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 6px 0;
  transition: color 0.2s ease;
}

.tag-checkbox:hover {
  color: #ff9800;
}

.tag-checkbox input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  border: 2px solid #555;
  border-radius: 50%;
  background: #222;
  cursor: pointer;
  margin-right: 10px;
  flex-shrink: 0;
  position: relative;
  transition: all 0.2s ease;
}

.tag-checkbox input[type="checkbox"]:checked {
  background: #ff9800;
  border-color: #ff9800;
}

.tag-checkbox input[type="checkbox"]:checked::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 5px;
  width: 5px;
  height: 9px;
  border: 2px solid #000;
  border-top: none;
  border-left: none;
  transform: rotate(45deg);
}

.tag-checkbox input[type="checkbox"]:hover {
  border-color: #ff9800;
}

.tag-checkbox span {
  color: #888;
  font-size: 0.85rem;
  font-weight: 400;
}

.tag-checkbox input:checked + span {
  color: #ff9800;
  font-weight: 500;
}
</style>
