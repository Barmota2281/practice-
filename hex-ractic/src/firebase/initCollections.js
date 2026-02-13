import { db } from './config.js';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

// Функция для создания тестовых данных для коллекции restaurants
export async function createRestaurantsCollection() {
  try {
    const restaurantsRef = collection(db, 'restaurants');

    const sampleRestaurants = [
      {
        name: 'La Piazza',
        address: 'ул. Ленина, 10',
        description: 'Уютный итальянский ресторан с традиционной кухней и дровяной печью. Лучшая паста и пицца в городе.',
        rating: 4.8,
        priceRange: 2,
        category: 'italian',
        tags: ['Пицца', 'Паста', 'Вино', 'Семейный'],
        images: ['https://placehold.co/600x400/orange/white?text=Italian+Food'],
        openingHours: {
          mon: '10:00-23:00',
          tue: '10:00-23:00',
          wed: '10:00-23:00',
          thu: '10:00-23:00',
          fri: '10:00-00:00',
          sat: '11:00-00:00',
          sun: '11:00-23:00'
        },
        reviewsCount: 124,
        createdAt: serverTimestamp()
      },
      {
        name: 'Сакура',
        address: 'пр. Мира, 45',
        description: 'Аутентичная японская кухня. Свежие суши, сашими и горячие блюда от шеф-повара из Токио.',
        rating: 4.5,
        priceRange: 3,
        category: 'japanese',
        tags: ['Суши', 'Роллы', 'Морепродукты', 'Бизнес-ланч'],
        images: ['https://placehold.co/600x400/red/white?text=Sushi'],
        openingHours: {
          mon: '11:00-23:00',
          tue: '11:00-23:00',
          wed: '11:00-23:00',
          thu: '11:00-23:00',
          fri: '11:00-00:00',
          sat: '12:00-00:00',
          sun: '12:00-23:00'
        },
        reviewsCount: 89,
        createdAt: serverTimestamp()
      },
      {
        name: 'Бургер Кингдом',
        address: 'ул. Гагарина, 101',
        description: 'Сочные бургеры из мраморной говядины, крафтовое пиво и отличная атмосфера.',
        rating: 4.2,
        priceRange: 1,
        category: 'american',
        tags: ['Бургеры', 'Крафт', 'Фастфуд', 'С друзьями'],
        images: ['https://placehold.co/600x400/black/white?text=Burgers'],
        openingHours: {
          mon: '10:00-22:00',
          tue: '10:00-22:00',
          wed: '10:00-22:00',
          thu: '10:00-22:00',
          fri: '10:00-23:00',
          sat: '11:00-23:00',
          sun: '11:00-22:00'
        },
        reviewsCount: 215,
        createdAt: serverTimestamp()
      },
      {
        name: 'Матрешка',
        address: 'пл. Победы, 1',
        description: 'Традиционная русская кухня в современном исполнении. Борщ, пельмени и блины по старинным рецептам.',
        rating: 4.7,
        priceRange: 2,
        category: 'russian',
        tags: ['Русская кухня', 'Борщ', 'Пельмени', 'Банкеты'],
        images: ['https://placehold.co/600x400/green/white?text=Russian+Food'],
        openingHours: {
          mon: '12:00-23:00',
          tue: '12:00-23:00',
          wed: '12:00-23:00',
          thu: '12:00-23:00',
          fri: '12:00-00:00',
          sat: '12:00-00:00',
          sun: '12:00-23:00'
        },
        reviewsCount: 156,
        createdAt: serverTimestamp()
      },
      {
        name: 'Золотой Дракон',
        address: 'ул. Кирова, 15',
        description: 'Ресторан паназиатской кухни. Острый том-ям, пад-тай и утка по-пекински.',
        rating: 4.6,
        priceRange: 2,
        category: 'asian',
        tags: ['Паназия', 'Острое', 'Том-ям', 'Экзотика'],
        images: ['https://placehold.co/600x400/yellow/black?text=Asian+Food'],
        openingHours: {
          mon: '11:00-23:00',
          tue: '11:00-23:00',
          wed: '11:00-23:00',
          thu: '11:00-23:00',
          fri: '11:00-00:00',
          sat: '12:00-00:00',
          sun: '12:00-23:00'
        },
        reviewsCount: 98,
        createdAt: serverTimestamp()
      }
    ];

    for (const restaurant of sampleRestaurants) {
      const docRef = await addDoc(restaurantsRef, restaurant);
      console.log(`Ресторан ${restaurant.name} создан с ID: ${docRef.id}`);
    }

    console.log('✅ Коллекция restaurants успешно создана!');
  } catch (error) {
    console.error('Ошибка при создании коллекции restaurants:', error);
  }
}

// Функция для создания тестовых данных для коллекции tables
export async function createTablesCollection() {
  try {
    const tablesRef = collection(db, 'tables');

    const sampleTables = [
      {
        number: 1,
        capacity: 2,
        location: 'У окна',
        isActive: true,
        minBookingTime: 60,
        restaurantId: 'restaurant_1' // Замените на реальный ID ресторана
      },
      {
        number: 2,
        capacity: 4,
        location: 'В зале',
        isActive: true,
        minBookingTime: 90,
        restaurantId: 'restaurant_1'
      },
      {
        number: 3,
        capacity: 6,
        location: 'На террасе',
        isActive: true,
        minBookingTime: 90,
        restaurantId: 'restaurant_1'
      },
      {
        number: 4,
        capacity: 2,
        location: 'В зале',
        isActive: true,
        minBookingTime: 60,
        restaurantId: 'restaurant_1'
      },
      {
        number: 5,
        capacity: 8,
        location: 'VIP зал',
        isActive: true,
        minBookingTime: 120,
        restaurantId: 'restaurant_1'
      }
    ];

    for (const table of sampleTables) {
      const docRef = await addDoc(tablesRef, table);
      console.log(`Столик ${table.number} создан с ID: ${docRef.id}`);
    }

    console.log('✅ Коллекция tables успешно создана!');
  } catch (error) {
    console.error('Ошибка при создании коллекции tables:', error);
  }
}

