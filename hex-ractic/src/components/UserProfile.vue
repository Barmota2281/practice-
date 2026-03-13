<template>
  <div class="profile-page">
    <button @click="router.push('/')" class="btn-back">
      &larr; Назад к каталогу
    </button>

    <div class="profile-container">
      <div class="profile-sidebar">
        <div class="avatar-block">
          <div class="avatar">{{ avatarLetter }}</div>
          <div class="user-meta">
            <div class="user-name">{{ profileData.displayName || 'Пользователь' }}</div>
            <div class="user-email">{{ user.email }}</div>
            <div v-if="profileData.role === 'admin'" class="admin-badge">Администратор</div>
          </div>
        </div>

        <nav class="profile-nav">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            @click="activeTab = tab.key"
            class="nav-item"
            :class="{ active: activeTab === tab.key }"
          >
            {{ tab.label }}
          </button>
        </nav>
      </div>

      <div class="profile-content">

        <section v-if="activeTab === 'profile'">
          <h2 class="section-title">Редактирование профиля</h2>

          <form @submit.prevent="saveProfile" class="profile-form">
            <div class="form-group">
              <label>Отображаемое имя</label>
              <input type="text" v-model="editForm.displayName" placeholder="Ваше имя" />
            </div>
            <div class="form-group">
              <label>Телефон</label>
              <input type="tel" v-model="editForm.phone" placeholder="+7 (999) 000-00-00" />
            </div>
            <div class="form-group">
              <label>Email уведомления</label>
              <label class="toggle-label">
                <input type="checkbox" v-model="editForm.emailNotifications" />
                <span>Получать уведомления на email</span>
              </label>
            </div>
            <div v-if="profileSaveError" class="error-msg">{{ profileSaveError }}</div>
            <div v-if="profileSaveSuccess" class="success-msg">Профиль сохранён</div>
            <button type="submit" class="btn-primary" :disabled="profileSaving">
              {{ profileSaving ? 'Сохранение...' : 'Сохранить' }}
            </button>
          </form>
        </section>

        <section v-if="activeTab === 'bookings'">
          <h2 class="section-title">История бронирований</h2>

          <div v-if="bookingsLoading" class="loading-block">
            <div class="spinner"></div>
            <p>Загрузка...</p>
          </div>

          <div v-else-if="!bookings.length" class="empty-block">
            <p>У вас пока нет бронирований</p>
          </div>

          <div v-else class="list">
            <div
              v-for="booking in bookings"
              :key="booking.id"
              class="list-item"
            >
              <div class="list-item-header">
                <span class="item-title">{{ booking.restaurantName || 'Ресторан' }}</span>
                <span class="status-badge" :class="getStatusClass(booking.status)">
                  {{ getStatusLabel(booking.status) }}
                </span>
              </div>
              <div class="item-details">
                <span>{{ booking.date }} в {{ booking.time }}</span>
                <span>{{ booking.guests }} {{ guestsWord(booking.guests) }}</span>
                <span v-if="booking.comment" class="item-comment">{{ booking.comment }}</span>
              </div>
              <div class="item-actions">
                <button
                  v-if="booking.status === 'pending' || booking.status === 'confirmed'"
                  @click="cancelBooking(booking.id)"
                  class="btn-danger-sm"
                >
                  Отменить
                </button>
              </div>
            </div>
          </div>
        </section>

        <section v-if="activeTab === 'reviews'">
          <h2 class="section-title">Мои отзывы</h2>

          <div v-if="reviewsLoading" class="loading-block">
            <div class="spinner"></div>
            <p>Загрузка...</p>
          </div>

          <div v-else-if="!reviews.length" class="empty-block">
            <p>Вы ещё не оставляли отзывов</p>
          </div>

          <div v-else class="list">
            <div
              v-for="review in reviews"
              :key="review.id"
              class="list-item"
            >
              <div v-if="editingReviewId !== review.id">
                <div class="list-item-header">
                  <span class="item-title">{{ review.restaurantName || 'Ресторан' }}</span>
                  <span class="stars">{{ '★'.repeat(review.rating) }}{{ '☆'.repeat(5 - review.rating) }}</span>
                </div>
                <p class="review-text">{{ review.comment }}</p>
                <div class="item-meta">{{ formatDate(review.createdAt) }}</div>
                <div class="item-actions">
                  <button @click="startEditReview(review)" class="btn-secondary-sm">Изменить</button>
                  <button @click="deleteReview(review.id)" class="btn-danger-sm">Удалить</button>
                </div>
              </div>

              <div v-else class="edit-review-form">
                <div class="stars-input">
                  <button
                    v-for="star in 5"
                    :key="star"
                    type="button"
                    @click="editReviewForm.rating = star"
                    class="star-btn"
                    :class="{ active: star <= editReviewForm.rating }"
                  >
                    ★
                  </button>
                </div>
                <textarea v-model="editReviewForm.comment" rows="3" class="edit-textarea"></textarea>
                <div class="item-actions">
                  <button @click="saveReview(review.id)" class="btn-primary-sm">Сохранить</button>
                  <button @click="editingReviewId = null" class="btn-secondary-sm">Отмена</button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section v-if="activeTab === 'favorites'">
          <h2 class="section-title">Избранные рестораны</h2>

          <div v-if="favoritesLoading" class="loading-block">
            <div class="spinner"></div>
            <p>Загрузка...</p>
          </div>

          <div v-else-if="!favorites.length" class="empty-block">
            <p>Нет избранных ресторанов</p>
          </div>

          <div v-else class="favorites-grid">
            <div
              v-for="restaurant in favorites"
              :key="restaurant.id"
              class="favorite-card"
              @click="router.push(`/restaurant/${restaurant.id}`)"
            >
              <img
                :src="restaurant.images?.[0] || 'https://via.placeholder.com/300x180?text=Ресторан'"
                :alt="restaurant.name"
                @error="handleImgError"
                class="favorite-img"
              />
              <div class="favorite-info">
                <div class="favorite-name">{{ restaurant.name }}</div>
                <div class="favorite-meta">
                  <span>{{ restaurant.rating?.toFixed(1) || 'N/A' }}</span>
                  <span>{{ '₽'.repeat(restaurant.priceRange || 1) }}</span>
                </div>
                <button @click.stop="removeFavorite(restaurant.id)" class="btn-danger-sm">
                  Удалить из избранного
                </button>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { bookingsService, usersService, restaurantsService } from '../firebase/services';
