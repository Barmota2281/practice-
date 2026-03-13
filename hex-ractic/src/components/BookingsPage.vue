<template>
  <div class="bookings-page">
    <button @click="router.push('/')" class="btn-back">&larr; Назад к каталогу</button>

    <div class="bookings-container">
      <div class="page-header">
        <h1 class="page-title">Мои бронирования</h1>
        <div class="header-stats">
          <span class="stat-item">Активных: <strong>{{ activeCount }}</strong></span>
          <span class="stat-item">Всего: <strong>{{ bookings.length }}</strong></span>
        </div>
      </div>

      <div class="filters-bar">
        <button
          v-for="f in statusFilters"
          :key="f.key"
          @click="activeFilter = f.key"
          class="filter-btn"
          :class="{ active: activeFilter === f.key }"
        >
          {{ f.label }}
          <span class="filter-count">{{ getCountByStatus(f.key) }}</span>
        </button>
      </div>

      <div v-if="loading" class="loading-block">
        <div class="spinner"></div>
        <p>Загрузка бронирований...</p>
      </div>

      <div v-else-if="!filteredBookings.length" class="empty-block">
        <div class="empty-icon">&#x1F4C5;</div>
        <h3>{{ activeFilter === 'all' ? 'У вас пока нет бронирований' : 'Нет бронирований с таким статусом' }}</h3>
        <p>Перейдите в каталог и забронируйте столик в любом ресторане</p>
        <button @click="router.push('/')" class="btn-primary">Перейти в каталог</button>
      </div>

      <div v-else class="bookings-list">
        <div
          v-for="booking in filteredBookings"
          :key="booking.id"
          class="booking-card"
          :class="'card-' + (booking.status || 'pending')"
        >
          <div class="card-header">
            <div class="restaurant-info">
              <h3 class="restaurant-name">{{ booking.restaurantName || 'Ресторан' }}</h3>
              <span class="booking-id">#{{ booking.id?.slice(0, 8) }}</span>
            </div>
            <span class="status-badge" :class="'status-' + (booking.status || 'pending')">
              {{ getStatusLabel(booking.status) }}
            </span>
          </div>

          <div class="card-body">
            <div class="booking-details">
              <div class="detail-row">
                <span class="detail-label">Дата и время</span>
                <span class="detail-value">{{ booking.date }} в {{ booking.time }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Гостей</span>
                <div class="guests-control">
                  <button
                    v-if="canEdit(booking)"
                    @click="decrementGuests(booking)"
                    class="qty-btn"
                    :disabled="booking.guests <= 1 || updating === booking.id"
                  >-</button>
                  <span class="guests-count">{{ booking.guests }} {{ guestsWord(booking.guests) }}</span>
                  <button
                    v-if="canEdit(booking)"
                    @click="incrementGuests(booking)"
                    class="qty-btn"
                    :disabled="booking.guests >= 10 || updating === booking.id"
                  >+</button>
                </div>
              </div>
              <div class="detail-row" v-if="booking.customerName">
                <span class="detail-label">Имя</span>
                <span class="detail-value">{{ booking.customerName }}</span>
              </div>
              <div class="detail-row" v-if="booking.customerPhone">
                <span class="detail-label">Телефон</span>
                <span class="detail-value">{{ booking.customerPhone }}</span>
              </div>
              <div class="detail-row" v-if="booking.comment">
                <span class="detail-label">Комментарий</span>
                <span class="detail-value comment">{{ booking.comment }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Создано</span>
                <span class="detail-value">{{ formatDate(booking.createdAt) }}</span>
              </div>
            </div>

            <div v-if="editingId === booking.id" class="edit-form">
              <h4 class="edit-title">Изменить бронирование</h4>
              <div class="edit-grid">
                <div class="form-group">
                  <label>Дата</label>
                  <input type="date" v-model="editForm.date" :min="minDate" />
                </div>
                <div class="form-group">
                  <label>Время</label>
                  <select v-model="editForm.time">
                    <option v-for="slot in timeSlots" :key="slot" :value="slot">{{ slot }}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Имя</label>
                  <input type="text" v-model="editForm.customerName" />
                </div>
                <div class="form-group">
                  <label>Телефон</label>
                  <input type="tel" v-model="editForm.customerPhone" />
                </div>
              </div>
              <div class="form-group">
                <label>Комментарий</label>
                <textarea v-model="editForm.comment" rows="2"></textarea>
              </div>
              <div class="edit-actions">
                <button @click="saveEdit(booking.id)" class="btn-primary" :disabled="updating === booking.id">
                  {{ updating === booking.id ? 'Сохранение...' : 'Сохранить' }}
                </button>
                <button @click="editingId = null" class="btn-secondary">Отмена</button>
              </div>
            </div>
          </div>

          <div class="card-footer">
            <div class="footer-left">
              <span class="created-ago">{{ timeAgo(booking.createdAt) }}</span>
            </div>
            <div class="card-actions">
              <button
                v-if="canEdit(booking) && editingId !== booking.id"
                @click="startEdit(booking)"
                class="btn-action btn-edit"
              >
                Изменить
              </button>
              <button
                v-if="canEdit(booking)"
                @click="confirmCancel(booking)"
                class="btn-action btn-cancel"
                :disabled="updating === booking.id"
              >
                Отменить
              </button>
              <button
                v-if="booking.status === 'cancelled'"
                @click="deleteBooking(booking.id)"
                class="btn-action btn-delete"
                :disabled="updating === booking.id"
              >
                Удалить
              </button>
              <button
                @click="router.push(`/restaurant/${booking.restaurantId}`)"
                class="btn-action btn-view"
              >
                Смотреть ресторан
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activeCount > 0 && activeFilter !== 'cancelled'" class="finalize-panel">
        <div class="finalize-info">
          <span class="finalize-label">Активных бронирований:</span>
          <span class="finalize-count">{{ activeCount }}</span>
        </div>
        <div class="finalize-actions">
          <button @click="confirmAll" class="btn-confirm-all" :disabled="confirming">
            {{ confirming ? 'Подтверждение...' : 'Подтвердить все' }}
          </button>
          <button @click="showCancelAllModal = true" class="btn-cancel-all">
            Отменить все активные
          </button>
        </div>
      </div>
    </div>

    <div v-if="showCancelModal" class="modal-overlay" @click.self="showCancelModal = false">
      <div class="confirm-modal">
        <h3>Отменить бронирование?</h3>
        <p>{{ cancelTarget?.restaurantName }} — {{ cancelTarget?.date }} в {{ cancelTarget?.time }}</p>
        <div class="modal-actions">
          <button @click="doCancel" class="btn-primary">Да, отменить</button>
          <button @click="showCancelModal = false" class="btn-secondary">Нет</button>
        </div>
      </div>
    </div>

    <div v-if="showCancelAllModal" class="modal-overlay" @click.self="showCancelAllModal = false">
      <div class="confirm-modal">
        <h3>Отменить все активные бронирования?</h3>
        <p>Это действие отменит {{ activeCount }} бронирований</p>
        <div class="modal-actions">
          <button @click="doCancelAll" class="btn-primary">Да, отменить все</button>
          <button @click="showCancelAllModal = false" class="btn-secondary">Нет</button>
        </div>
      </div>
    </div>

    <div v-if="successMessage" class="toast">{{ successMessage }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { bookingsService } from '../firebase/services';
import { doc, updateDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const props = defineProps({
  user: { type: Object, required: true }
});

const router = useRouter();

const bookings = ref([]);
const loading = ref(false);
const updating = ref(null);
const confirming = ref(false);
const editingId = ref(null);
const activeFilter = ref('all');
const showCancelModal = ref(false);
const showCancelAllModal = ref(false);
const cancelTarget = ref(null);
const successMessage = ref('');

const editForm = ref({
  date: '',
  time: '',
  customerName: '',
  customerPhone: '',
  comment: ''
});

const statusFilters = [
  { key: 'all', label: 'Все' },
  { key: 'pending', label: 'Ожидают' },
  { key: 'confirmed', label: 'Подтверждены' },
  { key: 'cancelled', label: 'Отменены' }
];

const timeSlots = [
  '10:00','10:30','11:00','11:30','12:00','12:30',
  '13:00','13:30','14:00','14:30','15:00','15:30',
  '16:00','16:30','17:00','17:30','18:00','18:30',
  '19:00','19:30','20:00','20:30','21:00','21:30','22:00'
];

const minDate = computed(() => new Date().toISOString().split('T')[0]);

const filteredBookings = computed(() => {
  if (activeFilter.value === 'all') return bookings.value;
  return bookings.value.filter(b => (b.status || 'pending') === activeFilter.value);
});

const activeCount = computed(() =>
  bookings.value.filter(b => b.status === 'pending' || b.status === 'confirmed').length
);

const getCountByStatus = (key) => {
  if (key === 'all') return bookings.value.length;
  return bookings.value.filter(b => (b.status || 'pending') === key).length;
};

const canEdit = (booking) =>
  booking.status === 'pending' || booking.status === 'confirmed';

const loadBookings = async () => {
  loading.value = true;
  try {
    bookings.value = await bookingsService.getByUser(props.user.uid);
  } catch {
    bookings.value = [];
  } finally {
    loading.value = false;
  }
};

const startEdit = (booking) => {
  editingId.value = booking.id;
  editForm.value = {
    date: booking.date || '',
    time: booking.time || '',
    customerName: booking.customerName || '',
    customerPhone: booking.customerPhone || '',
    comment: booking.comment || ''
  };
};

const saveEdit = async (id) => {
  updating.value = id;
  try {
    await updateDoc(doc(db, 'bookings', id), {
      date: editForm.value.date,
      time: editForm.value.time,
      customerName: editForm.value.customerName,
      customerPhone: editForm.value.customerPhone,
      comment: editForm.value.comment,
      updatedAt: serverTimestamp()
    });
    editingId.value = null;
    await loadBookings();
    showToast('Бронирование обновлено');
  } catch (err) {
    alert('Ошибка: ' + err.message);
  } finally {
    updating.value = null;
  }
};

const incrementGuests = async (booking) => {
  if (booking.guests >= 10) return;
  updating.value = booking.id;
  try {
    await updateDoc(doc(db, 'bookings', booking.id), {
      guests: booking.guests + 1,
      updatedAt: serverTimestamp()
    });
    booking.guests += 1;
    showToast('Количество гостей обновлено');
  } catch (err) {
    alert('Ошибка: ' + err.message);
  } finally {
    updating.value = null;
  }
};

const decrementGuests = async (booking) => {
  if (booking.guests <= 1) return;
  updating.value = booking.id;
  try {
    await updateDoc(doc(db, 'bookings', booking.id), {
      guests: booking.guests - 1,
      updatedAt: serverTimestamp()
    });
    booking.guests -= 1;
    showToast('Количество гостей обновлено');
  } catch (err) {
    alert('Ошибка: ' + err.message);
  } finally {
    updating.value = null;
  }
};

const confirmCancel = (booking) => {
  cancelTarget.value = booking;
  showCancelModal.value = true;
};

const doCancel = async () => {
  if (!cancelTarget.value) return;
  updating.value = cancelTarget.value.id;
  showCancelModal.value = false;
  try {
    await bookingsService.cancel(cancelTarget.value.id);
    await loadBookings();
    showToast('Бронирование отменено');
  } catch (err) {
    alert('Ошибка: ' + err.message);
  } finally {
    updating.value = null;
    cancelTarget.value = null;
  }
};

const deleteBooking = async (id) => {
  updating.value = id;
  try {
    await deleteDoc(doc(db, 'bookings', id));
    bookings.value = bookings.value.filter(b => b.id !== id);
    showToast('Бронирование удалено');
  } catch (err) {
    alert('Ошибка: ' + err.message);
  } finally {
    updating.value = null;
  }
};

const confirmAll = async () => {
  confirming.value = true;
  try {
    const active = bookings.value.filter(b => b.status === 'pending');
    await Promise.all(active.map(b => bookingsService.confirm(b.id)));
    await loadBookings();
    showToast(`Подтверждено ${active.length} бронирований`);
  } catch (err) {
    alert('Ошибка: ' + err.message);
  } finally {
    confirming.value = false;
  }
};

const doCancelAll = async () => {
  showCancelAllModal.value = false;
  confirming.value = true;
  try {
    const active = bookings.value.filter(b => b.status === 'pending' || b.status === 'confirmed');
    await Promise.all(active.map(b => bookingsService.cancel(b.id)));
    await loadBookings();
    showToast(`Отменено ${active.length} бронирований`);
  } catch (err) {
    alert('Ошибка: ' + err.message);
  } finally {
    confirming.value = false;
  }
};

const getStatusLabel = (status) => {
  const map = { pending: 'Ожидает', confirmed: 'Подтверждено', cancelled: 'Отменено' };
  return map[status] || 'Ожидает';
};

const guestsWord = (n) => {
  if (n === 1) return 'гость';
  if (n >= 2 && n <= 4) return 'гостя';
  return 'гостей';
};

const formatDate = (ts) => {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
};

const timeAgo = (ts) => {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'только что';
  if (mins < 60) return `${mins} мин. назад`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ч. назад`;
  const days = Math.floor(hrs / 24);
  return `${days} дн. назад`;
};

const showToast = (msg) => {
  successMessage.value = msg;
  setTimeout(() => { successMessage.value = ''; }, 3000);
};

onMounted(loadBookings);
</script>

<style scoped>
.bookings-page {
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

.bookings-container {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28px;
}

.page-title {
  font-size: 2rem;
  color: #ff9800;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin: 0;
}

.header-stats {
  display: flex;
  gap: 20px;
}

.stat-item {
  font-size: 0.95rem;
  color: #888;
}
.stat-item strong { color: #ff9800; }

.filters-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.filter-btn {
  background: transparent;
  border: 1px solid #333;
  color: #888;
  padding: 8px 16px;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}
.filter-btn:hover { border-color: #ff9800; color: #ff9800; }
.filter-btn.active { background: #ff9800; border-color: #ff9800; color: #000; font-weight: 600; }

.filter-count {
  background: rgba(255,255,255,0.15);
  padding: 1px 8px;
  border-radius: 20px;
  font-size: 0.8rem;
}
.filter-btn.active .filter-count { background: rgba(0,0,0,0.2); }

.loading-block {
  text-align: center;
  padding: 60px;
  color: #888;
}

.spinner {
  width: 44px;
  height: 44px;
  border: 3px solid #333;
  border-top: 3px solid #ff9800;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}
@keyframes spin { to { transform: rotate(360deg); } }

.empty-block {
  text-align: center;
  padding: 80px 20px;
  background: #1a1a1a;
  border: 1px solid #2c2c2c;
  border-radius: 20px;
}
.empty-icon { font-size: 3rem; margin-bottom: 16px; }
.empty-block h3 { color: #ff9800; font-size: 1.3rem; margin-bottom: 10px; }
.empty-block p { color: #666; margin-bottom: 24px; }

.bookings-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 30px;
}

.booking-card {
  background: #1a1a1a;
  border: 1px solid #2c2c2c;
  border-radius: 20px;
  overflow: hidden;
  transition: border-color 0.2s;
}
.booking-card:hover { border-color: #444; }
.card-pending { border-left: 3px solid #ff9800; }
.card-confirmed { border-left: 3px solid #4caf50; }
.card-cancelled { border-left: 3px solid #555; opacity: 0.7; }

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 16px 20px 12px;
  border-bottom: 1px solid #222;
}

.restaurant-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.restaurant-name {
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff;
  margin: 0;
}

.booking-id {
  font-size: 0.75rem;
  color: #555;
  font-family: monospace;
}

.status-badge {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 4px 14px;
  border-radius: 20px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
}
.status-pending { background: #2a1f00; color: #ff9800; border: 1px solid #ff9800; }
.status-confirmed { background: #0d2818; color: #4caf50; border: 1px solid #4caf50; }
.status-cancelled { background: #1e1e1e; color: #555; border: 1px solid #333; }

.card-body {
  padding: 16px 20px;
}

.booking-details {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 0;
}

.detail-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.detail-label {
  min-width: 120px;
  font-size: 0.85rem;
  color: #666;
  flex-shrink: 0;
}

.detail-value {
  font-size: 0.95rem;
  color: #ddd;
}
.detail-value.comment { color: #aaa; font-style: italic; }

.guests-control {
  display: flex;
  align-items: center;
  gap: 10px;
}

.qty-btn {
  width: 28px;
  height: 28px;
  background: #222;
  border: 1px solid #ff9800;
  color: #ff9800;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  padding: 0;
}
.qty-btn:hover:not(:disabled) { background: #ff9800; color: #000; }
.qty-btn:disabled { opacity: 0.3; cursor: not-allowed; border-color: #444; color: #444; }

.guests-count {
  font-size: 0.95rem;
  color: #ddd;
  min-width: 70px;
  text-align: center;
}

.edit-form {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #2c2c2c;
}

.edit-title {
  color: #ff9800;
  font-size: 1rem;
  font-weight: 600;
  margin: 0 0 14px;
  text-transform: uppercase;
}

.edit-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 12px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.form-group label { font-size: 0.85rem; color: #888; }
.form-group input,
.form-group select,
.form-group textarea {
  background: #222;
  border: 1px solid #3a3a3a;
  border-radius: 12px;
  color: #eee;
  padding: 8px 10px;
  font-size: 0.9rem;
  transition: border-color 0.2s;
}
.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #ff9800;
}

.edit-actions {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  background: #161616;
  border-top: 1px solid #222;
}

.created-ago { font-size: 0.8rem; color: #555; }

.card-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.btn-action {
  padding: 7px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}
.btn-action:disabled { opacity: 0.5; cursor: not-allowed; }

.btn-edit {
  background: transparent;
  border-color: #ff9800;
  color: #ff9800;
}
.btn-edit:hover { background: #ff9800; color: #000; }

.btn-cancel {
  background: transparent;
  border-color: #f44336;
  color: #f44336;
}
.btn-cancel:hover:not(:disabled) { background: #f44336; color: #fff; }

.btn-delete {
  background: transparent;
  border-color: #555;
  color: #888;
}
.btn-delete:hover:not(:disabled) { background: #333; color: #fff; border-color: #666; }

.btn-view {
  background: transparent;
  border-color: #444;
  color: #aaa;
}
.btn-view:hover { border-color: #888; color: #fff; }

.finalize-panel {
  background: #1a1a1a;
  border: 1px solid #ff9800;
  border-radius: 20px;
  padding: 20px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.finalize-info {
  display: flex;
  align-items: center;
  gap: 10px;
}
.finalize-label { font-size: 1rem; color: #bbb; }
.finalize-count {
  font-size: 1.8rem;
  font-weight: 700;
  color: #ff9800;
  line-height: 1;
}

.finalize-actions {
  display: flex;
  gap: 12px;
}

.btn-confirm-all {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 12px 28px;
  border-radius: 24px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  text-transform: uppercase;
  transition: background 0.2s;
}
.btn-confirm-all:hover:not(:disabled) { background: #ffa726; }
.btn-confirm-all:disabled { opacity: 0.6; cursor: not-allowed; }

.btn-cancel-all {
  background: transparent;
  color: #f44336;
  border: 1px solid #f44336;
  padding: 12px 28px;
  border-radius: 24px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  text-transform: uppercase;
  transition: all 0.2s;
}
.btn-cancel-all:hover { background: #f44336; color: #fff; }

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.confirm-modal {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 20px;
  padding: 32px;
  max-width: 420px;
  width: 100%;
  text-align: center;
}
.confirm-modal h3 { color: #ff9800; font-size: 1.2rem; margin-bottom: 12px; }
.confirm-modal p { color: #aaa; margin-bottom: 24px; font-size: 0.95rem; }

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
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

@media (max-width: 640px) {
  .page-header { flex-direction: column; align-items: flex-start; gap: 10px; }
  .edit-grid { grid-template-columns: 1fr; }
  .finalize-panel { flex-direction: column; align-items: flex-start; }
  .card-actions { justify-content: flex-start; }
}
</style>


