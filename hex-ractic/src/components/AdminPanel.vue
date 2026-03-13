<template>
  <div class="admin-panel">
    <button @click="router.push('/')" class="btn-back">&larr; Назад к каталогу</button>

    <div class="admin-container">
      <div class="admin-header">
        <h1 class="admin-title">Панель администратора</h1>
        <div class="admin-stats" v-if="stats">
          <div class="stat-card">
            <span class="stat-value">{{ stats.restaurants }}</span>
            <span class="stat-label">Ресторанов</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">{{ stats.users }}</span>
            <span class="stat-label">Пользователей</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">{{ stats.bookings }}</span>
            <span class="stat-label">Бронирований</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">{{ stats.reviews }}</span>
            <span class="stat-label">Отзывов</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">{{ stats.pendingBookings }}</span>
            <span class="stat-label">Ожидают</span>
          </div>
        </div>
      </div>

      <nav class="admin-nav">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          @click="activeTab = tab.key"
          class="nav-tab"
          :class="{ active: activeTab === tab.key }"
        >
          {{ tab.label }}
        </button>
      </nav>

      <section v-if="activeTab === 'restaurants'">
        <div class="section-toolbar">
          <h2 class="section-title">Рестораны</h2>
          <button @click="openRestaurantForm(null)" class="btn-primary">Добавить ресторан</button>
        </div>

        <div v-if="restaurantsLoading" class="loading-block"><div class="spinner"></div></div>

        <div v-else class="data-table">
          <div class="table-header">
            <span>Название</span>
            <span>Категория</span>
            <span>Рейтинг</span>
            <span>Цена</span>
            <span>Действия</span>
          </div>
          <div v-for="r in restaurantsList" :key="r.id" class="table-row">
            <span class="cell-main">{{ r.name }}</span>
            <span>{{ getCategoryName(r.category) }}</span>
            <span>{{ r.rating?.toFixed(1) || '—' }}</span>
            <span>{{ '$'.repeat(r.priceRange || 1) }}</span>
            <div class="cell-actions">
              <button @click="openRestaurantForm(r)" class="btn-sm btn-edit">Изменить</button>
              <button @click="deleteRestaurant(r.id)" class="btn-sm btn-delete">Удалить</button>
            </div>
          </div>
        </div>

        <div v-if="showRestaurantForm" class="modal-overlay" @click.self="showRestaurantForm = false">
          <div class="form-modal">
            <h3>{{ restaurantForm.id ? 'Редактировать ресторан' : 'Добавить ресторан' }}</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Название</label>
                <input type="text" v-model="restaurantForm.name" />
              </div>
              <div class="form-group">
                <label>Категория</label>
                <select v-model="restaurantForm.category">
                  <option value="">Выберите</option>
                  <option v-for="c in categories" :key="c.value" :value="c.value">{{ c.label }}</option>
                </select>
              </div>
              <div class="form-group">
                <label>Адрес</label>
                <input type="text" v-model="restaurantForm.address" />
              </div>
              <div class="form-group">
                <label>Телефон</label>
                <input type="tel" v-model="restaurantForm.phone" />
              </div>
              <div class="form-group">
                <label>Ценовой диапазон (1-4)</label>
                <select v-model.number="restaurantForm.priceRange">
                  <option :value="1">$ (до 500 руб.)</option>
                  <option :value="2">$$ (500-1500 руб.)</option>
                  <option :value="3">$$$ (1500-3000 руб.)</option>
                  <option :value="4">$$$$ (от 3000 руб.)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Теги (через запятую)</label>
                <input type="text" v-model="restaurantForm.tagsInput" placeholder="wifi, парковка, веранда" />
              </div>
            </div>
            <div class="form-group full">
              <label>Описание</label>
              <textarea v-model="restaurantForm.description" rows="3"></textarea>
            </div>
            <div class="form-group full">
              <label>Ссылки на изображения (через запятую)</label>
              <input type="text" v-model="restaurantForm.imagesInput" placeholder="https://..." />
            </div>
            <div class="modal-actions">
              <button @click="saveRestaurant" class="btn-primary" :disabled="formSaving">
                {{ formSaving ? 'Сохранение...' : 'Сохранить' }}
              </button>
              <button @click="showRestaurantForm = false" class="btn-secondary">Отмена</button>
            </div>
          </div>
        </div>
      </section>

      <section v-if="activeTab === 'bookings'">
        <div class="section-toolbar">
          <h2 class="section-title">Все бронирования</h2>
          <div class="toolbar-filters">
            <select v-model="bookingStatusFilter" class="filter-select">
              <option value="">Все статусы</option>
              <option value="pending">Ожидают</option>
              <option value="confirmed">Подтверждены</option>
              <option value="cancelled">Отменены</option>
            </select>
          </div>
        </div>

        <div v-if="bookingsLoading" class="loading-block"><div class="spinner"></div></div>

        <div v-else class="data-table">
          <div class="table-header">
            <span>Ресторан</span>
            <span>Пользователь</span>
            <span>Дата/Время</span>
            <span>Гостей</span>
            <span>Статус</span>
            <span>Действия</span>
          </div>
          <div v-for="b in filteredAllBookings" :key="b.id" class="table-row">
            <span class="cell-main">{{ b.restaurantName || '—' }}</span>
            <span class="cell-secondary">{{ b.customerName || b.userId?.slice(0, 8) }}</span>
            <span>{{ b.date }} {{ b.time }}</span>
            <span>{{ b.guests }}</span>
            <span>
              <span class="status-badge" :class="'status-' + b.status">{{ getStatusLabel(b.status) }}</span>
            </span>
            <div class="cell-actions">
              <button
                v-if="b.status === 'pending'"
                @click="updateBookingStatus(b.id, 'confirmed')"
                class="btn-sm btn-confirm"
              >Подтвердить</button>
              <button
                v-if="b.status !== 'cancelled'"
                @click="updateBookingStatus(b.id, 'cancelled')"
                class="btn-sm btn-cancel"
              >Отменить</button>
              <button @click="deleteItem('bookings', b.id)" class="btn-sm btn-delete">Удалить</button>
            </div>
          </div>
          <div v-if="!filteredAllBookings.length" class="empty-row">Нет бронирований</div>
        </div>
      </section>

      <section v-if="activeTab === 'users'">
        <div class="section-toolbar">
          <h2 class="section-title">Пользователи</h2>
          <input
            type="text"
            v-model="usersSearch"
            placeholder="Поиск по email..."
            class="search-input"
          />
        </div>

        <div v-if="usersLoading" class="loading-block"><div class="spinner"></div></div>

        <div v-else class="data-table">
          <div class="table-header">
            <span>ID</span>
            <span>Email</span>
            <span>Имя</span>
            <span>Роль</span>
            <span>Дата</span>
            <span>Действия</span>
          </div>
          <div v-for="u in filteredUsers" :key="u.id" class="table-row">
            <span class="cell-id">{{ u.customId || u.id }}</span>
            <span class="cell-main">{{ u.email }}</span>
            <span>{{ u.displayName || '—' }}</span>
            <span>
              <span class="role-badge" :class="'role-' + u.role">{{ u.role || 'user' }}</span>
            </span>
            <span class="cell-secondary">{{ formatDate(u.createdAt) }}</span>
            <div class="cell-actions">
              <button
                v-if="u.role !== 'admin'"
                @click="setUserRole(u.id, 'admin')"
                class="btn-sm btn-promote"
              >Сделать админом</button>
              <button
                v-if="u.role === 'admin'"
                @click="setUserRole(u.id, 'user')"
                class="btn-sm btn-demote"
              >Снять права</button>
              <button @click="deleteItem('users', u.id)" class="btn-sm btn-delete">Удалить</button>
            </div>
          </div>
          <div v-if="!filteredUsers.length" class="empty-row">Нет пользователей</div>
        </div>
      </section>

      <section v-if="activeTab === 'reviews'">
        <div class="section-toolbar">
          <h2 class="section-title">Модерация отзывов</h2>
        </div>

        <div v-if="reviewsLoading" class="loading-block"><div class="spinner"></div></div>

        <div v-else class="data-table">
          <div class="table-header">
            <span>Ресторан</span>
            <span>Автор</span>
            <span>Оценка</span>
            <span>Отзыв</span>
            <span>Дата</span>
            <span>Действия</span>
          </div>
          <div v-for="rev in reviewsList" :key="rev.id" class="table-row">
            <span class="cell-main">{{ rev.restaurantId }}</span>
            <span class="cell-secondary">{{ rev.userName || rev.userId?.slice(0, 8) }}</span>
            <span class="stars-cell">{{ '★'.repeat(rev.rating) }}{{ '☆'.repeat(5 - rev.rating) }}</span>
            <span class="cell-comment">{{ rev.comment }}</span>
            <span class="cell-secondary">{{ formatDate(rev.createdAt) }}</span>
            <div class="cell-actions">
              <button @click="deleteItem('reviews', rev.id)" class="btn-sm btn-delete">Удалить</button>
            </div>
          </div>
          <div v-if="!reviewsList.length" class="empty-row">Нет отзывов</div>
        </div>
      </section>
    </div>

    <div v-if="toast" class="toast">{{ toast }}</div>

    <div v-if="confirmModal.show" class="modal-overlay" @click.self="confirmModal.show = false">
      <div class="confirm-modal">
        <h3>{{ confirmModal.title }}</h3>
        <p>{{ confirmModal.message }}</p>
        <div class="modal-actions">
          <button @click="confirmModal.action(); confirmModal.show = false" class="btn-primary">Подтвердить</button>
          <button @click="confirmModal.show = false" class="btn-secondary">Отмена</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  orderBy,
  query,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { restaurantsService, bookingsService } from '../firebase/services';

