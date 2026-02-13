<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h2>{{ isEdit ? 'Редактировать ресторан' : 'Добавить ресторан' }}</h2>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="edit-form">
        <div class="form-group">
          <label>Название *</label>
          <input
            type="text"
            v-model="form.name"
            required
            placeholder="Название ресторана"
          >
        </div>

        <div class="form-group">
          <label>Адрес *</label>
          <input
            type="text"
            v-model="form.address"
            required
            placeholder="ул. Ленина, 10"
          >
        </div>

        <div class="form-group">
          <label>Описание *</label>
          <textarea
            v-model="form.description"
            required
            placeholder="Описание ресторана..."
            rows="4"
          ></textarea>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Категория *</label>
            <select v-model="form.category" required>
              <option value="">Выберите категорию</option>
              <option value="italian">Итальянская</option>
              <option value="japanese">Японская</option>
              <option value="russian">Русская</option>
              <option value="asian">Азиатская</option>
              <option value="european">Европейская</option>
              <option value="american">Американская</option>
            </select>
          </div>

          <div class="form-group">
            <label>Ценовой диапазон *</label>
            <select v-model.number="form.priceRange" required>
              <option value="">Выберите</option>
              <option :value="1">$</option>
              <option :value="2">$$</option>
              <option :value="3">$$$</option>
              <option :value="4">$$$$</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>Теги (через запятую)</label>
          <input
            type="text"
            v-model="tagsInput"
            placeholder="Пицца, Паста, Вино"
          >
        </div>

        <div class="form-group">
          <label>URL изображения</label>
          <input
            type="url"
            v-model="imageInput"
            placeholder="https://example.com/image.jpg"
          >
        </div>

        <div v-if="error" class="error-message">
          {{ error }}
        </div>

        <div class="form-actions">
          <button type="button" @click="$emit('close')" class="btn-cancel">
            Отмена
          </button>
          <button type="submit" class="btn-submit" :disabled="loading">
            {{ loading ? 'Сохранение...' : 'Сохранить' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { restaurantsService } from '../firebase/services';

const props = defineProps({
  restaurant: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['close', 'success']);

const isEdit = computed(() => !!props.restaurant);

const form = ref({
  name: '',
  address: '',
  description: '',
  category: '',
  priceRange: null,
  tags: [],
  images: []
});

const tagsInput = ref('');
const imageInput = ref('');
const error = ref('');
const loading = ref(false);

onMounted(() => {
  if (props.restaurant) {
    form.value = {
      name: props.restaurant.name || '',
      address: props.restaurant.address || '',
      description: props.restaurant.description || '',
      category: props.restaurant.category || '',
      priceRange: props.restaurant.priceRange || null,
      tags: props.restaurant.tags || [],
      images: props.restaurant.images || []
    };
    tagsInput.value = (props.restaurant.tags || []).join(', ');
    imageInput.value = (props.restaurant.images || [])[0] || '';
  }
});

const handleSubmit = async () => {
  loading.value = true;
  error.value = '';

  try {
    // Подготовка данных
    const restaurantData = {
      ...form.value,
      tags: tagsInput.value.split(',').map(t => t.trim()).filter(t => t),
      images: imageInput.value ? [imageInput.value] : []
    };

    if (isEdit.value) {
      await restaurantsService.update(props.restaurant.id, restaurantData);
    } else {
      await restaurantsService.create(restaurantData);
    }

    emit('success');
    emit('close');
  } catch (err) {
    console.error(err);
    error.value = 'Произошла ошибка при сохранении: ' + err.message;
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
  overflow-y: auto;
  padding: 20px;
}

.modal-content {
  background: #1e1e1e;
  padding: 30px;
  border-radius: 12px;
  width: 100%;
  max-width: 600px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  border: 1px solid #333;
  margin: auto;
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

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  color: #ccc;
  font-weight: 500;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px;
  background: #2c2c2c;
  border: 1px solid #444;
  border-radius: 6px;
  color: #fff;
  font-size: 16px;
  box-sizing: border-box;
  font-family: inherit;
}

.form-group textarea {
  resize: vertical;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #ff9800;
}

.error-message {
  color: #ff5252;
  margin-bottom: 15px;
  font-size: 14px;
  text-align: center;
}

.form-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.btn-cancel,
.btn-submit {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background: transparent;
  border: 1px solid #666;
  color: #ccc;
}

.btn-cancel:hover {
  background: #333;
  border-color: #888;
}

.btn-submit {
  background: #ff9800;
  color: #000;
}

.btn-submit:hover:not(:disabled) {
  background: #ffa726;
}

.btn-submit:disabled {
  background: #555;
  cursor: not-allowed;
}
</style>
