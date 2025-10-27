<template>
  <div class="admin-section">
    <header class="admin-section__header">
      <div>
        <h2>菜单管理</h2>
        <p>创建、编辑导航分类，并调整展示顺序</p>
      </div>
      <button
        type="button"
        class="secondary-btn"
        :disabled="isSavingOrder || !reorderDirty"
        @click="saveReorder"
      >
        <span v-if="isSavingOrder" class="btn-spinner" aria-hidden="true"></span>
        <span>{{ isSavingOrder ? '保存中...' : '保存排序' }}</span>
      </button>
    </header>

    <div v-if="message.text" :class="['alert', `alert--${message.type}`]" role="status">
      {{ message.text }}
    </div>

    <div class="admin-section__content">
      <section class="menu-table">
        <div class="table-wrapper" :class="{ 'is-loading': loading }">
          <table>
            <thead>
              <tr>
                <th style="width: 50px;">拖拽</th>
                <th style="width: 70px;">顺序</th>
                <th style="width: 60px;">ID</th>
                <th>名称</th>
                <th>图标</th>
                <th style="width: 110px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="6" class="table-loading">正在加载菜单...</td>
              </tr>
              <tr
                v-for="(menu, index) in menus"
                :key="menu.id"
                class="menu-row"
                :class="{
                  'is-dragging': dragState.from === index,
                  'is-drag-over': dragState.over === index && dragState.from !== null,
                }"
                draggable="true"
                @dragstart="onDragStart(index, $event)"
                @dragenter.prevent="onDragEnter(index)"
                @dragover.prevent
                @drop.prevent="onDrop(index)"
                @dragend="onDragEnd"
              >
                <td class="drag-cell" aria-label="拖拽排序">
                  <span class="drag-handle" aria-hidden="true">⋮⋮</span>
                </td>
                <td>{{ menu.order_index }}</td>
                <td>{{ menu.id }}</td>
                <td>{{ menu.name }}</td>
                <td>
                  <div class="icon-preview" v-if="menu.icon">
                    <img :src="menu.icon" alt="图标" />
                  </div>
                  <span v-else class="icon-placeholder">无</span>
                </td>
                <td class="actions">
                  <button type="button" class="text-btn" @click="startEdit(menu)">编辑</button>
                  <button type="button" class="text-btn text-btn--danger" @click="removeMenu(menu)">删除</button>
                </td>
              </tr>
              <tr v-if="!loading && !menus.length">
                <td colspan="6" class="table-empty">还没有任何菜单，先创建一个吧。</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="menu-form">
        <h3>{{ isEditing ? '编辑菜单' : '新建菜单' }}</h3>
        <form @submit.prevent="submitForm">
          <label>
            <span>菜单名称</span>
            <input v-model.trim="form.name" type="text" required placeholder="例如：常用工具" />
          </label>

          <label>
            <span>图标地址（可选）</span>
            <input v-model.trim="form.icon" type="text" placeholder="https://..." />
          </label>

          <label>
            <span>显示顺序</span>
            <input v-model.number="form.order_index" type="number" min="0" />
          </label>

          <div class="form-actions">
            <button type="submit" class="primary-btn" :disabled="submitting">
              <span v-if="submitting" class="btn-spinner" aria-hidden="true"></span>
              <span>{{ submitting ? '保存中...' : isEditing ? '更新菜单' : '添加菜单' }}</span>
            </button>
            <button v-if="isEditing" type="button" class="secondary-btn" @click="resetForm">取消编辑</button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue';
import api from '../../api.js';

const menus = ref([]);
const loading = ref(false);
const submitting = ref(false);
const isSavingOrder = ref(false);
const reorderDirty = ref(false);
const message = reactive({ type: 'info', text: '' });
const editingId = ref(null);
const form = reactive({ name: '', icon: '', order_index: 0 });

const dragState = reactive({ from: null, over: null });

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
  loading.value = true;
  reorderDirty.value = false;
  try {
    const { data } = await api.get('/menus');
    menus.value = (data || []).slice().sort((a, b) => a.order_index - b.order_index);
    if (!isEditing.value) {
      form.order_index = menus.value.length;
    }
  } catch (error) {
    showMessage('error', error.response?.data?.error || '加载菜单失败');
  } finally {
    loading.value = false;
  }
};

const resetForm = () => {
  editingId.value = null;
  form.name = '';
  form.icon = '';
  form.order_index = menus.value.length;
  submitting.value = false;
};

