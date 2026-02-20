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

async function generateRestaurantId() {
  const countersRef = doc(db, 'counters', 'restaurants');
  const counterSnap = await getDoc(countersRef);

  let nextId = 1;
  if (counterSnap.exists()) {
    nextId = (counterSnap.data().count || 0) + 1;
  }

  await setDoc(countersRef, { count: nextId });
  return `restaurant_${nextId}`;
}

async function generateUserId() {
  const countersRef = doc(db, 'counters', 'users');
  const counterSnap = await getDoc(countersRef);

  let nextId = 1;
  if (counterSnap.exists()) {
    nextId = (counterSnap.data().count || 0) + 1;
  }

  await setDoc(countersRef, { count: nextId });
  return `user_${nextId}`;
}

export const restaurantsService = {
  async getAll(options = {}) {
    const { limit: limitCount = 10, lastDoc = null, sortBy = 'createdAt', sortOrder = 'desc' } = options;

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

    return {
      restaurants,
      lastDoc: lastVisible,
      hasMore: querySnapshot.docs.length === limitCount
    };
  },

  async getById(id) {
    const docRef = doc(db, 'restaurants', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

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

  async filter(filters = {}, options = {}) {
    const { limit: limitCount = 10, lastDoc = null, sortBy = 'createdAt', sortOrder = 'desc' } = options;
    const { category, minRating, priceRange, tags } = filters;

    console.log('Services.filter вызван с параметрами:', { category, minRating, priceRange, tags });

    const hasFilters = category || minRating || priceRange || (tags && tags.length > 0);

    console.log('Есть активные фильтры:', hasFilters);

    if (hasFilters) {
      let q = query(
        collection(db, 'restaurants'),
        orderBy(sortBy, sortOrder),
        limit(limitCount * 3)
      );

      if (lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      const querySnapshot = await getDocs(q);
      let allRestaurants = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      console.log('Получено всего документов:', allRestaurants.length);

      let filteredRestaurants = allRestaurants;

      if (category) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(r => r.category === category);
        console.log(`Фильтр по категории "${category}": ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      if (minRating) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(r => (r.rating || 0) >= minRating);
        console.log(`Фильтр по рейтингу >= ${minRating}: ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      if (priceRange) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(r => r.priceRange === priceRange);
        console.log(`Фильтр по цене ${priceRange}: ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      if (tags && tags.length > 0) {
        const beforeCount = filteredRestaurants.length;
        filteredRestaurants = filteredRestaurants.filter(restaurant => {
          return tags.every(tag => restaurant.tags?.includes(tag));
        });
        console.log(`Фильтр по тегам [${tags.join(', ')}]: ${beforeCount} -> ${filteredRestaurants.length}`);
      }

      const restaurants = filteredRestaurants.slice(0, limitCount);
      const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];

      console.log('Возвращаем ресторанов:', restaurants.length);

      return {
        restaurants,
        lastDoc: lastVisible,
        hasMore: filteredRestaurants.length > limitCount
      };
    } else {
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

      console.log('Без фильтров, возвращаем ресторанов:', restaurants.length);

      return {
        restaurants,
        lastDoc: lastVisible,
        hasMore: querySnapshot.docs.length === limitCount
      };
    }
  },

  subscribeToChanges(callback) {
    const q = query(collection(db, 'restaurants'), orderBy('createdAt', 'desc'));

    return onSnapshot(q, (snapshot) => {
      const restaurants = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      callback(restaurants);
    });
  },

  async create(restaurantData) {
    const customId = await generateRestaurantId();
    const restaurant = {
      ...restaurantData,
      customId,
      rating: 0,
      reviewsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, 'restaurants', customId), restaurant);
    return { id: customId, ...restaurant };
  },

  async update(id, restaurantData) {
    const docRef = doc(db, 'restaurants', id);
    await updateDoc(docRef, {
      ...restaurantData,
      updatedAt: serverTimestamp()
    });
    return { id, ...restaurantData };
  }
};

export const tablesService = {
  async getByRestaurant(restaurantId) {
    const q = query(
      collection(db, 'tables'),
      where('restaurantId', '==', restaurantId),
      where('isActive', '==', true)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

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

  async create(tableData) {
    const docRef = await addDoc(collection(db, 'tables'), tableData);
    return { id: docRef.id, ...tableData };
  },

  async update(id, tableData) {
    const docRef = doc(db, 'tables', id);
    await updateDoc(docRef, tableData);
    return { id, ...tableData };
  }
};

export const bookingsService = {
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

  async getByUser(userId) {
    const q = query(
      collection(db, 'bookings'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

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

  async updateStatus(id, status) {
    const docRef = doc(db, 'bookings', id);
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp()
    });
  },

  async cancel(id) {
    await this.updateStatus(id, 'cancelled');
  },

  async confirm(id) {
    await this.updateStatus(id, 'confirmed');
  },

  async delete(id) {
    await deleteDoc(doc(db, 'bookings', id));
  }
};

export const timeSlotsService = {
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

  async updateAvailability(id, available) {
    const docRef = doc(db, 'timeSlots', id);
    await updateDoc(docRef, { available });
  }
};

export const usersService = {
  async create(userData) {
    const customId = await generateUserId();
    const user = {
      ...userData,
      customId, // Добавляем кастомный ID в данные
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, 'users', customId), user);
    return { id: customId, ...user };
  },

  async createWithAuthId(authId, userData) {
    const customId = await generateUserId();
    const user = {
      ...userData,
      customId, // Кастомный ID (user_1, user_2, etc)
      authId,   // Firebase Auth UID для привязки
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, 'users', customId), user);

    await setDoc(doc(db, 'userAuthMap', authId), { customId });

    return { id: customId, ...user };
  },

  async getCustomIdByAuthId(authId) {
    const docRef = doc(db, 'userAuthMap', authId);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? docSnap.data().customId : null;
  },

  async getById(userId) {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

  async update(userId, userData) {
    const docRef = doc(db, 'users', userId);
    await updateDoc(docRef, userData);
  },

  async addFavorite(userId, restaurantId) {
    const user = await this.getById(userId);
    if (user && !user.favoriteRestaurants?.includes(restaurantId)) {
      const favorites = [...(user.favoriteRestaurants || []), restaurantId];
      await this.update(userId, { favoriteRestaurants: favorites });
    }
  },

    async removeFavorite(userId, restaurantId) {
    const user = await this.getById(userId);
    if (user) {
      const favorites = (user.favoriteRestaurants || []).filter(id => id !== restaurantId);
      await this.update(userId, { favoriteRestaurants: favorites });
    }
  }
};

export const reviewsService = {
  async create(reviewData) {
    const review = {
      ...reviewData,
      createdAt: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'reviews'), review);
    return { id: docRef.id, ...review };
  },

  async getByRestaurant(restaurantId) {
    const q = query(
      collection(db, 'reviews'),
      where('restaurantId', '==', restaurantId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getAverageRating(restaurantId) {
    const reviews = await this.getByRestaurant(restaurantId);
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
    return sum / reviews.length;
  }
};

export const notificationsService = {
  async create(notificationData) {
    const notification = {
      ...notificationData,
      isRead: false,
      createdAt: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'notifications'), notification);
    return { id: docRef.id, ...notification };
  },

  async getByUser(userId) {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async markAsRead(id) {
    const docRef = doc(db, 'notifications', id);
    await updateDoc(docRef, { isRead: true });
  },

  async markAllAsRead(userId) {
    const notifications = await this.getByUser(userId);
    const unread = notifications.filter(n => !n.isRead);
    await Promise.all(unread.map(n => this.markAsRead(n.id)));
  }
};
