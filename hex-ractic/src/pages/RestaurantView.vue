<template>
  <div class="restaurant-page">
    <RestaurantDetails
      v-if="restaurantId"
      :restaurantId="restaurantId"
      :user="user"
      @close="router.push('/')"
      @navigate="(id) => router.push(`/restaurant/${id}`)"
      @show-auth="router.push('/login')"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase/config';
import RestaurantDetails from '../components/RestaurantDetails.vue';

const route = useRoute();
const router = useRouter();

const restaurantId = computed(() => route.params.id);
const user = ref(null);

onMounted(() => {
  onAuthStateChanged(auth, (currentUser) => {
    user.value = currentUser;
  });
});
</script>

<style scoped>
.restaurant-page {
  min-height: 100vh;
  background: #111;
}
</style>