const props = defineProps({
  user: { type: Object, required: true }
});

const router = useRouter();

const activeTab = ref('restaurants');

const tabs = [
  { key: 'restaurants', label: 'Рестораны' },
  { key: 'bookings', label: 'Бронирования' },
  { key: 'users', label: 'Пользователи' },
  { key: 'reviews', label: 'Модерация' }
];

const categories = [
  { value: 'italian', label: 'Итальянская' },
  { value: 'japanese', label: 'Японская' },
  { value: 'russian', label: 'Русская' },
  { value: 'asian', label: 'Азиатская' },
  { value: 'european', label: 'Европейская' },
  { value: 'american', label: 'Американская' },
  { value: 'georgian', label: 'Грузинская' },
  { value: 'french', label: 'Французская' }
];

const stats = ref(null);
const toast = ref('');
const confirmModal = ref({ show: false, title: '', message: '', action: () => {} });

const restaurantsList = ref([]);
const restaurantsLoading = ref(false);
const showRestaurantForm = ref(false);
const formSaving = ref(false);
const restaurantForm = ref({
  id: null,
  name: '',
  category: '',
  address: '',
  phone: '',
  description: '',
  priceRange: 2,
  tagsInput: '',
  imagesInput: ''
});

const allBookings = ref([]);
const bookingsLoading = ref(false);
const bookingStatusFilter = ref('');

