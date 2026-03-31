<template>
  <div class="restaurant-details" v-if="restaurant">
    
    <button @click="router.push('/')" class="btn-back">
      ← Назад к списку
    </button>

    <div class="details-header">
      <div class="header-image">
        <img
          :src="restaurant.images?.[0] || 'https://via.placeholder.com/800x400?text=Ресторан'"
          :alt="restaurant.name"
          @error="handleImageError"
        >
        <div class="header-overlay">
          <h1>{{ restaurant.name }}</h1>
          <div class="header-meta">
            <span class="rating">
              <span class="star">⭐</span>
              {{ restaurant.rating?.toFixed(1) || 'N/A' }}
              <span class="reviews-count">({{ restaurant.reviewsCount || 0 }} отзывов)</span>
            </span>
            <span class="category">{{ getCategoryName(restaurant.category) }}</span>
            <span class="price-range">{{ '$'.repeat(restaurant.priceRange || 1) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="details-content">
      <div class="content-wrapper">
        
        <div class="main-column">
          
          <section class="info-section">
            <h2>Описание</h2>
            <p class="description">{{ restaurant.description }}</p>
          </section>

          <section class="info-section">
            <h2>Контакты</h2>
            <div class="contact-info">
              <p><strong>Адрес:</strong> {{ restaurant.address }}</p>
              <p v-if="restaurant.phone"><strong>Телефон:</strong> {{ restaurant.phone }}</p>
              <p v-if="restaurant.email"><strong>Email:</strong> {{ restaurant.email }}</p>
            </div>
          </section>

          <section class="info-section" v-if="restaurant.openingHours">
            <h2>Часы работы</h2>
            <div class="opening-hours">
              <div v-for="(hours, day) in restaurant.openingHours" :key="day" class="hours-row">
                <span class="day">{{ getDayName(day) }}:</span>
                <span class="hours">{{ hours }}</span>
              </div>
            </div>
          </section>

          <section class="info-section" v-if="restaurant.tags?.length">
            <h2>Особенности</h2>
            <div class="tags-list">
              <span v-for="tag in restaurant.tags" :key="tag" class="tag">
                {{ tag }}
              </span>
            </div>
          </section>

          <section class="info-section reviews-section">
            <div class="section-header">
              <h2>Отзывы ({{ reviews.length }})</h2>
              <button
                v-if="user"
                @click="showReviewForm = !showReviewForm"
                class="btn-add-review"
              >
                {{ showReviewForm ? 'Отменить' : 'Написать отзыв' }}
              </button>
            </div>

            <div v-if="showReviewForm" class="review-form">
              <h3>Ваш отзыв</h3>
              <div class="rating-input">
                <label>Оценка:</label>
                <div class="stars-input">
                  <button
                    v-for="star in 5"
                    :key="star"
                    @click="newReview.rating = star"
                    class="star-btn"
                    :class="{ active: star <= newReview.rating }"
                  >
                    ⭐
                  </button>
                </div>
              </div>
              <textarea
                v-model="newReview.comment"
                placeholder="Поделитесь своим впечатлением..."
                rows="4"
              ></textarea>
              <button @click="submitReview" :disabled="!newReview.rating || !newReview.comment.trim()" class="btn-submit-review">
                Отправить отзыв
              </button>
            </div>

            <div class="reviews-list">
              <div v-if="loading" class="loading">Загрузка отзывов...</div>
              <div v-else-if="!reviews.length" class="empty-state">
                Пока нет отзывов. Будьте первым!
              </div>
              <div v-else>
                <div v-for="review in paginatedReviews" :key="review.id" class="review-item">
                  <div class="review-header">
                    <div class="review-author">
                      <span class="author-name">{{ review.userName || 'Аноним' }}</span>
                      <span class="review-rating">
                        <span v-for="star in 5" :key="star" class="star">
                          {{ star <= review.rating ? '⭐' : '☆' }}
                        </span>
                      </span>
                    </div>
                    <span class="review-date">{{ formatDate(review.createdAt) }}</span>
                  </div>
                  <p class="review-comment">{{ review.comment }}</p>
                </div>

                <div class="pagination" v-if="reviews.length > reviewsPerPage">
                  <button
                    @click="currentReviewPage--"
                    :disabled="currentReviewPage === 1"
                    class="btn-page"
                  >
                    ← Назад
                  </button>
                  <span class="page-info">
                    Страница {{ currentReviewPage }} из {{ totalReviewPages }}
                  </span>
                  <button
                    @click="currentReviewPage++"
                    :disabled="currentReviewPage === totalReviewPages"
                    class="btn-page"
                  >
                    Вперёд →
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section class="info-section similar-section">
            <h2>Похожие рестораны</h2>
            <div class="similar-grid">
              <div
                v-for="similar in paginatedSimilar"
                :key="similar.id"
                class="similar-card"
                @click="router.push(`/restaurant/${similar.id}`)"
              >
                <img
                  :src="similar.images?.[0] || 'https://via.placeholder.com/200x150'"
                  :alt="similar.name"
                >
                <div class="similar-info">
                  <h4>{{ similar.name }}</h4>
                  <div class="similar-meta">
                    <span class="rating">⭐ {{ similar.rating?.toFixed(1) }}</span>
                    <span class="price">{{ '$'.repeat(similar.priceRange || 1) }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="pagination" v-if="similarRestaurants.length > similarPerPage">
              <button
                @click="currentSimilarPage--"
                :disabled="currentSimilarPage === 1"
                class="btn-page"
              >
                ← Назад
              </button>
              <span class="page-info">
                {{ currentSimilarPage }} / {{ totalSimilarPages }}
              </span>
              <button
                @click="currentSimilarPage++"
                :disabled="currentSimilarPage === totalSimilarPages"
                class="btn-page"
              >
                Вперёд →
              </button>
            </div>
          </section>
        </div>

        <aside class="booking-sidebar">
          
          <div class="availability-status" :class="availabilityClass">
            <span class="status-icon">{{ availabilityIcon }}</span>
            <span class="status-text">{{ availabilityText }}</span>
          </div>

          <div class="booking-card">
            <h3>Забронировать столик</h3>

            <div class="form-group">
              <label>Дата</label>
              <input
                type="date"
                v-model="booking.date"
                :min="minDate"
                @change="checkAvailability"
              >
            </div>

            <div class="form-group">
              <label>Время</label>
              <select v-model="booking.time" @change="checkAvailability">
                <option value="">Выберите время</option>
                <option v-for="slot in availableTimeSlots" :key="slot" :value="slot">
                  {{ slot }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>Количество гостей</label>
              <select v-model.number="booking.guests">
                <option v-for="n in 10" :key="n" :value="n">{{ n }} {{ getGuestsWord(n) }}</option>
              </select>
            </div>

            <div class="form-group" v-if="user">
              <label>Имя</label>
              <input
                type="text"
                v-model="booking.name"
                :placeholder="user.displayName || user.email"
              >
            </div>

            <div class="form-group" v-if="user">
              <label>Телефон</label>
              <input
                type="tel"
                v-model="booking.phone"
                placeholder="+7 (999) 123-45-67"
              >
            </div>

            <div class="form-group">
              <label>Комментарий</label>
              <textarea
                v-model="booking.comment"
                placeholder="Особые пожелания..."
                rows="3"
              ></textarea>
            </div>

            <button
              v-if="user"
              @click="submitBooking"
              :disabled="!canBook"
              class="btn-book"
            >
              Забронировать
            </button>
            <button
              v-else
              @click="router.push('/login')"
              class="btn-book"
            >
              Войдите для бронирования
            </button>

            <p class="booking-note" v-if="user">
              Бронирование будет подтверждено в течение 15 минут
            </p>
          </div>

          <button
            v-if="user"
            @click="toggleFavorite"
            class="btn-favorite"
            :class="{ active: isFavorite }"
          >
            {{ isFavorite ? 'В избранном' : 'Добавить в избранное' }}
          </button>
        </aside>
      </div>
    </div>

    <div v-if="showSuccessModal" class="modal-overlay" @click="showSuccessModal = false">
      <div class="success-modal" @click.stop>
        <div class="success-icon">✅</div>
        <h2>Бронирование успешно!</h2>
        <p>Мы отправили подтверждение на ваш email</p>
        <button @click="showSuccessModal = false" class="btn-ok">OK</button>
      </div>
    </div>
  </div>

  <div v-else class="loading-container">
    <div class="spinner"></div>
    <p>Загрузка информации о ресторане...</p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { restaurantsService, reviewsService, bookingsService, usersService } from '../firebase/services';

const props = defineProps({
  restaurantId: {
    type: String,
    required: true
  },
  user: {
    type: Object,
    default: null
  }
});

const router = useRouter();
const restaurant = ref(null);
const reviews = ref([]);
const similarRestaurants = ref([]);
const loading = ref(false);
const showReviewForm = ref(false);
const showSuccessModal = ref(false);
const isFavorite = ref(false);
const availableSlots = ref(5); // Mock data - будет обновляться в реальном времени
const lastUpdate = ref(new Date());
const currentReviewPage = ref(1);
const reviewsPerPage = 5;
const currentSimilarPage = ref(1);
const similarPerPage = 3;
const booking = ref({
  date: '',
  time: '',
  guests: 2,
  name: '',
  phone: '',
  comment: ''
});
const newReview = ref({
  rating: 0,
  comment: ''
});
const minDate = computed(() => {
  const today = new Date();
  return today.toISOString().split('T')[0];
});

const availableTimeSlots = computed(() => {
  return [
    '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
    '16:00', '16:30', '17:00', '17:30', '18:00', '18:30',
    '19:00', '19:30', '20:00', '20:30', '21:00', '21:30',
    '22:00'
  ];
});

const canBook = computed(() => {
  return booking.value.date &&
         booking.value.time &&
         booking.value.guests &&
         availableSlots.value > 0;
});

const availabilityClass = computed(() => {
  if (availableSlots.value > 5) return 'status-available';
  if (availableSlots.value > 0) return 'status-limited';
  return 'status-full';
});

const availabilityIcon = computed(() => {
  if (availableSlots.value > 5) return '✅';
  if (availableSlots.value > 0) return '⚠️';
  return '❌';
});

const availabilityText = computed(() => {
  if (availableSlots.value > 5) return `Доступно ${availableSlots.value} столиков`;
  if (availableSlots.value > 0) return `Осталось ${availableSlots.value} столиков`;
  return 'Свободных мест нет';
});
const totalReviewPages = computed(() => Math.ceil(reviews.value.length / reviewsPerPage));
const paginatedReviews = computed(() => {
  const start = (currentReviewPage.value - 1) * reviewsPerPage;
  return reviews.value.slice(start, start + reviewsPerPage);
});

const totalSimilarPages = computed(() => Math.ceil(similarRestaurants.value.length / similarPerPage));
const paginatedSimilar = computed(() => {
  const start = (currentSimilarPage.value - 1) * similarPerPage;
  return similarRestaurants.value.slice(start, start + similarPerPage);
});

const loadRestaurantDetails = async () => {
  loading.value = true;
  try {
    restaurant.value = await restaurantsService.getById(props.restaurantId);

    reviews.value = await reviewsService.getByRestaurant(props.restaurantId);

    if (restaurant.value?.category) {
      const allRestaurants = await restaurantsService.filter(
        { category: restaurant.value.category },
        { limit: 10 }
      );
      similarRestaurants.value = allRestaurants.restaurants
        .filter(r => r.id !== props.restaurantId)
        .slice(0, 6);
    }

    if (props.user) {
      const userProfile = await usersService.getById(props.user.uid);
      isFavorite.value = userProfile?.favoriteRestaurants?.includes(props.restaurantId) || false;
    }
  } catch (error) {
    console.error('Error loading restaurant details:', error);
  } finally {
    loading.value = false;
  }
};

const checkAvailability = () => {
  availableSlots.value = Math.floor(Math.random() * 10) + 1;
  lastUpdate.value = new Date();
};

const submitBooking = async () => {
  if (!canBook.value || !props.user) return;

  try {
    await bookingsService.create({
      restaurantId: props.restaurantId,
      userId: props.user.uid,
      date: booking.value.date,
      time: booking.value.time,
      guests: booking.value.guests,
      customerName: booking.value.name || props.user.displayName || props.user.email,
      customerPhone: booking.value.phone,
      comment: booking.value.comment,
      restaurantName: restaurant.value.name
    });

    showSuccessModal.value = true;

    booking.value = {
      date: '',
      time: '',
      guests: 2,
      name: '',
      phone: '',
      comment: ''
    };

    availableSlots.value -= 1;
  } catch (error) {
    console.error('Booking error:', error);
    alert('Ошибка при бронировании. Попробуйте позже.');
  }
};

const submitReview = async () => {
  if (!props.user || !newReview.value.rating || !newReview.value.comment.trim()) return;

  try {
    await reviewsService.create({
      restaurantId: props.restaurantId,
      userId: props.user.uid,
      userName: props.user.displayName || props.user.email?.split('@')[0],
      rating: newReview.value.rating,
      comment: newReview.value.comment.trim()
    });
    reviews.value = await reviewsService.getByRestaurant(props.restaurantId);
    newReview.value = { rating: 0, comment: '' };
    showReviewForm.value = false;

    alert('Спасибо за ваш отзыв!');
  } catch (error) {
    console.error('Review error:', error);
    alert('Ошибка при отправке отзыва');
  }
};

const toggleFavorite = async () => {
  if (!props.user) return;

  try {
    if (isFavorite.value) {
      await usersService.removeFavorite(props.user.uid, props.restaurantId);
      isFavorite.value = false;
    } else {
      await usersService.addFavorite(props.user.uid, props.restaurantId);
      isFavorite.value = true;
    }
  } catch (error) {
    console.error('Favorite error:', error);
  }
};
const getCategoryName = (category) => {
  const categories = {
    italian: 'Итальянская',
    japanese: 'Японская',
    russian: 'Русская',
    asian: 'Азиатская',
    european: 'Европейская',
    american: 'Американская'
  };
  return categories[category] || category;
};

const getDayName = (day) => {
  const days = {
    mon: 'Понедельник',
    tue: 'Вторник',
    wed: 'Среда',
    thu: 'Четверг',
    fri: 'Пятница',
    sat: 'Суббота',
    sun: 'Воскресенье'
  };
  return days[day] || day;
};

const getGuestsWord = (n) => {
  if (n === 1) return 'гость';
  if (n >= 2 && n <= 4) return 'гостя';
  return 'гостей';
};

const formatDate = (timestamp) => {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const handleImageError = (e) => {
  e.target.src = 'https://via.placeholder.com/800x400?text=Ресторан';
};

let availabilityInterval;
onMounted(() => {
  loadRestaurantDetails();

  availabilityInterval = setInterval(() => {
    if (Math.random() > 0.7) {
      checkAvailability();
    }
  }, 30000);
});

onUnmounted(() => {
  if (availabilityInterval) {
    clearInterval(availabilityInterval);
  }
});
watch(() => props.restaurantId, () => {
  if (props.restaurantId) {
    loadRestaurantDetails();
  }
});
</script>

<style scoped>
.restaurant-details {
  min-height: 100vh;
  background: #111;
  color: #eee;
  padding-bottom: 60px;
}

.btn-back {
  position: fixed;
  top: 20px;
  left: 20px;
  background: rgba(0, 0, 0, 0.8);
  color: #ff9800;
  border: 1px solid #ff9800;
  padding: 12px 24px;
  border-radius: 24px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  z-index: 100;
  transition: all 0.3s;
}

.btn-back:hover {
  background: #ff9800;
  color: #000;
}

.details-header {
  position: relative;
  margin-bottom: 40px;
}

.header-image {
  position: relative;
  width: 100%;
  height: 400px;
  overflow: hidden;
}

.header-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.header-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(transparent, rgba(0,0,0,0.9));
  padding: 60px 40px 30px;
}

.header-overlay h1 {
  font-size: 3rem;
  color: #ff9800;
  margin-bottom: 15px;
}

.header-meta {
  display: flex;
  gap: 25px;
  font-size: 1.1rem;
}

.header-meta .rating {
  display: flex;
  align-items: center;
  gap: 5px;
}

.reviews-count {
  color: #888;
  font-size: 0.9rem;
}

.details-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
}

.content-wrapper {
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 40px;
}

.main-column {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.info-section {
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 20px;
  padding: 30px;
}

.info-section h2 {
  color: #ff9800;
  font-size: 1.5rem;
  margin-bottom: 20px;
}

.description {
  line-height: 1.8;
  font-size: 1.1rem;
  color: #ccc;
}

.contact-info p {
  margin-bottom: 10px;
  color: #ccc;
}

.opening-hours {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hours-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #333;
}

.day {
  color: #aaa;
  font-weight: 500;
}

.hours {
  color: #ff9800;
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tag {
  background: #222;
  border: 1px solid #ff9800;
  color: #ff9800;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.9rem;
}

/* Reviews */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.btn-add-review {
  background: transparent;
  border: 1px solid #ff9800;
  color: #ff9800;
  padding: 10px 20px;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add-review:hover {
  background: #ff9800;
  color: #000;
}

.review-form {
  background: #222;
  padding: 20px;
  border-radius: 16px;
  margin-bottom: 30px;
}

.review-form h3 {
  color: #ff9800;
  margin-bottom: 15px;
}

.rating-input {
  margin-bottom: 15px;
}

.stars-input {
  display: flex;
  gap: 5px;
  margin-top: 8px;
}

.star-btn {
  background: none;
  border: none;
  font-size: 30px;
  cursor: pointer;
  opacity: 0.3;
  transition: opacity 0.2s;
}

.star-btn.active,
.star-btn:hover {
  opacity: 1;
}

.review-form textarea {
  width: 100%;
  background: #1a1a1a;
  border: 1px solid #444;
  color: #eee;
  padding: 12px;
  border-radius: 12px;
  font-family: inherit;
  font-size: 14px;
  margin-bottom: 15px;
  resize: vertical;
}

.btn-submit-review {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 12px 24px;
  border-radius: 24px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-submit-review:hover:not(:disabled) {
  background: #ffa726;
}

.btn-submit-review:disabled {
  background: #555;
  cursor: not-allowed;
}

.reviews-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.review-item {
  background: #222;
  padding: 20px;
  border-radius: 16px;
  border-left: 3px solid #ff9800;
  margin-bottom: 10px;
}

.review-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.author-name {
  color: #ff9800;
  font-weight: 600;
}

.review-rating {
  margin-left: 10px;
}

.review-date {
  color: #888;
  font-size: 0.85rem;
}

.review-comment {
  color: #ccc;
  line-height: 1.6;
}

/* Similar Restaurants */
.similar-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 15px;
  margin-bottom: 20px;
}

.similar-card {
  background: #222;
  border: 1px solid #333;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s;
}

.similar-card:hover {
  border-color: #ff9800;
  transform: translateY(-2px);
}

.similar-card img {
  width: 100%;
  height: 120px;
  object-fit: cover;
}

.similar-info {
  padding: 12px;
}

.similar-info h4 {
  color: #ff9800;
  font-size: 0.95rem;
  margin-bottom: 8px;
}

.similar-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: #aaa;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-top: 20px;
}

.btn-page {
  background: transparent;
  border: 1px solid #444;
  color: #ff9800;
  padding: 8px 16px;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-page:hover:not(:disabled) {
  border-color: #ff9800;
  background: #ff9800;
  color: #000;
}

.btn-page:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.page-info {
  color: #aaa;
  font-size: 0.9rem;
}

/* Booking Sidebar */
.booking-sidebar {
  position: sticky;
  top: 20px;
  height: fit-content;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.availability-status {
  padding: 15px;
  border-radius: 16px;
  text-align: center;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.status-available {
  background: rgba(76, 175, 80, 0.2);
  border: 1px solid #4caf50;
  color: #4caf50;
}

.status-limited {
  background: rgba(255, 152, 0, 0.2);
  border: 1px solid #ff9800;
  color: #ff9800;
}

.status-full {
  background: rgba(244, 67, 54, 0.2);
  border: 1px solid #f44336;
  color: #f44336;
}

.booking-card {
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 20px;
  padding: 30px;
}

.booking-card h3 {
  color: #ff9800;
  margin-bottom: 20px;
  font-size: 1.3rem;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  color: #ccc;
  margin-bottom: 8px;
  font-weight: 500;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  background: #222;
  border: 1px solid #444;
  color: #eee;
  padding: 12px;
  border-radius: 12px;
  font-size: 14px;
  font-family: inherit;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #ff9800;
}

.btn-book {
  width: 100%;
  background: #ff9800;
  color: #000;
  border: none;
  padding: 16px;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-book:hover:not(:disabled) {
  background: #ffa726;
}

.btn-book:disabled {
  background: #555;
  cursor: not-allowed;
}

.booking-note {
  margin-top: 15px;
  color: #888;
  font-size: 0.85rem;
  text-align: center;
}

.btn-favorite {
  width: 100%;
  background: transparent;
  border: 1px solid #ff9800;
  color: #ff9800;
  padding: 14px;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-favorite:hover,
.btn-favorite.active {
  background: #ff9800;
  color: #000;
}

/* Success Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.success-modal {
  background: #1a1a1a;
  border: 2px solid #ff9800;
  border-radius: 24px;
  padding: 40px;
  text-align: center;
  max-width: 400px;
}

.success-icon {
  font-size: 4rem;
  margin-bottom: 20px;
}

.success-modal h2 {
  color: #ff9800;
  margin-bottom: 15px;
}

.success-modal p {
  color: #ccc;
  margin-bottom: 25px;
}

.btn-ok {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 12px 40px;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

/* Loading */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #111;
  color: #eee;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #333;
  border-top: 4px solid #ff9800;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.empty-state,
.loading {
  text-align: center;
  color: #888;
  padding: 40px;
}

@media (max-width: 1024px) {
  .content-wrapper {
    grid-template-columns: 1fr;
  }

  .booking-sidebar {
    position: static;
  }

  .header-overlay h1 {
    font-size: 2rem;
  }
}
</style>
