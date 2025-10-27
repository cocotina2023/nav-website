<template>
  <div class="admin-section">
    <header class="admin-section__header">
      <div>
        <h2>卡片管理</h2>
        <p>根据分类管理站点卡片，可快速增删改与移动分类</p>
      </div>
      <div class="filter-group">
        <label>
          <span>当前分类</span>
          <select v-model.number="selectedMenuId" @change="loadCards">
            <option v-for="menu in menus" :key="menu.id" :value="menu.id">{{ menu.name }}</option>
          </select>
        </label>
      </div>
    </header>

    <div v-if="message.text" :class="['alert', `alert--${message.type}`]" role="status">
      {{ message.text }}
    </div>

    <div class="admin-section__content">
      <section class="card-table">
        <div class="table-wrapper" :class="{ 'is-loading': cardsLoading }">
          <table>
            <thead>
              <tr>
                <th style="width: 60px;">ID</th>
                <th>标题</th>
                <th>链接</th>
                <th style="width: 120px;">图标</th>
                <th style="width: 90px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="cardsLoading">
                <td colspan="5" class="table-loading">正在加载卡片...</td>
              </tr>
              <tr v-for="card in cards" :key="card.id">
                <td>{{ card.id }}</td>
                <td>{{ card.title }}</td>
                <td class="url-cell">
                  <a :href="card.url" target="_blank" rel="noopener noreferrer">{{ card.url }}</a>
                </td>
                <td>
                  <div class="icon-preview" v-if="card.icon">
                    <img :src="card.icon" alt="图标" />
                  </div>
                  <span v-else class="icon-placeholder">无</span>
                </td>
                <td class="actions">
                  <button type="button" class="text-btn" @click="startEdit(card)">编辑</button>
                  <button type="button" class="text-btn text-btn--danger" @click="removeCard(card)">删除</button>
                </td>
              </tr>
              <tr v-if="!cardsLoading && !cards.length">
                <td colspan="5" class="table-empty">该分类暂时没有卡片，使用右侧表单添加一个吧。</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card-form">
        <h3>{{ isEditing ? '编辑卡片' : '新建卡片' }}</h3>
        <p v-if="!menus.length" class="form-hint">请先在“菜单管理”中创建分类后再添加卡片。</p>
        <form @submit.prevent="submitForm">
          <label>
            <span>标题</span>
            <input v-model.trim="form.title" type="text" required placeholder="例如：Stack Overflow" />
          </label>

          <label>
            <span>链接 URL</span>
            <input v-model.trim="form.url" type="url" required placeholder="https://example.com" />
          </label>

          <label>
            <span>图标地址（可选）</span>
            <input v-model.trim="form.icon" type="url" placeholder="https://..." />
          </label>

          <label>
            <span>所属分类</span>
            <select v-model.number="form.menu_id" required :disabled="!menus.length">
              <option v-for="menu in menus" :key="menu.id" :value="menu.id">{{ menu.name }}</option>
            </select>
          </label>

          <div class="form-actions">
            <button type="submit" class="primary-btn" :disabled="submitting || !menus.length">
              <span v-if="submitting" class="btn-spinner" aria-hidden="true"></span>
              <span>{{ submitting ? '保存中...' : isEditing ? '更新卡片' : '添加卡片' }}</span>
            </button>
            <button v-if="isEditing" type="button" class="secondary-btn" @click="resetForm">取消编辑</button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import api from '../../api.js';

const menus = ref([]);
const cards = ref([]);
const selectedMenuId = ref(null);
const cardsLoading = ref(false);
const submitting = ref(false);
const message = reactive({ type: 'info', text: '' });
const editingId = ref(null);
const form = reactive({ title: '', url: '', icon: '', menu_id: null });

const isEditing = computed(() => editingId.value !== null);

const showMessage = (type, text) => {
  message.type = type;
  message.text = text;
  if (text) {
    setTimeout(() => {
      message.text = '';
    }, 3200);
  }
};

const loadMenus = async () => {
  try {
    const { data } = await api.get('/menus');
    menus.value = (data || []).slice().sort((a, b) => a.order_index - b.order_index);
    if (!menus.value.length) {
      selectedMenuId.value = null;
      cards.value = [];
    } else if (!menus.value.some((menu) => menu.id === selectedMenuId.value)) {
      selectedMenuId.value = menus.value[0].id;
    }
    if (selectedMenuId.value) {
      form.menu_id = selectedMenuId.value;
      await loadCards();
    }
  } catch (error) {
    showMessage('error', error.response?.data?.error || '加载菜单失败');
  }
};

const loadCards = async () => {
  if (!selectedMenuId.value) {
    cards.value = [];
    return;
  }
  cardsLoading.value = true;
  try {
    const { data } = await api.get('/cards', { params: { menu_id: selectedMenuId.value } });
    cards.value = data || [];
    if (!isEditing.value) {
      form.menu_id = selectedMenuId.value;
    }
  } catch (error) {
    showMessage('error', error.response?.data?.error || '加载卡片失败');
    cards.value = [];
  } finally {
    cardsLoading.value = false;
  }
};