// Функция для создания коллекции bookings
export async function createBookingsCollection() {
  try {
    const bookingsRef = collection(db, 'bookings');

    const sampleBooking = {
      restaurantId: 'restaurant_1',
      tableId: 'table_1',
      userId: 'user_1',
      guestName: 'Иван Иванов',
      guestPhone: '+7 999 123-45-67',
      guestEmail: 'ivan@example.com',
      date: '2026-02-15',
      timeSlot: '19:00',
      duration: 90,
      numberOfGuests: 4,
      status: 'confirmed',
      specialRequests: 'Столик у окна, детский стульчик',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const docRef = await addDoc(bookingsRef, sampleBooking);
    console.log(`✅ Коллекция bookings создана с образцом ID: ${docRef.id}`);
  } catch (error) {
    console.error('Ошибка при создании коллекции bookings:', error);
  }
}

// Функция для создания коллекции users
export async function createUsersCollection() {
  try {
    const usersRef = collection(db, 'users');

    const sampleUsers = [
      {
        email: 'admin@restaurant.com',
        displayName: 'Администратор',
        phone: '+7 999 111-11-11',
        role: 'admin',
        favoriteRestaurants: [],
        createdAt: serverTimestamp()
      },
      {
        email: 'manager@restaurant.com',
        displayName: 'Менеджер',
        phone: '+7 999 222-22-22',
        role: 'manager',
        favoriteRestaurants: [],
        createdAt: serverTimestamp()
      },
      {
        email: 'customer@example.com',
        displayName: 'Клиент Тестовый',
        phone: '+7 999 333-33-33',
        role: 'customer',
        favoriteRestaurants: ['restaurant_1'],
        createdAt: serverTimestamp()
      }
    ];

    for (const user of sampleUsers) {
      const docRef = await addDoc(usersRef, user);
      console.log(`Пользователь ${user.displayName} создан с ID: ${docRef.id}`);
    }

    console.log('✅ Коллекция users успешно создана!');
  } catch (error) {
    console.error('Ошибка при создании коллекции users:', error);
  }
}

// Функция для создания коллекции timeSlots
export async function createTimeSlotsCollection() {
  try {
    const timeSlotsRef = collection(db, 'timeSlots');

    const times = ['12:00', '13:00', '14:00', '15:00', '18:00', '19:00', '20:00', '21:00'];
    const dates = ['2026-02-15', '2026-02-16', '2026-02-17'];

    for (const date of dates) {
      for (const time of times) {
        const timeSlot = {
          restaurantId: 'restaurant_1',
          tableId: 'table_1',
          date: date,
          time: time,
          available: true,
          maxGuests: 4
        };

        await addDoc(timeSlotsRef, timeSlot);
      }
    }

    console.log('✅ Коллекция timeSlots успешно создана!');
  } catch (error) {
    console.error('Ошибка при создании коллекции timeSlots:', error);
  }
}

// Функция для создания коллекции reviews
export async function createReviewsCollection() {
  try {
    const reviewsRef = collection(db, 'reviews');

    const sampleReviews = [
      {
        restaurantId: 'restaurant_1',
        userId: 'user_1',
        bookingId: 'booking_1',
        rating: 5,
        comment: 'Отличный ресторан! Прекрасная кухня и обслуживание.',
        createdAt: serverTimestamp()
      },
      {
        restaurantId: 'restaurant_1',
        userId: 'user_2',
        bookingId: 'booking_2',
        rating: 4,
        comment: 'Хорошее место, но немного шумно.',
        createdAt: serverTimestamp()
      }
    ];

    for (const review of sampleReviews) {
      const docRef = await addDoc(reviewsRef, review);
      console.log(`Отзыв создан с ID: ${docRef.id}`);
    }

    console.log('✅ Коллекция reviews успешно создана!');
  } catch (error) {
    console.error('Ошибка при создании коллекции reviews:', error);
  }
}

// Функция для создания коллекции notifications
export async function createNotificationsCollection() {
  try {
    const notificationsRef = collection(db, 'notifications');

    const sampleNotifications = [
      {
        userId: 'user_1',
        type: 'booking_confirmed',
        message: 'Ваше бронирование на 15.02.2026 в 19:00 подтверждено',
        isRead: false,
        createdAt: serverTimestamp()
      },
      {
        userId: 'user_1',
        type: 'booking_reminder',
        message: 'Напоминание: ваше бронирование завтра в 19:00',
        isRead: false,
        createdAt: serverTimestamp()
      }
    ];

    for (const notification of sampleNotifications) {
      const docRef = await addDoc(notificationsRef, notification);
      console.log(`Уведомление создано с ID: ${docRef.id}`);
    }

    console.log('✅ Коллекция notifications успешно создана!');
  } catch (error) {
    console.error('Ошибка при создании коллекции notifications:', error);
  }
}

// Главная функция для создания всех коллекций
export async function initializeAllCollections() {
  console.log('🚀 Начинаем создание коллекций...\n');

  await createRestaurantsCollection();
  console.log('');

  await createTablesCollection();
  console.log('');

  await createBookingsCollection();
  console.log('');

  await createUsersCollection();
  console.log('');

  await createTimeSlotsCollection();
  console.log('');

  await createReviewsCollection();
  console.log('');

  await createNotificationsCollection();
  console.log('');

  console.log('🎉 Все коллекции успешно созданы!');
}
