<template>
  <div class="profile-page">
    <button @click="router.push('/')" class="btn-back">&larr; Назад к каталогу</button>

    <div v-if="loading" class="page-loading">
      <div class="spinner"></div>
    </div>

    <UserProfile
      v-else-if="user && userProfile"
      :user="user"
      :userProfile="userProfile"
      @close="router.push('/')"
      @view-restaurant="(id) => router.push(`/restaurant/${id}`)"
      @profile-updated="loadUserProfile"
    />

    <div v-else-if="user && !userProfile" class="page-loading">
      <p>Загрузка профиля...</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase/config';
import { usersService } from '../firebase/services';
import UserProfile from '../components/UserProfile.vue';

const router = useRouter();
const user = ref(null);
const userProfile = ref(null);
const loading = ref(true);

const loadUserProfile = async (authId) => {
  try {
    const customId = await usersService.getCustomIdByAuthId(authId || user.value?.uid);
    if (customId) {
      userProfile.value = await usersService.getById(customId);
    } else {
      userProfile.value = null;
    }
  } catch (error) {
    console.error('Error loading user profile:', error);
    userProfile.value = null;
  }
};

onMounted(() => {
  onAuthStateChanged(auth, async (currentUser) => {
    if (!currentUser) {
      router.push('/login');
      return;
    }
    user.value = currentUser;
    await loadUserProfile(currentUser.uid);
    loading.value = false;
  });
});
</script>

<style scoped>
.profile-page {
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
  color: #aaa;
  flex-direction: column;
  gap: 16px;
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
</style>