const usersList = ref([]);
const usersLoading = ref(false);
const usersSearch = ref('');

const reviewsList = ref([]);
const reviewsLoading = ref(false);

const filteredAllBookings = computed(() => {
  if (!bookingStatusFilter.value) return allBookings.value;
  return allBookings.value.filter(b => b.status === bookingStatusFilter.value);
});

const filteredUsers = computed(() => {
  if (!usersSearch.value.trim()) return usersList.value;
  const s = usersSearch.value.toLowerCase();
  return usersList.value.filter(u =>
    u.email?.toLowerCase().includes(s) ||
    u.displayName?.toLowerCase().includes(s)
  );
});

const loadStats = async () => {
  try {
    const [rSnap, uSnap, bSnap, revSnap] = await Promise.all([
      getDocs(collection(db, 'restaurants')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'bookings')),
      getDocs(collection(db, 'reviews'))
    ]);
    const pending = bSnap.docs.filter(d => d.data().status === 'pending').length;
    stats.value = {
      restaurants: rSnap.size,
      users: uSnap.size,
      bookings: bSnap.size,
      reviews: revSnap.size,
      pendingBookings: pending
    };
  } catch {
    stats.value = { restaurants: 0, users: 0, bookings: 0, reviews: 0, pendingBookings: 0 };
  }
};

