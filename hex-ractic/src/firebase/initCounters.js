// Инициализация счетчиков для генерации уникальных ID
import { db } from './config.js';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export async function initCounters() {
  try {
    console.log('🔧 Инициализация счетчиков...');

    // Проверяем и создаем счетчик для ресторанов
    const restaurantsCounterRef = doc(db, 'counters', 'restaurants');
    const restaurantsCounterSnap = await getDoc(restaurantsCounterRef);

    if (!restaurantsCounterSnap.exists()) {
      await setDoc(restaurantsCounterRef, { count: 0 });
      console.log('✅ Счетчик ресторанов создан');
    } else {
      console.log('✓ Счетчик ресторанов уже существует');
    }

    // Проверяем и создаем счетчик для пользователей
    const usersCounterRef = doc(db, 'counters', 'users');
    const usersCounterSnap = await getDoc(usersCounterRef);

    if (!usersCounterSnap.exists()) {
      await setDoc(usersCounterRef, { count: 0 });
      console.log('✅ Счетчик пользователей создан');
    } else {
      console.log('✓ Счетчик пользователей уже существует');
    }

    console.log('🎉 Инициализация счетчиков завершена');
    return true;
  } catch (error) {
    console.error('❌ Ошибка инициализации счетчиков:', error);
    return false;
  }
}

// Запуск при импорте модуля
if (typeof window !== 'undefined') {
  initCounters();
}
