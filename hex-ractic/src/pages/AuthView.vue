<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-logo" @click="router.push('/')">
        <span>Каталог ресторанов</span>
      </div>

      <div class="auth-card">
        <h2>{{ isLogin ? 'Вход' : 'Регистрация' }}</h2>

        <form @submit.prevent="handleSubmit" class="auth-form">
          <div class="form-group">
            <label>Email</label>
            <input
              type="email"
              v-model="email"
              required
              placeholder="example@mail.com"
            >
          </div>

          <div class="form-group">
            <label>Пароль</label>
            <input
              type="password"
              v-model="password"
              required
              placeholder="Минимум 6 символов"
              minlength="6"
            >
          </div>

          <div v-if="error" class="error-message">{{ error }}</div>

          <button type="submit" class="submit-btn" :disabled="loading">
            {{ loading ? 'Загрузка...' : (isLogin ? 'Войти' : 'Зарегистрироваться') }}
          </button>
        </form>

        <div class="auth-footer">
          <p>
            {{ isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?' }}
            <a href="#" @click.prevent="toggleMode">
              {{ isLogin ? 'Зарегистрироваться' : 'Войти' }}
            </a>
          </p>
          <a href="#" @click.prevent="router.push('/')" class="back-link">Вернуться в каталог</a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { usersService } from '../firebase/services';

const router = useRouter();
const route = useRoute();

const isLogin = ref(route.name !== 'register');
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

const toggleMode = () => {
  isLogin.value = !isLogin.value;
  error.value = '';
  router.replace(isLogin.value ? '/login' : '/register');
};

const handleSubmit = async () => {
  loading.value = true;
  error.value = '';

  try {
    if (isLogin.value) {
      await signInWithEmailAndPassword(auth, email.value, password.value);
    } else {
      const userCredential = await createUserWithEmailAndPassword(auth, email.value, password.value);
      await usersService.createWithAuthId(userCredential.user.uid, {
        email: email.value,
        role: 'user',
        favoriteRestaurants: []
      });
    }
    const redirect = route.query.redirect || '/';
    router.push(redirect);
  } catch (err) {
    switch (err.code) {
      case 'auth/email-already-in-use':
        error.value = 'Этот email уже используется';
        break;
      case 'auth/invalid-email':
        error.value = 'Некорректный email';
        break;
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        error.value = 'Неверный email или пароль';
        break;
      case 'auth/weak-password':
        error.value = 'Пароль должен быть не менее 6 символов';
        break;
      default:
        error.value = 'Произошла ошибка: ' + err.message;
    }
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  background: #111;
  display: flex;
  align-items: center;
  justify-content: center;
}

.auth-container {
  width: 100%;
  max-width: 440px;
  padding: 20px;
}

.auth-logo {
  text-align: center;
  margin-bottom: 30px;
  cursor: pointer;
}

.auth-logo span {
  font-size: 1.5rem;
  font-weight: 700;
  color: #ff9800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.auth-card {
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 20px;
  padding: 40px;
}

.auth-card h2 {
  color: #ff9800;
  font-size: 1.8rem;
  margin-bottom: 30px;
  text-align: center;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #ccc;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 12px 16px;
  background: #222;
  border: 1px solid #444;
  border-radius: 12px;
  color: #fff;
  font-size: 15px;
  box-sizing: border-box;
  transition: border-color 0.2s;
}

.form-group input:focus {
  outline: none;
  border-color: #ff9800;
}

.error-message {
  color: #ff5252;
  margin-bottom: 15px;
  font-size: 14px;
  text-align: center;
  background: rgba(255, 82, 82, 0.1);
  padding: 10px;
  border-radius: 8px;
}

.submit-btn {
  width: 100%;
  padding: 14px;
  background: #ff9800;
  color: #000;
  border: none;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s;
  margin-top: 5px;
}

.submit-btn:hover:not(:disabled) {
  background: #ffa726;
}

.submit-btn:disabled {
  background: #555;
  cursor: not-allowed;
}

.auth-footer {
  margin-top: 25px;
  text-align: center;
  font-size: 14px;
  color: #888;
}

.auth-footer a {
  color: #ff9800;
  text-decoration: none;
}

.auth-footer a:hover {
  text-decoration: underline;
}

.back-link {
  display: block;
  margin-top: 12px;
}
</style>

