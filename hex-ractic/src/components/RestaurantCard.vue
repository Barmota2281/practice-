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
      <p class="restaurant-address">{{ restaurant.address }}</p>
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
          {{ '$'.repeat(restaurant.priceRange) }}
        </div>
      </div>

      <div class="card-actions">
        <button class="btn-primary" @click.stop="$emit('book', restaurant)">
          Забронировать
        </button>
        <button class="btn-secondary" @click.stop="$emit('details', restaurant)">
          Подробнее
        </button>
        <button class="btn-admin" v-if="isAdmin" @click.stop="editRestaurant(restaurant)">
           Редактировать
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
  },
  isAdmin: {
    type: Boolean,
    default: false
  }
});

defineEmits(['click', 'book', 'details', 'edit']);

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
  background: #1a1a1a;
  border-radius: 20px;
  overflow: hidden;
  border: 1px solid #333;
  transition: all 0.2s ease;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.restaurant-card:hover {
  border-color: #ff9800;
  box-shadow: 0 4px 20px rgba(255, 152, 0, 0.1);
}

.card-image {
  position: relative;
  width: 100%;
  height: 200px;
  overflow: hidden;
  background: #222;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.9;
  transition: all 0.3s ease;
}

.restaurant-card:hover .card-image img {
  opacity: 1;
  transform: scale(1.05);
}

.rating-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(0, 0, 0, 0.8);
  padding: 4px 12px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
  border: 1px solid #ff9800;
}

.star {
  font-size: 14px;
  color: #ff9800;
}

.rating-value {
  color: #fff;
  font-size: 13px;
}

.card-content {
  padding: 20px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.restaurant-name {
  font-size: 1.2rem;
  color: #ff9800;
  margin-bottom: 6px;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.restaurant-address {
  color: #888;
  font-size: 0.85rem;
  margin-bottom: 12px;
  font-weight: 400;
}

.restaurant-description {
  color: #ccc;
  font-size: 0.9rem;
  line-height: 1.6;
  margin-bottom: 16px;
  flex: 1;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-top: 12px;
  border-top: 1px solid #333;
}

.tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.tag {
  background: transparent;
  color: #888;
  padding: 2px 0;
  font-size: 0.75rem;
  border-bottom: 1px solid #333;
}

.price-range {
  color: #ff9800;
  font-weight: 400;
  font-size: 1rem;
  letter-spacing: 0.05em;
}

.card-actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
}

.btn-admin,
.btn-primary,
.btn-secondary {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: center;
}

.btn-admin {
  background: #9c27b0;
  color: #fff;
}

.btn-admin:hover {
  background: #7b1fa2;
}

.btn-primary {
  background: #ff9800;
  color: #000;
  font-weight: 600;
}

.btn-primary:hover {
  background: #ffa726;
  border-color: #ffa726;
}

.btn-secondary {
  background: transparent;
  color: #ddd;
  border-color: #333;
}

.btn-secondary:hover {
  border-color: #ff9800;
  color: #ff9800;
}
</style>
