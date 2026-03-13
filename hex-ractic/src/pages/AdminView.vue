<template>
  <div class="admin-page-wrapper">
    <button @click="router.push('/')" class="btn-back">&larr; Назад к каталогу</button>

    <div v-if="loading" class="page-loading">
      <div class="spinner"></div>
    </div>

    <div v-else-if="!isAdmin" class="access-denied">
      <h2>Доступ запрещён</h2>
      <p>У вас нет прав для просмотра этой страницы</p>
      <button @click="router.push('/')" class="btn-primary">На главную</button>
    </div>

    <AdminPanel
      v-else
      :user="user"
      @close="router.push('/')"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase/config';
import { usersService } from '../firebase/services';
import AdminPanel from '../components/AdminPanel.vue';

const router = useRouter();
const user = ref(null);
const userProfile = ref(null);
const loading = ref(true);

const isAdmin = computed(() => userProfile.value?.role === 'admin');

onMounted(() => {
  onAuthStateChanged(auth, async (currentUser) => {
    if (!currentUser) {
      router.push('/login');
      return;
    }
    user.value = currentUser;
    try {
      const customId = await usersService.getCustomIdByAuthId(currentUser.uid);
      if (customId) {
        userProfile.value = await usersService.getById(customId);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
    loading.value = false;
  });
});
</script>

<style scoped>
.admin-page-wrapper {
  min-height: 100vh;
  background: #111;
}

.btn-back {
  position: fixed;
  top: 20px;
  left: 20px;
  background: rgba(0, 0, 0, 0.85);
  color: #ff9800;
  border: 1px solid #ff9800;
  padding: 10px 20px;
  border-radius: 24px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  z-index: 100;
  transition: all 0.25s;
}

.btn-back:hover {
  background: #ff9800;
  color: #000;
}

.page-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #333;
  border-top: 4px solid #ff9800;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.access-denied {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  gap: 16px;
  color: #eee;
  text-align: center;
}

.access-denied h2 {
  color: #ff9800;
  font-size: 2rem;
}

.access-denied p {
  color: #888;
}

.btn-primary {
  background: #ff9800;
  color: #000;
  border: none;
  padding: 12px 28px;
  border-radius: 24px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-primary:hover {
  background: #ffa726;
}
</style>