const loadRestaurants = async () => {
  restaurantsLoading.value = true;
  try {
    const snap = await getDocs(query(collection(db, 'restaurants'), orderBy('createdAt', 'desc')));
    restaurantsList.value = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch {
    restaurantsList.value = [];
  } finally {
    restaurantsLoading.value = false;
  }
};

const openRestaurantForm = (restaurant) => {
  if (restaurant) {
    restaurantForm.value = {
      id: restaurant.id,
      name: restaurant.name || '',
      category: restaurant.category || '',
      address: restaurant.address || '',
      phone: restaurant.phone || '',
      description: restaurant.description || '',
      priceRange: restaurant.priceRange || 2,
      tagsInput: (restaurant.tags || []).join(', '),
      imagesInput: (restaurant.images || []).join(', ')
    };
  } else {
    restaurantForm.value = { id: null, name: '', category: '', address: '', phone: '', description: '', priceRange: 2, tagsInput: '', imagesInput: '' };
  }
  showRestaurantForm.value = true;
};

const saveRestaurant = async () => {
  formSaving.value = true;
  try {
    const data = {
      name: restaurantForm.value.name,
      category: restaurantForm.value.category,
      address: restaurantForm.value.address,
      phone: restaurantForm.value.phone,
      description: restaurantForm.value.description,
      priceRange: restaurantForm.value.priceRange,
      tags: restaurantForm.value.tagsInput.split(',').map(t => t.trim()).filter(Boolean),
      images: restaurantForm.value.imagesInput.split(',').map(t => t.trim()).filter(Boolean)
    };

    if (restaurantForm.value.id) {
      await restaurantsService.update(restaurantForm.value.id, data);
      showToast('Ресторан обновлён');
    } else {
      await restaurantsService.create(data);
      showToast('Ресторан добавлен');
    }

    showRestaurantForm.value = false;
    await loadRestaurants();
    await loadStats();
  } catch (err) {
    showToast('Ошибка: ' + err.message);
  } finally {
    formSaving.value = false;
  }
};

const deleteRestaurant = (id) => {
  confirmModal.value = {
    show: true,
    title: 'Удалить ресторан?',
    message: 'Это действие необратимо',
    action: async () => {
      await deleteDoc(doc(db, 'restaurants', id));
      restaurantsList.value = restaurantsList.value.filter(r => r.id !== id);
      await loadStats();
      showToast('Ресторан удалён');
    }
  };
};

const loadBookings = async () => {
  bookingsLoading.value = true;
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), orderBy('createdAt', 'desc')));
    allBookings.value = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch {
    allBookings.value = [];
  } finally {
    bookingsLoading.value = false;
  }
};

const updateBookingStatus = async (id, status) => {
  await bookingsService.updateStatus(id, status);
  const idx = allBookings.value.findIndex(b => b.id === id);
  if (idx !== -1) allBookings.value[idx].status = status;
  await loadStats();
  showToast('Статус обновлён');
};

