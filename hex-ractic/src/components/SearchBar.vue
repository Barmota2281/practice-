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
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 0 16px;
  transition: box-shadow 0.3s ease;
}

.search-input-wrapper:focus-within {
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
}

.search-icon {
  font-size: 1.2rem;
  margin-right: 12px;
  color: #666;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  padding: 16px 8px;
  font-size: 1rem;
  color: #333;
}

.search-input::placeholder {
  color: #999;
}

.clear-btn {
  background: #f0f0f0;
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  transition: all 0.2s ease;
  font-size: 1rem;
}

.clear-btn:hover {
  background: #e0e0e0;
  color: #333;
}

.search-results {
  margin-top: 12px;
  background: white;
  border-radius: 8px;
  padding: 12px 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.results-header {
  color: #666;
  font-size: 0.9rem;
}
</style>