import { doc, updateDoc, getDocs, query, where, collection, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const props = defineProps({
  user: { type: Object, required: true },
  userProfile: { type: Object, default: null }
});

const emit = defineEmits(['profile-updated']);

const router = useRouter();

const activeTab = ref('profile');

const tabs = [
  { key: 'profile', label: 'Профиль' },
  { key: 'bookings', label: 'Бронирования' },
  { key: 'reviews', label: 'Отзывы' },
  { key: 'favorites', label: 'Избранное' }
];

const profileData = ref({
  displayName: '',
  phone: '',
  emailNotifications: true,
  role: 'user'
});

const editForm = ref({
  displayName: '',
  phone: '',
  emailNotifications: true
});

const profileSaving = ref(false);
const profileSaveError = ref('');
const profileSaveSuccess = ref(false);

const bookings = ref([]);
const bookingsLoading = ref(false);

const reviews = ref([]);
const reviewsLoading = ref(false);
const editingReviewId = ref(null);
const editReviewForm = ref({ rating: 0, comment: '' });

const favorites = ref([]);
const favoritesLoading = ref(false);

const avatarLetter = computed(() => {
  const name = profileData.value.displayName || props.user?.email || '';
  return name.charAt(0).toUpperCase() || 'U';
});

const loadProfile = () => {
  if (props.userProfile) {
    profileData.value = { ...props.userProfile };
    editForm.value = {
      displayName: props.userProfile.displayName || '',
      phone: props.userProfile.phone || '',
      emailNotifications: props.userProfile.emailNotifications !== false
    };
  }
};

const saveProfile = async () => {
  profileSaving.value = true;
  profileSaveError.value = '';
  profileSaveSuccess.value = false;
  try {
    const userId = props.userProfile?.id || props.userProfile?.customId;
    if (!userId) {
      profileSaveError.value = 'ID пользователя не найден';
      return;
    }
    await usersService.update(userId, {
      displayName: editForm.value.displayName,
      phone: editForm.value.phone,
      emailNotifications: editForm.value.emailNotifications
    });
    profileData.value = { ...profileData.value, ...editForm.value };
    profileSaveSuccess.value = true;
    emit('profile-updated');
    setTimeout(() => { profileSaveSuccess.value = false; }, 3000);
  } catch (err) {
    profileSaveError.value = 'Ошибка сохранения: ' + err.message;
  } finally {
    profileSaving.value = false;
  }
};

const loadBookings = async () => {
  bookingsLoading.value = true;
  try {
    bookings.value = await bookingsService.getByUser(props.user.uid);
  } catch {
    bookings.value = [];
  } finally {
    bookingsLoading.value = false;
  }
};

const cancelBooking = async (id) => {
  await bookingsService.cancel(id);
  await loadBookings();
};

const loadReviews = async () => {
  reviewsLoading.value = true;
  try {
    const q = query(collection(db, 'reviews'), where('userId', '==', props.user.uid));
    const snap = await getDocs(q);
    reviews.value = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch {
    reviews.value = [];
  } finally {
    reviewsLoading.value = false;
  }
};

const startEditReview = (review) => {
  editingReviewId.value = review.id;
  editReviewForm.value = { rating: review.rating, comment: review.comment };
};

const saveReview = async (id) => {
  try {
    await updateDoc(doc(db, 'reviews', id), {
      rating: editReviewForm.value.rating,
      comment: editReviewForm.value.comment
    });
    editingReviewId.value = null;
    await loadReviews();
  } catch (err) {
    alert('Ошибка: ' + err.message);
  }
};

const deleteReview = async (id) => {
  if (!confirm('Удалить отзыв?')) return;
  try {
    await deleteDoc(doc(db, 'reviews', id));
    await loadReviews();
  } catch (err) {
    alert('Ошибка: ' + err.message);
  }
};

const loadFavorites = async () => {
  favoritesLoading.value = true;
  try {
    const ids = props.userProfile?.favoriteRestaurants || [];
    if (!ids.length) { favorites.value = []; return; }
    const results = await Promise.all(ids.map(id => restaurantsService.getById(id)));
    favorites.value = results.filter(Boolean);
  } catch {
    favorites.value = [];
  } finally {
    favoritesLoading.value = false;
  }
};

const removeFavorite = async (restaurantId) => {
  const userId = props.userProfile?.id || props.userProfile?.customId;
  if (!userId) return;
  await usersService.removeFavorite(userId, restaurantId);
  favorites.value = favorites.value.filter(r => r.id !== restaurantId);
};

const getStatusClass = (status) => {
  const map = { pending: 'status-pending', confirmed: 'status-confirmed', cancelled: 'status-cancelled' };
  return map[status] || '';
};

const getStatusLabel = (status) => {
  const map = { pending: 'Ожидает', confirmed: 'Подтверждено', cancelled: 'Отменено' };
  return map[status] || status;
};

const guestsWord = (n) => {
  if (n === 1) return 'гость';
  if (n >= 2 && n <= 4) return 'гостя';
  return 'гостей';
};

const formatDate = (ts) => {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric' });
};

const handleImgError = (e) => {
  e.target.src = 'https://via.placeholder.com/300x180?text=Ресторан';
};

watch(activeTab, (tab) => {
  if (tab === 'bookings' && !bookings.value.length) loadBookings();
  if (tab === 'reviews' && !reviews.value.length) loadReviews();
  if (tab === 'favorites' && !favorites.value.length) loadFavorites();
});

onMounted(() => {
  loadProfile();
  loadBookings();
  loadReviews();
  loadFavorites();
});

watch(() => props.userProfile, loadProfile, { deep: true });
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: #111;
  color: #eee;
  padding: 20px;
  padding-top: 80px;
}

.btn-back {
  position: fixed;
  top: 20px;
  left: 20px;
  background: rgba(0, 0, 0, 0.85);
  color: #ff9800;
  border: 1px solid #ff9800;
  padding: 10px 20px;
  border-radius: 24px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  z-index: 100;
  transition: all 0.25s;
}
.btn-back:hover {
  background: #ff9800;
  color: #000;
}

.profile-container {
  max-width: 1100px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 30px;
}

.profile-sidebar {
  background: #1a1a1a;
  border: 1px solid #2c2c2c;
  border-radius: 20px;
  padding: 24px;
  height: fit-content;
}

.avatar-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-bottom: 28px;
  text-align: center;
}

