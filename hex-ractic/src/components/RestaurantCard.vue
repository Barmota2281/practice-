<template>
  <div class="restaurant-card" @click="$emit('click', restaurant)">
    <div class="card-image">
      <img
        :src="restaurant.images?.[0] || '/placeholder-restaurant.jpg'"
        :alt="restaurant.name"
        @error="handleImageError"
      >
      <div class="rating-badge" v-if="restaurant.rating">
        <span class="star">⭐</span>
        <span class="rating-value">{{ restaurant.rating.toFixed(1) }}</span>
      </div>
    </div>

    <div class="card-content">
      <h3 class="restaurant-name">{{ restaurant.name }}</h3>
      <p class="restaurant-address">📍 {{ restaurant.address }}</p>
      <p class="restaurant-description">{{ truncatedDescription }}</p>

      <div class="card-footer">
        <div class="tags" v-if="restaurant.tags?.length">
          <span
            v-for="tag in restaurant.tags.slice(0, 3)"
            :key="tag"
            class="tag"
          >
            {{ tag }}
          </span>
        </div>

        <div class="price-range" v-if="restaurant.priceRange">
          {{ '₽'.repeat(restaurant.priceRange) }}
        </div>
      </div>

      <div class="card-actions">
        <button class="btn-primary" @click.stop="$emit('book', restaurant)">
          🍽️ Забронировать
        </button>
        <button class="btn-secondary" @click.stop="$emit('details', restaurant)">
          Подробнее
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  restaurant: {
    type: Object,
    required: true
  }
});

defineEmits(['click', 'book', 'details']);

const truncatedDescription = computed(() => {
  const desc = props.restaurant.description || '';
  return desc.length > 120 ? desc.substring(0, 120) + '...' : desc;
});

const handleImageError = (e) => {
  e.target.src = 'https://via.placeholder.com/400x250?text=Ресторан';
};
</script>

<style scoped>
.restaurant-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.restaurant-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.card-image {
  position: relative;
  width: 100%;
  height: 200px;
  overflow: hidden;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.restaurant-card:hover .card-image img {
  transform: scale(1.05);
}

.rating-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(255, 255, 255, 0.95);
  padding: 6px 12px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: bold;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.star {
  font-size: 16px;
}

.rating-value {
  color: #333;
  font-size: 14px;
}

.card-content {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.restaurant-name {
  font-size: 1.3rem;
  color: #333;
  margin-bottom: 8px;
  font-weight: 600;
}

.restaurant-address {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 12px;
}

.restaurant-description {
  color: #555;
  font-size: 0.95rem;
  line-height: 1.5;
  margin-bottom: 16px;
  flex: 1;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.tag {
  background: #f0f0f0;
  color: #666;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
}

.price-range {
  color: #4CAF50;
  font-weight: bold;
  font-size: 1.1rem;
}

.card-actions {
  display: flex;
  gap: 8px;
}

.btn-primary, .btn-secondary {
  flex: 1;
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.9rem;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f0f0f0;
  color: #333;
}

.btn-secondary:hover {
  background: #e0e0e0;
}
</style>
