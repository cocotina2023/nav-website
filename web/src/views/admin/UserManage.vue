<template>
  <div class="admin-section">
    <header class="admin-section__header">
      <div>
        <h2>用户管理</h2>
        <p>新增后台账户，调整权限角色并管理密码</p>
      </div>
      <button type="button" class="secondary-btn" :disabled="loading" @click="loadUsers">
        刷新列表
      </button>
    </header>

    <div v-if="message.text" :class="['alert', `alert--${message.type}`]" role="status">
      {{ message.text }}
    </div>

    <div class="admin-section__content">
      <section class="user-table">
        <div class="table-wrapper" :class="{ 'is-loading': loading }">
          <table>
            <thead>
              <tr>
                <th style="width: 60px;">ID</th>
                <th>用户名</th>
                <th style="width: 140px;">角色</th>
                <th style="width: 200px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="4" class="table-loading">正在加载用户...</td>
              </tr>
              <tr v-for="user in users" :key="user.id">
                <td>{{ user.id }}</td>
                <td>{{ user.username }}</td>
                <td>
                  <select v-model="roleDrafts[user.id]" :disabled="roleUpdating[user.id]">
                    <option value="admin">管理员</option>
                    <option value="user">普通用户</option>
                  </select>
                </td>
                <td class="actions">
                  <button
                    type="button"
                    class="text-btn"
                    :disabled="roleUpdating[user.id] || roleDrafts[user.id] === user.role"
                    @click="updateRole(user)"
                  >
                    <span v-if="roleUpdating[user.id]" class="btn-spinner" aria-hidden="true"></span>
                    <span>{{ roleUpdating[user.id] ? '保存中...' : '保存角色' }}</span>
                  </button>
                  <button type="button" class="text-btn" @click="resetPassword(user)">重置密码</button>
                  <button type="button" class="text-btn text-btn--danger" @click="removeUser(user)">删除</button>
                </td>
              </tr>
              <tr v-if="!loading && !users.length">
                <td colspan="4" class="table-empty">暂无用户，请使用右侧表单添加一个新用户。</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="user-form">
        <h3>添加新用户</h3>
        <form @submit.prevent="createUser">
          <label>
            <span>用户名</span>
            <input v-model.trim="form.username" type="text" required minlength="3" placeholder="例如：editor" />
          </label>

          <label>
            <span>初始密码</span>
            <input v-model="form.password" type="password" required minlength="6" placeholder="至少 6 个字符" />
          </label>

          <label>
            <span>角色</span>
            <select v-model="form.role">
              <option value="user">普通用户</option>
              <option value="admin">管理员</option>
            </select>
          </label>

          <button type="submit" class="primary-btn" :disabled="creating">
            <span v-if="creating" class="btn-spinner" aria-hidden="true"></span>
            <span>{{ creating ? '创建中...' : '创建用户' }}</span>
          </button>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import api from '../../api.js';

const users = ref([]);
const loading = ref(false);
const creating = ref(false);
const message = reactive({ type: 'info', text: '' });
const roleDrafts = reactive({});
const roleUpdating = reactive({});

const form = reactive({ username: '', password: '', role: 'user' });

const showMessage = (type, text) => {
  message.type = type;
  message.text = text;
  if (text) {
    setTimeout(() => {
      message.text = '';
    }, 3200);
  }
};

const loadUsers = async () => {
  loading.value = true;
  try {
    const { data } = await api.get('/users');
    users.value = data || [];
    Object.keys(roleDrafts).forEach((key) => delete roleDrafts[key]);
    Object.keys(roleUpdating).forEach((key) => delete roleUpdating[key]);
    users.value.forEach((user) => {
      roleDrafts[user.id] = user.role;
      roleUpdating[user.id] = false;
    });
  } catch (error) {
    showMessage('error', error.response?.data?.error || '加载用户失败');
  } finally {
    loading.value = false;
  }
};

const createUser = async () => {
  if (!form.username.trim() || !form.password) {
    showMessage('error', '用户名和密码不能为空');
    return;
  }

  creating.value = true;
  try {
    await api.post('/users', {
      username: form.username.trim(),
      password: form.password,
      role: form.role,
    });
    showMessage('success', '用户创建成功');
    form.username = '';
    form.password = '';
    form.role = 'user';
    await loadUsers();
  } catch (error) {
    showMessage('error', error.response?.data?.error || '创建失败');
  } finally {
    creating.value = false;
  }
};

const updateRole = async (user) => {
  if (roleDrafts[user.id] === user.role) {
    return;
  }
  roleUpdating[user.id] = true;
  try {
    await api.put(`/users/${user.id}/role`, { role: roleDrafts[user.id] });
    showMessage('success', '角色更新成功');
    await loadUsers();
  } catch (error) {
    showMessage('error', error.response?.data?.error || '角色更新失败');
    roleDrafts[user.id] = user.role;
  } finally {
    roleUpdating[user.id] = false;
  }
};

const resetPassword = async (user) => {
  const pwd = prompt(`请输入用户「${user.username}」的新密码（至少 6 位）：`);
  if (!pwd) {
    return;
  }
  if (pwd.length < 6) {
    showMessage('error', '密码长度至少为 6 个字符');
    return;
  }
  try {
    await api.put(`/users/${user.id}/password`, { password: pwd });
    showMessage('success', '密码已重置');
  } catch (error) {
    showMessage('error', error.response?.data?.error || '密码重置失败');
  }
};

const removeUser = async (user) => {
  if (!confirm(`确定要删除用户「${user.username}」吗？`)) {
    return;
  }
  try {
    await api.delete(`/users/${user.id}`);
    showMessage('success', '用户已删除');
    await loadUsers();
  } catch (error) {
    showMessage('error', error.response?.data?.error || '删除失败');
  }
};

loadUsers();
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

.actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.text-btn {
  background: none;
  border: none;
  color: #2563eb;
  cursor: pointer;
  font-weight: 600;
  padding: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.text-btn--danger {
  color: #ef4444;
}

.btn-spinner {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 3px solid rgba(99, 102, 241, 0.3);
  border-top-color: #6366f1;
  animation: spin 0.8s linear infinite;
}

.user-form {
  background: #fff;
  border-radius: 16px;
  border: 1px solid rgba(226, 232, 240, 0.7);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.user-form form {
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
  padding: 0.65rem 0.75rem;
  border-radius: 10px;
  border: 1px solid rgba(203, 213, 225, 0.9);
  font-size: 0.95rem;
}

label input:focus,
label select:focus {
  outline: none;
  border-color: rgba(59, 130, 246, 0.6);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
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

.primary-btn:disabled,
.secondary-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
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
