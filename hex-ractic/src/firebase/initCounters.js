import { db } from './config.js';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export async function initCounters() {
  try {
    console.log('Инициализация счетчиков...');

    const restaurantsCounterRef = doc(db, 'counters', 'restaurants');
    const restaurantsCounterSnap = await getDoc(restaurantsCounterRef);

    if (!restaurantsCounterSnap.exists()) {
      await setDoc(restaurantsCounterRef, { count: 0 });
      console.log('Счетчик ресторанов создан');
    } else {
      console.log('Счетчик ресторанов уже существует');
    }

    const usersCounterRef = doc(db, 'counters', 'users');
    const usersCounterSnap = await getDoc(usersCounterRef);

    if (!usersCounterSnap.exists()) {
      await setDoc(usersCounterRef, { count: 0 });
      console.log('Счетчик пользователей создан');
    } else {
      console.log('Счетчик пользователей уже существует');
    }

    console.log('Инициализация счетчиков завершена');
    return true;
  } catch (error) {
    console.error('Ошибка инициализации счетчиков:', error);
    return false;
  }
}

if (typeof window !== 'undefined') {
  initCounters();
}
