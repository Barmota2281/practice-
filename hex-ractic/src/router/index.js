import { createRouter, createWebHistory } from 'vue-router';
import { auth } from '../firebase/config';

const routes = [
  {
    path: '/',
    name: 'catalog',
    component: () => import('../pages/CatalogView.vue')
  },
  {
    path: '/restaurant/:id',
    name: 'restaurant',
    component: () => import('../pages/RestaurantView.vue')
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('../pages/AuthView.vue'),
    meta: { guestOnly: true }
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../pages/AuthView.vue'),
    meta: { guestOnly: true }
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('../pages/ProfileView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/bookings',
    name: 'bookings',
    component: () => import('../pages/BookingsView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('../pages/AdminView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

router.beforeEach((to, from, next) => {
  const user = auth.currentUser;

  if (to.meta.guestOnly && user) {
    return next('/');
  }

  if (to.meta.requiresAuth && !user) {
    return next('/login');
  }

  next();
});

export default router;

