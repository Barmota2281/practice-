import { db } from './config.js';
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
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
    const { limit: limitCount = 10, lastDoc = null, sortBy = 'createdAt', sortOrder = 'desc' } = options;

    let q = query(
      collection(db, 'restaurants'),
      orderBy(sortBy, sortOrder),
      limit(limitCount)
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
      hasMore: querySnapshot.docs.length === limitCount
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
    const { limit: limitCount = 10 } = options;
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
      .slice(0, limitCount);

    return results;
  },

  // Фильтрация ресторанов
  async filter(filters = {}, options = {}) {
    const { limit: limitCount = 10, lastDoc = null, sortBy = 'createdAt', sortOrder = 'desc' } = options;
    const { category, minRating, priceRange, tags } = filters;

    console.log('📊 Services.filter вызван с параметрами:', { category, minRating, priceRange, tags });

    // Если есть фильтры, используем клиентскую фильтрацию для большей гибкости
    const hasFilters = category || minRating || priceRange || (tags && tags.length > 0);

    console.log('🔧 Есть активные фильтры:', hasFilters);

    if (hasFilters) {
      // Получаем больше документов для фильтрации
      let q = query(
        collection(db, 'restaurants'),
        orderBy(sortBy, sortOrder),
        limit(limitCount * 3) // Получаем больше для компенсации фильтрации
      );

      if (lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      const querySnapshot = await getDocs(q);
      let allRestaurants = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      console.log('📦 Получено всего документов:', allRestaurants.length);

      // Применяем фильтры на клиентской стороне
      let filteredRestaurants = allRestaurants;

      if (category) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(r => r.category === category);
        console.log(`🎯 Фильтр по категории "${category}": ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      if (minRating) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(r => (r.rating || 0) >= minRating);
        console.log(`⭐ Фильтр по рейтингу >= ${minRating}: ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      if (priceRange) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(r => r.priceRange === priceRange);
        console.log(`💰 Фильтр по цене ${priceRange}: ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      if (tags && tags.length > 0) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(restaurant => {
          return tags.every(tag => restaurant.tags?.includes(tag));
        });
        console.log(`🏷️ Фильтр по тегам [${tags.join(', ')}]: ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      // Берем нужное количество
      const restaurants = filteredRestaurants.slice(0, limitCount);
      const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];

      console.log('✅ Возвращаем ресторанов:', restaurants.length);

      return {
        restaurants,
        lastDoc: lastVisible,
        hasMore: filteredRestaurants.length > limitCount
      };
    } else {
      // Без фильтров используем обычный запрос
      let q = query(
        collection(db, 'restaurants'),
        orderBy(sortBy, sortOrder),
        limit(limitCount)
      );

      if (lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      const querySnapshot = await getDocs(q);
      const restaurants = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];

      console.log('✅ Без фильтров, возвращаем ресторанов:', restaurants.length);

      return {
        restaurants,
        lastDoc: lastVisible,
        hasMore: querySnapshot.docs.length === limitCount
      };
    }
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
    await setDoc(doc(db, 'users', userId), user);
    return { id: userId, ...user };
  },

  // Получить пользователя по ID
  async getById(userId) {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

  // Обновить пользователя
  async update(userId, userData) {
    const docRef = doc(db, 'users', userId);
    await updateDoc(docRef, userData);
  },

  // Добавить ресторан в избранное
  async addFavorite(userId, restaurantId) {
    const user = await this.getById(userId);
    if (user && !user.favoriteRestaurants?.includes(restaurantId)) {
      const favorites = [...(user.favoriteRestaurants || []), restaurantId];
      await this.update(userId, { favoriteRestaurants: favorites });
    }
  },

  // Удалить ресторан из избранного
  async removeFavorite(userId, restaurantId) {
    const user = await this.getById(userId);
    if (user) {
      const favorites = (user.favoriteRestaurants || []).filter(id => id !== restaurantId);
      await this.update(userId, { favoriteRestaurants: favorites });
    }
  }
};

// ==================== ОТЗЫВЫ ====================
export const reviewsService = {
  // Создать отзыв
  async create(reviewData) {
    const review = {
      ...reviewData,
      createdAt: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'reviews'), review);
    return { id: docRef.id, ...review };
  },

  // Получить отзывы ресторана
  async getByRestaurant(restaurantId) {
    const q = query(
      collection(db, 'reviews'),
      where('restaurantId', '==', restaurantId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Получить средний рейтинг ресторана
  async getAverageRating(restaurantId) {
    const reviews = await this.getByRestaurant(restaurantId);
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
    return sum / reviews.length;
  }
};

// ==================== УВЕДОМЛЕНИЯ ====================
export const notificationsService = {
  // Создать уведомление
  async create(notificationData) {
    const notification = {
      ...notificationData,
      isRead: false,
      createdAt: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'notifications'), notification);
    return { id: docRef.id, ...notification };
  },

  // Получить уведомления пользователя
  async getByUser(userId) {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Пометить как прочитанное
  async markAsRead(id) {
    const docRef = doc(db, 'notifications', id);
    await updateDoc(docRef, { isRead: true });
  },

  // Пометить все как прочитанные
  async markAllAsRead(userId) {
    const notifications = await this.getByUser(userId);
    const unread = notifications.filter(n => !n.isRead);
    await Promise.all(unread.map(n => this.markAsRead(n.id)));
  }
};