const resetForm = () => {
  editingId.value = null;
  form.title = '';
  form.url = '';
  form.icon = '';
  form.menu_id = selectedMenuId.value || menus.value[0]?.id || null;
};

const startEdit = (card) => {
  editingId.value = card.id;
  form.title = card.title;
  form.url = card.url;
  form.icon = card.icon || '';
  form.menu_id = card.menu_id;
};

const submitForm = async () => {
  if (!form.title.trim() || !form.url.trim()) {
    showMessage('error', '标题和链接不能为空');
    return;
  }
  if (!form.menu_id) {
    showMessage('error', '请选择分类');
    return;
  }

  const payload = {
    title: form.title.trim(),
    url: form.url.trim(),
    icon: form.icon.trim() || null,
    menu_id: form.menu_id,
  };

  submitting.value = true;
  try {
    if (isEditing.value) {
      await api.put(`/cards/${editingId.value}`, payload);
      showMessage('success', '卡片已更新');
    } else {
      await api.post('/cards', payload);
      showMessage('success', '卡片已创建');
    }
    selectedMenuId.value = payload.menu_id;
    await loadCards();
    resetForm();
  } catch (error) {
    showMessage('error', error.response?.data?.error || '保存失败');
  } finally {
    submitting.value = false;
  }
};

const removeCard = async (card) => {
  if (!confirm(`确定删除卡片「${card.title}」吗？`)) {
    return;
  }
  try {
    await api.delete(`/cards/${card.id}`);
    showMessage('success', '卡片已删除');
    await loadCards();
    if (isEditing.value && editingId.value === card.id) {
      resetForm();
    }
  } catch (error) {
    showMessage('error', error.response?.data?.error || '删除失败');
  }
};

loadMenus();
</script>

<style scoped>
.admin-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.admin-section__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  flex-wrap: wrap;
}

.filter-group label {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-weight: 600;
}

.filter-group select,
label select,
label input {
  padding: 0.65rem 0.75rem;
  border-radius: 10px;
  border: 1px solid rgba(203, 213, 225, 0.9);
  min-width: 220px;
}

.alert {
  padding: 0.75rem 1rem;
  border-radius: 10px;
  font-size: 0.95rem;
}

.alert--success {
  background: rgba(16, 185, 129, 0.15);
  color: #047857;
}

.alert--error {
  background: rgba(248, 113, 113, 0.18);
  color: #b91c1c;
}

.admin-section__content {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 2rem;
  align-items: start;
}

.table-wrapper {
  border-radius: 16px;
  background: #fff;
  border: 1px solid rgba(226, 232, 240, 0.7);
  overflow: hidden;
  position: relative;
}

.table-wrapper.is-loading::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.6);
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid rgba(226, 232, 240, 0.7);
  text-align: left;
}

th {
  background: rgba(248, 250, 252, 0.8);
  color: #475569;
  font-weight: 600;
}

.table-loading,
.table-empty {
  text-align: center;
  color: #6b7280;
  padding: 1.5rem;
}

.url-cell a {
  color: #2563eb;
  text-decoration: none;
  word-break: break-all;
}

.icon-preview {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  overflow: hidden;
  background: rgba(226, 232, 240, 0.75);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.icon-placeholder {
  color: #94a3b8;
}

.actions {
  display: flex;
  gap: 0.75rem;
}

.text-btn {
  background: none;
  border: none;
  color: #2563eb;
  cursor: pointer;
  font-weight: 600;
  padding: 0;
}

.text-btn--danger {
  color: #ef4444;
}

.card-form {
  background: #fff;
  border-radius: 16px;
  border: 1px solid rgba(226, 232, 240, 0.7);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.card-form h3 {
  font-size: 1.2rem;
}

.form-hint {
  font-size: 0.9rem;
  color: #dc2626;
  background: rgba(248, 113, 113, 0.15);
  border-radius: 10px;
  padding: 0.6rem 0.75rem;
}

.card-form form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  font-weight: 600;
}

label input,
label select {
  font-size: 0.95rem;
}

label input:focus,
label select:focus {
  outline: none;
  border-color: rgba(59, 130, 246, 0.6);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.form-actions {
  display: flex;
  gap: 0.75rem;
}

.primary-btn,
.secondary-btn {
  border: none;
  border-radius: 10px;
  padding: 0.65rem 1.1rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.primary-btn {
  background: linear-gradient(120deg, #2563eb 0%, #7c3aed 100%);
  color: #fff;
}

.secondary-btn {
  background: rgba(226, 232, 240, 0.7);
  color: #1f2937;
}

.primary-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-spinner {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.5);
  border-top-color: #fff;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 1024px) {
  .admin-section__content {
    grid-template-columns: 1fr;
  }
}
</style>
