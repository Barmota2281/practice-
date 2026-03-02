<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h2>{{ isLogin ? 'Вход' : 'Регистрация' }}</h2>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </div>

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
            placeholder="********"
            minlength="6"
          >
        </div>

        <div v-if="error" class="error-message">
          {{ error }}
        </div>

        <button type="submit" class="submit-btn" :disabled="loading">
          {{ loading ? 'Загрузка...' : (isLogin ? 'Войти' : 'Зарегистрироваться') }}
        </button>
      </form>

      <div class="modal-footer">
        <p>
          {{ isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?' }}
          <a href="#" @click.prevent="toggleMode">
            {{ isLogin ? 'Зарегистрироваться' : 'Войти' }}
          </a>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { usersService } from '../firebase/services';

const emit = defineEmits(['close', 'success']);

const isLogin = ref(true);
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

const toggleMode = () => {
  isLogin.value = !isLogin.value;
  error.value = '';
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

      console.log('✅ Пользователь создан с уникальным ID');
    }
    emit('success');
    emit('close');
  } catch (err) {
    console.error(err);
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
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: #1e1e1e;
  padding: 30px;
  border-radius: 12px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  border: 1px solid #333;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.modal-header h2 {
  margin: 0;
  color: #ff9800;
}

.close-btn {
  background: none;
  border: none;
  color: #888;
  font-size: 24px;
  cursor: pointer;
  padding: 0;
}

.close-btn:hover {
  color: #fff;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  color: #ccc;
}

.form-group input {
  width: 100%;
  padding: 10px 14px;
  background: #2c2c2c;
  border: 1px solid #444;
  border-radius: 12px;
  color: #fff;
  font-size: 16px;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #ff9800;
}

.submit-btn {
  width: 100%;
  padding: 12px;
  background: #ff9800;
  color: #000;
  border: none;
  border-radius: 24px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: background 0.2s;
  margin-top: 10px;
}

.submit-btn:hover:not(:disabled) {
  background: #ffa726;
}

.submit-btn:disabled {
  background: #555;
  cursor: not-allowed;
}

.error-message {
  color: #ff5252;
  margin-bottom: 15px;
  font-size: 14px;
  text-align: center;
}

.modal-footer {
  margin-top: 20px;
  text-align: center;
  font-size: 14px;
}

.modal-footer a {
  color: #ff9800;
  text-decoration: none;
}

.modal-footer a:hover {
  text-decoration: underline;
}
</style>
