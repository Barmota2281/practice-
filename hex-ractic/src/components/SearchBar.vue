<template>
  <div class="search-bar">
    <div class="search-input-wrapper">
      <span class="search-icon">🔍</span>
      <input
        type="text"
        v-model="searchQuery"
        @input="handleSearch"
        placeholder="Поиск ресторанов по названию, описанию или адресу..."
        class="search-input"
      >
      <button
        v-if="searchQuery"
        @click="clearSearch"
        class="clear-btn"
      >
        ✕
      </button>
    </div>

    <div class="search-results" v-if="showResults && searchQuery">
      <div class="results-header">
        <span>Найдено: {{ resultsCount }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  resultsCount: {
    type: Number,
    default: 0
  },
  showResults: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['update:modelValue', 'search']);

const searchQuery = ref(props.modelValue);
let searchTimeout = null;

watch(() => props.modelValue, (newVal) => {
  searchQuery.value = newVal;
});

const handleSearch = () => {
  emit('update:modelValue', searchQuery.value);

  // Debounce поиска
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    emit('search', searchQuery.value);
  }, 300);
};

const clearSearch = () => {
  searchQuery.value = '';
  emit('update:modelValue', '');
  emit('search', '');
};
</script>

<style scoped>
.search-bar {
  margin-bottom: 24px;
}

.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 2px;
  padding: 0 16px;
  transition: border-color 0.2s ease;
}

.search-input-wrapper:focus-within {
  border-color: #ff9800;
}

.search-icon {
  font-size: 1.1rem;
  margin-right: 12px;
  color: #ff9800;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  padding: 14px 8px;
  font-size: 0.95rem;
  color: #eee;
  font-weight: 400;
  background: transparent;
}

.search-input::placeholder {
  color: #666;
}

.clear-btn {
  background: transparent;
  border: none;
  width: 24px;
  height: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  transition: color 0.2s ease;
  font-size: 1rem;
}

.clear-btn:hover {
  color: #ff9800;
}

.search-results {
  margin-top: 12px;
  background: #1a1a1a;
  border: 1px solid #333;
  padding: 10px 16px;
}

.results-header {
  color: #ff9800;
  font-size: 0.85rem;
  font-weight: 400;
}
</style>