.avatar {
  width: 72px;
  height: 72px;
  background: #ff9800;
  color: #000;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: 700;
}

.user-name {
  font-size: 1.1rem;
  font-weight: 600;
  color: #fff;
}

.user-email {
  font-size: 0.85rem;
  color: #888;
  word-break: break-all;
}

.admin-badge {
  background: #ff9800;
  color: #000;
  padding: 3px 12px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  margin-top: 4px;
}

.profile-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  background: transparent;
  border: none;
  color: #bbb;
  text-align: left;
  padding: 10px 16px;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.95rem;
  transition: all 0.2s;
}
.nav-item:hover {
  background: #222;
  color: #ff9800;
}
.nav-item.active {
  background: #ff9800;
  color: #000;
  font-weight: 600;
}

.profile-content {
  background: #1a1a1a;
  border: 1px solid #2c2c2c;
  border-radius: 20px;
  padding: 28px;
}

.section-title {
  font-size: 1.4rem;
  color: #ff9800;
  margin-bottom: 24px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.profile-form {
  max-width: 480px;
}

.form-group {
  margin-bottom: 18px;
}
.form-group label {
  display: block;
  margin-bottom: 6px;
  color: #bbb;
  font-size: 0.9rem;
}
.form-group input[type="text"],
.form-group input[type="tel"] {
  width: 100%;
  padding: 10px 14px;
  background: #222;
  border: 1px solid #3a3a3a;
  border-radius: 12px;
  color: #eee;
  font-size: 15px;
  box-sizing: border-box;
  transition: border-color 0.2s;
}
.form-group input:focus {
  outline: none;
  border-color: #ff9800;
}

.toggle-label {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  color: #ccc;
  font-size: 0.95rem;
}
.toggle-label input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  border: 2px solid #555;
  border-radius: 50%;
  background: #222;
  cursor: pointer;
  position: relative;
  flex-shrink: 0;
  transition: all 0.2s ease;
}
.toggle-label input[type="checkbox"]:checked {
  background: #ff9800;
  border-color: #ff9800;
}
.toggle-label input[type="checkbox"]:checked::after {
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
.toggle-label input[type="checkbox"]:hover {
  border-color: #ff9800;
}

.error-msg { color: #f44336; font-size: 0.9rem; margin-bottom: 10px; }
.success-msg { color: #4caf50; font-size: 0.9rem; margin-bottom: 10px; }

.btn-primary {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 11px 28px;
  border-radius: 24px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  text-transform: uppercase;
  transition: background 0.2s;
}
.btn-primary:hover:not(:disabled) { background: #ffa726; }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

.btn-primary-sm {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}
.btn-primary-sm:hover { background: #ffa726; }

.btn-secondary-sm {
  background: transparent;
  color: #ff9800;
  border: 1px solid #ff9800;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-secondary-sm:hover { background: #ff9800; color: #000; }

.btn-danger-sm {
  background: transparent;
  color: #f44336;
  border: 1px solid #f44336;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-danger-sm:hover { background: #f44336; color: #fff; }

.loading-block {
  text-align: center;
  padding: 40px;
  color: #888;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #333;
  border-top: 3px solid #ff9800;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.empty-block {
  text-align: center;
  padding: 60px 20px;
  color: #666;
  background: #161616;
  border: 1px solid #2a2a2a;
  border-radius: 16px;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.list-item {
  background: #222;
  border: 1px solid #2c2c2c;
  border-radius: 16px;
  padding: 16px;
  transition: border-color 0.2s;
}
.list-item:hover {
  border-color: #ff9800;
}

.list-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.item-title {
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
}

.status-badge {
  font-size: 0.8rem;
  font-weight: 600;
  padding: 3px 12px;
  border-radius: 20px;
  text-transform: uppercase;
}
.status-pending { background: #333; color: #ff9800; border: 1px solid #ff9800; }
:deep(.status-confirmed) { background: #1b3a1b; color: #4caf50; border: 1px solid #4caf50; }
:deep(.status-cancelled) { background: #2a1a1a; color: #f44336; border: 1px solid #f44336; }

.item-details {
  display: flex;
  gap: 16px;
  font-size: 0.9rem;
  color: #888;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.item-comment {
  color: #aaa;
  font-style: italic;
}

.item-actions {
  display: flex;
  gap: 8px;
}

.stars {
  color: #ff9800;
  font-size: 1rem;
  letter-spacing: 2px;
}

.review-text {
  color: #ccc;
  font-size: 0.95rem;
  margin: 8px 0;
  line-height: 1.5;
}

.item-meta {
  font-size: 0.8rem;
  color: #555;
  margin-bottom: 10px;
}

.edit-review-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stars-input {
  display: flex;
  gap: 4px;
}

.star-btn {
  background: none;
  border: none;
  font-size: 1.4rem;
  cursor: pointer;
  color: #555;
  transition: color 0.15s;
  padding: 0;
}
.star-btn.active,
.star-btn:hover { color: #ff9800; }

.edit-textarea {
  background: #222;
  border: 1px solid #3a3a3a;
  border-radius: 12px;
  color: #eee;
  padding: 10px;
  font-size: 0.95rem;
  resize: vertical;
}
.edit-textarea:focus {
  outline: none;
  border-color: #ff9800;
}

.favorites-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}

.favorite-card {
  background: #222;
  border: 1px solid #2c2c2c;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.2s;
}
.favorite-card:hover { border-color: #ff9800; }

.favorite-img {
  width: 100%;
  height: 160px;
  object-fit: cover;
}

.favorite-info {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.favorite-name {
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
}

.favorite-meta {
  display: flex;
  gap: 12px;
  font-size: 0.9rem;
  color: #888;
}

@media (max-width: 768px) {
  .profile-container {
    grid-template-columns: 1fr;
  }
}
</style>