const startEdit = (menu) => {
  editingId.value = menu.id;
  form.name = menu.name;
  form.icon = menu.icon || '';
  form.order_index = menu.order_index;
};

const removeMenu = async (menu) => {
  if (!confirm(`确定要删除菜单「${menu.name}」吗？此操作不可撤销。`)) {
    return;
  }
  try {
    await api.delete(`/menus/${menu.id}`);
    showMessage('success', '菜单已删除');
    await loadMenus();
    resetForm();
  } catch (error) {
    showMessage('error', error.response?.data?.error || '删除失败');
  }
};

const submitForm = async () => {
  if (!form.name.trim()) {
    showMessage('error', '菜单名称不能为空');
    return;
  }

  const payload = {
    name: form.name.trim(),
    icon: form.icon.trim() || null,
    order_index: Number.isFinite(form.order_index)
      ? Math.max(0, Math.trunc(Number(form.order_index)))
      : 0,
  };

  submitting.value = true;
  try {
    if (isEditing.value) {
      await api.put(`/menus/${editingId.value}`, payload);
      showMessage('success', '菜单已更新');
    } else {
      await api.post('/menus', payload);
      showMessage('success', '菜单已创建');
    }
    await loadMenus();
    resetForm();
  } catch (error) {
    showMessage('error', error.response?.data?.error || '保存失败');
  } finally {
    submitting.value = false;
  }
};

const onDragStart = (index, event) => {
  dragState.from = index;
  dragState.over = index;
  event.dataTransfer.effectAllowed = 'move';
};

const onDragEnter = (index) => {
  if (dragState.from === null) {
    return;
  }
  dragState.over = index;
};

const onDrop = (index) => {
  if (dragState.from === null || dragState.from === index) {
    onDragEnd();
    return;
  }

  const updated = menus.value.slice();
  const [moved] = updated.splice(dragState.from, 1);
  updated.splice(index, 0, moved);

  menus.value = updated.map((item, orderIndex) => ({ ...item, order_index: orderIndex }));
  reorderDirty.value = true;
  onDragEnd();
};

const onDragEnd = () => {
  dragState.from = null;
  dragState.over = null;
};

const saveReorder = async () => {
  if (!reorderDirty.value || menus.value.length === 0) {
    return;
  }

  isSavingOrder.value = true;
  try {
    const order = menus.value.map((menu) => menu.id);
    await api.patch('/menus/reorder', { order });
    showMessage('success', '排序已更新');
    reorderDirty.value = false;
    await loadMenus();
  } catch (error) {
    showMessage('error', error.response?.data?.error || '排序保存失败');
  } finally {
    isSavingOrder.value = false;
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
  align-items: center;
  gap: 1rem;
}

.admin-section__header h2 {
  font-size: 1.6rem;
  margin-bottom: 0.4rem;
}

.secondary-btn,
.primary-btn {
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

.secondary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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
  align-items: flex-start;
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
  backdrop-filter: blur(2px);
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 0.9rem 1rem;
  text-align: left;
  border-bottom: 1px solid rgba(226, 232, 240, 0.7);
}

th {
  background: rgba(248, 250, 252, 0.8);
  font-size: 0.95rem;
  color: #475569;
}

.table-loading,
.table-empty {
  text-align: center;
  color: #6b7280;
  padding: 1.5rem;
}

.drag-cell {
  text-align: center;
  cursor: grab;
  color: #94a3b8;
  font-size: 1.2rem;
}

.drag-handle {
  display: inline-block;
}

.menu-row.is-dragging {
  opacity: 0.6;
}

.menu-row.is-drag-over {
  border: 2px dashed rgba(59, 130, 246, 0.6);
}

.icon-preview {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  overflow: hidden;
  background: rgba(226, 232, 240, 0.8);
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

.menu-form {
  background: #fff;
  border-radius: 16px;
  border: 1px solid rgba(226, 232, 240, 0.7);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.menu-form h3 {
  font-size: 1.2rem;
}

.menu-form form {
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

label input {
  padding: 0.65rem 0.75rem;
  border: 1px solid rgba(203, 213, 225, 0.9);
  border-radius: 10px;
  font-size: 0.95rem;
}

label input:focus {
  outline: none;
  border-color: rgba(59, 130, 246, 0.6);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.form-actions {
  display: flex;
  gap: 0.75rem;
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
