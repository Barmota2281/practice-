import { db } from './config.js';
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';

// ==================== РЕСТОРАНЫ ====================
export const restaurantsService = {
  // Получить все рестораны с пагинацией
  async getAll(options = {}) {
    const { limit = 10, lastDoc = null, sortBy = 'createdAt', sortOrder = 'desc' } = options;

    let q = query(
      collection(db, 'restaurants'),
      orderBy(sortBy, sortOrder),
      limit(limit)
    );

    if (lastDoc) {
      const { startAfter } = await import('firebase/firestore');
      q = query(q, startAfter(lastDoc));
    }

    const querySnapshot = await getDocs(q);
    const restaurants = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];

    return {
      restaurants,
      lastDoc: lastVisible,
      hasMore: querySnapshot.docs.length === limit
    };
  },

  // Получить ресторан по ID
  async getById(id) {
    const docRef = doc(db, 'restaurants', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

  // Поиск ресторанов по названию или описанию
  async search(searchTerm, options = {}) {
    const { limit = 10 } = options;
    const querySnapshot = await getDocs(collection(db, 'restaurants'));

    const searchLower = searchTerm.toLowerCase();
    const results = querySnapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter(restaurant => {
        const nameMatch = restaurant.name?.toLowerCase().includes(searchLower);
        const descMatch = restaurant.description?.toLowerCase().includes(searchLower);
        const addressMatch = restaurant.address?.toLowerCase().includes(searchLower);
        return nameMatch || descMatch || addressMatch;
      })
      .slice(0, limit);

    return results;
  },

  // Фильтрация ресторанов
  async filter(filters = {}, options = {}) {
    const { limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
    const { category, minRating, priceRange, tags } = filters;

    let q = query(collection(db, 'restaurants'));

    if (category) {
      q = query(q, where('category', '==', category));
    }

    if (minRating) {
      q = query(q, where('rating', '>=', minRating));
    }

    if (priceRange) {
      q = query(q, where('priceRange', '==', priceRange));
    }

    q = query(q, orderBy(sortBy, sortOrder), limit(limit));

    const querySnapshot = await getDocs(q);
    let results = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Фильтрация по тегам (клиентская сторона)
    if (tags && tags.length > 0) {
      results = results.filter(restaurant => {
        return tags.every(tag => restaurant.tags?.includes(tag));
      });
    }

    return results;
  },

  // Real-time подписка на изменения
  subscribeToChanges(callback) {
    const q = query(collection(db, 'restaurants'), orderBy('createdAt', 'desc'));

    return onSnapshot(q, (snapshot) => {
      const restaurants = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      callback(restaurants);
    });
  },

  // Создать ресторан
  async create(restaurantData) {
    const restaurant = {
      ...restaurantData,
      rating: 0,
      reviewsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'restaurants'), restaurant);
    return { id: docRef.id, ...restaurant };
  },

  // Обновить ресторан
  async update(id, restaurantData) {
    const docRef = doc(db, 'restaurants', id);
    await updateDoc(docRef, {
      ...restaurantData,
      updatedAt: serverTimestamp()
    });
    return { id, ...restaurantData };
  }
};

// ==================== СТОЛИКИ ====================
export const tablesService = {
  // Получить все столики ресторана
  async getByRestaurant(restaurantId) {
    const q = query(
      collection(db, 'tables'),
      where('restaurantId', '==', restaurantId),
      where('isActive', '==', true)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Получить столики по вместимости
  async getByCapacity(restaurantId, minCapacity) {
    const q = query(
      collection(db, 'tables'),
      where('restaurantId', '==', restaurantId),
      where('capacity', '>=', minCapacity),
      where('isActive', '==', true)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Создать столик
  async create(tableData) {
    const docRef = await addDoc(collection(db, 'tables'), tableData);
    return { id: docRef.id, ...tableData };
  },

  // Обновить столик
  async update(id, tableData) {
    const docRef = doc(db, 'tables', id);
    await updateDoc(docRef, tableData);
    return { id, ...tableData };
  }
};

// ==================== БРОНИРОВАНИЯ ====================
export const bookingsService = {
  // Создать бронирование
  async create(bookingData) {
    const booking = {
      ...bookingData,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'bookings'), booking);
    return { id: docRef.id, ...booking };
  },

  // Получить бронирования пользователя
  async getByUser(userId) {
    const q = query(
      collection(db, 'bookings'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Получить бронирования ресторана по дате
  async getByRestaurantAndDate(restaurantId, date) {
    const q = query(
      collection(db, 'bookings'),
      where('restaurantId', '==', restaurantId),
      where('date', '==', date),
      where('status', 'in', ['pending', 'confirmed'])
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Обновить статус бронирования
  async updateStatus(id, status) {
    const docRef = doc(db, 'bookings', id);
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp()
    });
  },

  // Отменить бронирование
  async cancel(id) {
    await this.updateStatus(id, 'cancelled');
  },

  // Подтвердить бронирование
  async confirm(id) {
    await this.updateStatus(id, 'confirmed');
  },

  // Удалить бронирование
  async delete(id) {
    await deleteDoc(doc(db, 'bookings', id));
  }
};

// ==================== ВРЕМЕННЫЕ СЛОТЫ ====================
export const timeSlotsService = {
  // Получить доступные слоты
  async getAvailable(restaurantId, date) {
    const q = query(
      collection(db, 'timeSlots'),
      where('restaurantId', '==', restaurantId),
      where('date', '==', date),
      where('available', '==', true)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Обновить доступность слота
  async updateAvailability(id, available) {
    const docRef = doc(db, 'timeSlots', id);
    await updateDoc(docRef, { available });
  }
};

// ==================== ПОЛЬЗОВАТЕЛИ ====================
export const usersService = {
  // Создать пользователя
  async create(userId, userData) {
    const user = {
      ...userData,
      createdAt: serverTimestamp()
    };
    await addDoc(doc(db, 'users', userId), user);
    return { id: userId, ...user };
  },

  // Получить пользователя по ID
  async getById(