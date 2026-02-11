# 🍽️ Система бронирования столиков в ресторанах

Полнофункциональное веб-приложение для бронирования столиков в ресторанах, построенное на Vue 3 + Firebase.

## ✨ Особенности

### 🎯 Реализованная функциональность

- ✅ **Каталог ресторанов** с красивыми карточками
- ✅ **Поиск в реальном времени** по названию, описанию, адресу
- ✅ **Фильтрация** по категориям, рейтингу, цене, тегам
- ✅ **Сортировка** по дате, рейтингу, названию
- ✅ **Пагинация** "Показать еще" (12 элементов на страницу)
- ✅ **Real-time обновления** через Firebase
- ✅ **Адаптивный дизайн** для всех устройств

### 🔥 Технологии

- **Frontend:** Vue 3 (Composition API), Vite
- **Backend:** Firebase Firestore
- **Стилизация:** Custom CSS (без фреймворков)
- **Real-time:** Firebase onSnapshot
- **State Management:** Vue Composition API

## 🚀 Быстрый старт

### 1. Установка зависимостей

```bash
npm install
```

### 2. Настройка Firebase

Правила безопасности уже настроены в проекте `hexlet-practic-2`.

Если нужно создать тестовые данные:
1. Откройте `init-firebase.html` в браузере
2. Нажмите "Создать коллекции"

### 3. Запуск приложения

```bash
npm run dev
```

Приложение откроется на `http://localhost:5173`

## 📁 Структура проекта

```
hex-ractic/
├── src/
│   ├── components/
│   │   ├── CatalogPage.vue      # Главная страница
│   │   ├── RestaurantCard.vue   # Карточка ресторана
│   │   ├── SearchBar.vue        # Поиск
│   │   └── FiltersPanel.vue     # Фильтры
│   ├── firebase/
│   │   ├── config.js            # Конфигурация Firebase
│   │   ├── services.js          # API сервисы
│   │   └── initCollections.js   # Инициализация БД
│   ├── App.vue                  # Корневой компонент
│   └── main.js                  # Точка входа
├── public/
├── init-firebase.html           # Утилита для создания данных
├── fix-permissions.html         # Помощь с настройкой прав
├── CATALOG_FEATURES.md          # Подробная документация
├── FIREBASE_SETUP.md            # Инструкции по Firebase
└── package.json
```

## 🎨 Компоненты

### CatalogPage.vue
Главная страница с каталогом ресторанов.

**Функционал:**
- Загрузка ресторанов с пагинацией
- Поиск с debounce
- Применение фильтров
- Real-time обновления
- Обработка состояний (loading, empty)

### RestaurantCard.vue
Карточка ресторана.

**Отображает:**
- Фото ресторана
- Рейтинг (⭐)
- Название и адрес
- Описание
- Теги
- Ценовой диапазон (₽₽₽)
- Кнопки действий

### SearchBar.vue
Строка поиска с автодополнением.

**Особенности:**
- Debounce 300мс
- Кнопка очистки
- Показ количества результатов

### FiltersPanel.vue
Панель фильтров.

**Фильтры:**
- Категория (select)
- Минимальный рейтинг (3+, 4+, 4.5+)
- Ценовой диапазон (₽-₽₽₽₽)
- Теги (чекбоксы)
- Сортировка

## 🔥 Firebase Services API

### restaurantsService

```javascript
import { restaurantsService } from './firebase/services.js';

// Получить рестораны с пагинацией
const result = await restaurantsService.getAll({
  limit: 12,
  lastDoc: null,
  sortBy: 'createdAt',
  sortOrder: 'desc'
});

// Поиск
const results = await restaurantsService.search('пицца');

// Фильтрация
const filtered = await restaurantsService.filter({
  category: 'italian',
  minRating: 4,
  priceRange: 2
});

// Real-time подписка
const unsubscribe = restaurantsService.subscribeToChanges((restaurants) => {
  console.log('Обновленные рестораны:', restaurants);
});
```

## 📊 База данных

### Коллекции Firebase:

1. **restaurants** - Рестораны
2. **tables** - Столики
3. **bookings** - Бронирования
4. **users** - Пользователи
5. **timeSlots** - Временные слоты
6. **reviews** - Отзывы
7. **notifications** - Уведомления

Подробнее в [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)

## 🛠️ Команды

```bash
# Установка зависимостей
npm install

# Запуск dev-сервера
npm run dev

# Сборка для продакшена
npm run build

# Предпросмотр production сборки
npm run preview
```

## 📝 Git коммиты

Коммиты следуют [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - новая функциональность
- `fix:` - исправление бага
- `docs:` - изменения в документации
- `style:` - форматирование кода
- `refactor:` - рефакторинг
- `test:` - добавление тестов
- `chore:` - обновление зависимостей и т.д.

## 📚 Документация

- [CATALOG_FEATURES.md](./CATALOG_FEATURES.md) - Подробное описание функций каталога
- [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) - Настройка Firebase
- [FIX_PERMISSIONS.md](./FIX_PERMISSIONS.md) - Решение проблем с правами

## 🎯 TODO

- [ ] Добавить Vue Router
- [ ] Страница деталей ресторана
- [ ] Модальное окно бронирования
- [ ] Авторизация пользователей
- [ ] Избранное
- [ ] Личный кабинет
- [ ] Карта с локациями
- [ ] Админ-панель

## 🤝 Вклад

Проект создан как практическое задание для Hexlet.

## 📄 Лицензия

MIT

---

**Создано:** 2026-02-11  
**Статус:** В разработке ✅  
**Версия:** 0.1.0
