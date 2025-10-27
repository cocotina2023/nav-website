<template>
  <div class="home-page">
    <header class="home-hero">
      <div class="home-hero__content container">
        <h1 class="home-hero__title">探索你的高效导航</h1>
        <p class="home-hero__subtitle">快速访问常用工具、开发资源与热门站点，一站式管理你的网络收藏。</p>
      </div>
    </header>

    <main class="home-main container">
      <section class="home-section">
        <div class="section-header">
          <h2>精选分类</h2>
          <button
            v-if="!menusLoading"
            type="button"
            class="refresh-btn"
            @click="refreshMenus"
            aria-label="刷新分类"
          >刷新</button>
        </div>

        <div v-if="menusError" class="state state--error" role="alert">
          <p>{{ menusError }}</p>
          <button type="button" @click="refreshMenus">重试</button>
        </div>

        <MenuBar
          v-else
          :menus="menus"
          :active-id="activeMenuId"
          :loading="menusLoading"
          @select="handleMenuSelect"
        />
      </section>

      <section class="home-section">
        <div class="section-header section-header--cards">
          <div>
            <h2>{{ activeMenuTitle }}</h2>
            <p class="section-subtitle">{{ sectionSubtitle }}</p>
          </div>
          <button
            v-if="!cardsLoading && activeMenuId"
            type="button"
            class="refresh-btn"
            @click="refreshCards"
            aria-label="刷新当前分类"
          >刷新</button>
        </div>

        <div v-if="cardsError" class="state state--error" role="alert">
          <p>{{ cardsError }}</p>
          <button type="button" @click="refreshCards">重试</button>
        </div>

        <CardGrid
          v-else
          :cards="cards"
          :loading="cardsLoading"
          :empty-message="emptyMessage"
        />
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../api.js';
import MenuBar from '../components/MenuBar.vue';
import CardGrid from '../components/CardGrid.vue';

const menus = ref([]);
const cards = ref([]);
const activeMenuId = ref(null);
const menusLoading = ref(false);
const cardsLoading = ref(false);
const menusError = ref('');
const cardsError = ref('');
let cardsRequestId = 0;

const activeMenuTitle = computed(() => {
  if (!menus.value.length) {
    return '全部收藏';
  }
  const menu = menus.value.find((item) => item.id === activeMenuId.value);
  return menu?.name || '全部收藏';
});

const sectionSubtitle = computed(() => {
  if (cardsLoading.value) {
    return '正在载入卡片...';
  }
  if (cards.value.length) {
    return `当前共有 ${cards.value.length} 个链接`;
  }
  return '暂无收藏，可前往后台添加内容';
});

const emptyMessage = computed(() => {
  if (!activeMenuId.value) {
    return '暂无收藏内容';
  }
  return `“${activeMenuTitle.value}” 分类暂时还没有内容`;
});

const fetchMenus = async () => {
  menusLoading.value = true;
  menusError.value = '';
  try {
    const { data } = await api.get('/menus');
    menus.value = data || [];
    if (menus.value.length > 0) {
      const defaultMenuId = menus.value[0].id;
      activeMenuId.value = defaultMenuId;
      await fetchCards(defaultMenuId, { force: true });
    } else {
      activeMenuId.value = null;
      cards.value = [];
    }
  } catch (error) {
    menusError.value = error.response?.data?.error || '分类加载失败，请稍后重试';
  } finally {
    menusLoading.value = false;
  }
};

const fetchCards = async (menuId, options = { force: false }) => {
  if (!menuId) {
    cards.value = [];
    return;
  }

  cardsRequestId += 1;
  const requestId = cardsRequestId;

  if (options.force || !cardsLoading.value) {
    cardsLoading.value = true;
  }
  cardsError.value = '';

  try {
    const { data } = await api.get('/cards', { params: { menu_id: menuId } });
    if (requestId === cardsRequestId) {
      cards.value = data || [];
    }
  } catch (error) {
    if (requestId === cardsRequestId) {
      cards.value = [];
      cardsError.value = error.response?.data?.error || '卡片加载失败，请稍后重试';
    }
  } finally {
    if (requestId === cardsRequestId) {
      cardsLoading.value = false;
    }
  }
};

const handleMenuSelect = (menuId) => {
  if (activeMenuId.value === menuId) {
    return;
  }
  activeMenuId.value = menuId;
  fetchCards(menuId, { force: true });
};

const refreshMenus = () => {
  fetchMenus();
};

const refreshCards = () => {
  if (activeMenuId.value) {
    fetchCards(activeMenuId.value, { force: true });
  }
};

onMounted(() => {
  fetchMenus();
});
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: linear-gradient(180deg, rgba(226, 232, 240, 0.2) 0%, rgba(255, 255, 255, 0.94) 100%);
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.25rem;
}

.home-hero {
  padding: 4rem 0 3rem;
  background: radial-gradient(120% 120% at 50% 0%, rgba(37, 99, 235, 0.25) 0%, rgba(255, 255, 255, 0.05) 100%);
}

.home-hero__content {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  text-align: left;
}

.home-hero__title {
  font-size: clamp(2.2rem, 3vw, 2.8rem);
  font-weight: 700;
  color: #0f172a;
}

.home-hero__subtitle {
  color: #475569;
  max-width: 620px;
  font-size: 1.05rem;
  line-height: 1.6;
}

.home-main {
  display: flex;
  flex-direction: column;
  gap: 2.5rem;
  padding: 0 0 4rem;
}

.home-section {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.section-header h2 {
  font-size: 1.35rem;
  font-weight: 700;
  color: #111827;
}

.section-header--cards h2 {
  font-size: 1.4rem;
}

.section-subtitle {
  margin-top: 0.35rem;
  color: #6b7280;
  font-size: 0.95rem;
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.45rem 0.8rem;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.5);
  background: rgba(255, 255, 255, 0.85);
  color: #2563eb;
  font-size: 0.9rem;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

.refresh-btn:hover {
  border-color: rgba(59, 130, 246, 0.6);
  box-shadow: 0 10px 20px rgba(37, 99, 235, 0.15);
  transform: translateY(-1px);
}

.state {
  padding: 1.1rem 1.25rem;
  border-radius: 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.state button {
  border: none;
  border-radius: 999px;
  padding: 0.45rem 0.9rem;
  background: #2563eb;
  color: #fff;
  cursor: pointer;
}

.state--error {
  border: 1px solid rgba(248, 113, 113, 0.4);
  background: rgba(254, 226, 226, 0.7);
  color: #b91c1c;
}

@media (max-width: 768px) {
  .section-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .refresh-btn {
    align-self: flex-end;
  }
}
</style>