const loadUsers = async () => {
  usersLoading.value = true;
  try {
    const snap = await getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc')));
    usersList.value = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch {
    usersList.value = [];
  } finally {
    usersLoading.value = false;
  }
};

const setUserRole = async (userId, role) => {
  await updateDoc(doc(db, 'users', userId), { role, updatedAt: serverTimestamp() });
  const idx = usersList.value.findIndex(u => u.id === userId);
  if (idx !== -1) usersList.value[idx].role = role;
  showToast(`Роль обновлена: ${role}`);
};

const loadReviews = async () => {
  reviewsLoading.value = true;
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc')));
    reviewsList.value = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch {
    reviewsList.value = [];
  } finally {
    reviewsLoading.value = false;
  }
};

const deleteItem = (collectionName, id) => {
  confirmModal.value = {
    show: true,
    title: 'Удалить запись?',
    message: 'Это действие необратимо',
    action: async () => {
      await deleteDoc(doc(db, collectionName, id));
      if (collectionName === 'bookings') allBookings.value = allBookings.value.filter(b => b.id !== id);
      if (collectionName === 'users') usersList.value = usersList.value.filter(u => u.id !== id);
      if (collectionName === 'reviews') reviewsList.value = reviewsList.value.filter(r => r.id !== id);
      await loadStats();
      showToast('Удалено');
    }
  };
};

const getCategoryName = (cat) => {
  const found = categories.find(c => c.value === cat);
  return found ? found.label : (cat || '—');
};

const getStatusLabel = (status) => {
  const map = { pending: 'Ожидает', confirmed: 'Подтверждено', cancelled: 'Отменено' };
  return map[status] || status;
};

const formatDate = (ts) => {
  if (!ts) return '—';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('ru-RU');
};

const showToast = (msg) => {
  toast.value = msg;
  setTimeout(() => { toast.value = ''; }, 3000);
};

watch(activeTab, (tab) => {
  if (tab === 'restaurants' && !restaurantsList.value.length) loadRestaurants();
  if (tab === 'bookings' && !allBookings.value.length) loadBookings();
  if (tab === 'users' && !usersList.value.length) loadUsers();
  if (tab === 'reviews' && !reviewsList.value.length) loadReviews();
});

onMounted(async () => {
  await loadStats();
  await loadRestaurants();
});
</script>

<style scoped>
.admin-panel {
  min-height: 100vh;
  background: #111;
  color: #eee;
  padding: 80px 20px 60px;
}

.btn-back {
  position: fixed;
  top: 20px;
  left: 20px;
  background: rgba(0,0,0,0.85);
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
.btn-back:hover { background: #ff9800; color: #000; }

.admin-container { max-width: 1200px; margin: 0 auto; }

.admin-header { margin-bottom: 32px; }

.admin-title {
  font-size: 2rem;
  color: #ff9800;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin: 0 0 24px;
}

.admin-stats {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.stat-card {
  background: #1a1a1a;
  border: 1px solid #2c2c2c;
  border-radius: 16px;
  padding: 16px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 110px;
  transition: border-color 0.2s;
}
.stat-card:hover { border-color: #ff9800; }

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: #ff9800;
  line-height: 1;
}

.stat-label {
  font-size: 0.8rem;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.admin-nav {
  display: flex;
  gap: 4px;
  margin-bottom: 28px;
  border-bottom: 1px solid #2c2c2c;
  padding-bottom: 0;
}

.nav-tab {
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  color: #888;
  padding: 10px 24px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  margin-bottom: -1px;
  border-radius: 12px 12px 0 0;
}
.nav-tab:hover { color: #ff9800; }
.nav-tab.active { color: #ff9800; border-bottom-color: #ff9800; }

.section-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  gap: 16px;
  flex-wrap: wrap;
}

.section-title {
  font-size: 1.2rem;
  color: #fff;
  font-weight: 700;
  margin: 0;
  text-transform: uppercase;
}

.toolbar-filters { display: flex; gap: 10px; }

.filter-select,
.search-input {
  background: #1a1a1a;
  border: 1px solid #333;
  color: #eee;
  padding: 8px 14px;
  border-radius: 20px;
  font-size: 0.9rem;
  transition: border-color 0.2s;
}
.filter-select:focus,
.search-input:focus { outline: none; border-color: #ff9800; }

.loading-block {
  display: flex;
  justify-content: center;
  padding: 40px;
}

.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid #333;
  border-top: 3px solid #ff9800;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.data-table {
  background: #1a1a1a;
  border: 1px solid #2c2c2c;
  border-radius: 16px;
  overflow: hidden;
}

.table-header {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr 1fr 160px;
  gap: 12px;
  padding: 12px 16px;
  background: #222;
  font-size: 0.78rem;
  font-weight: 700;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 1px solid #2c2c2c;
}

.table-row {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr 1fr 160px;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid #1e1e1e;
  font-size: 0.9rem;
  align-items: center;
  transition: background 0.15s;
}
.table-row:hover { background: #1f1f1f; }
.table-row:last-child { border-bottom: none; }

.cell-main { font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cell-secondary { color: #888; font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cell-id { font-family: monospace; font-size: 0.8rem; color: #555; }
.cell-comment { color: #aaa; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 200px; }
.cell-actions { display: flex; gap: 6px; flex-wrap: wrap; }

.stars-cell { color: #ff9800; font-size: 0.85rem; letter-spacing: 1px; }

.empty-row {
  padding: 40px;
  text-align: center;
  color: #555;
  font-size: 0.9rem;
}

.status-badge {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 20px;
  text-transform: uppercase;
  white-space: nowrap;
}
.status-pending { background: #2a1f00; color: #ff9800; border: 1px solid #ff9800; }
.status-confirmed { background: #0d2818; color: #4caf50; border: 1px solid #4caf50; }
.status-cancelled { background: #1e1e1e; color: #555; border: 1px solid #333; }

.role-badge {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 20px;
  text-transform: uppercase;
}
.role-admin { background: #ff9800; color: #000; }
.role-user { background: #222; color: #888; border: 1px solid #333; }

.btn-sm {
  padding: 5px 12px;
  border-radius: 16px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-edit { background: transparent; border-color: #ff9800; color: #ff9800; }
.btn-edit:hover { background: #ff9800; color: #000; }

.btn-delete { background: transparent; border-color: #f44336; color: #f44336; }
.btn-delete:hover { background: #f44336; color: #fff; }

.btn-confirm { background: transparent; border-color: #4caf50; color: #4caf50; }
.btn-confirm:hover { background: #4caf50; color: #000; }

.btn-cancel { background: transparent; border-color: #f44336; color: #f44336; }
.btn-cancel:hover { background: #f44336; color: #fff; }

.btn-promote { background: transparent; border-color: #ff9800; color: #ff9800; }
.btn-promote:hover { background: #ff9800; color: #000; }

.btn-demote { background: transparent; border-color: #888; color: #888; }
.btn-demote:hover { background: #555; color: #fff; border-color: #555; }

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.form-modal {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 20px;
  padding: 32px;
  max-width: 700px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
}

.form-modal h3 {
  color: #ff9800;
  font-size: 1.1rem;
  font-weight: 700;
  text-transform: uppercase;
  margin: 0 0 20px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 14px;
}

.form-group { display: flex; flex-direction: column; gap: 6px; }
.form-group.full { grid-column: 1 / -1; }
.form-group label { font-size: 0.85rem; color: #888; }
.form-group input,
.form-group select,
.form-group textarea {
  background: #2a2a2a;
  border: 1px solid #3a3a3a;
  border-radius: 12px;
  color: #eee;
  padding: 9px 13px;
  font-size: 0.9rem;
  transition: border-color 0.2s;
}
.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus { outline: none; border-color: #ff9800; }

.confirm-modal {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 20px;
  padding: 32px;
  max-width: 420px;
  width: 100%;
  text-align: center;
}
.confirm-modal h3 { color: #ff9800; font-size: 1.1rem; margin: 0 0 10px; }
.confirm-modal p { color: #888; margin: 0 0 24px; font-size: 0.9rem; }

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 20px;
}

.btn-primary {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 10px 24px;
  border-radius: 24px;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  text-transform: uppercase;
  transition: background 0.2s;
}
.btn-primary:hover:not(:disabled) { background: #ffa726; }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

.btn-secondary {
  background: transparent;
  color: #aaa;
  border: 1px solid #444;
  padding: 10px 24px;
  border-radius: 24px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-secondary:hover { border-color: #888; color: #fff; }

.toast {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  background: #ff9800;
  color: #000;
  padding: 12px 28px;
  border-radius: 24px;
  font-size: 0.95rem;
  font-weight: 700;
  z-index: 2000;
  animation: fadeInUp 0.3s ease;
}
@keyframes fadeInUp {
  from { opacity: 0; transform: translateX(-50%) translateY(12px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

@media (max-width: 1024px) {
  .table-header,
  .table-row {
    grid-template-columns: 2fr 1fr 1fr 1fr 120px;
  }
  .table-header span:nth-child(4),
  .table-row span:nth-child(4) { display: none; }
}

@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .admin-stats { gap: 10px; }
  .stat-card { min-width: 80px; padding: 12px 16px; }
  .table-header,
  .table-row {
    grid-template-columns: 2fr 1fr 120px;
  }
  .table-header span:nth-child(2),
  .table-header span:nth-child(3),
  .table-row span:nth-child(2),
  .table-row span:nth-child(3) { display: none; }
}
</style>

