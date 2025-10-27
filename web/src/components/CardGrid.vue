<template>
  <section class="card-grid" :aria-busy="loading">
    <div v-if="loading" class="card-grid__loading" role="status" aria-live="polite">
      <div v-for="index in 8" :key="index" class="card-grid__skeleton"></div>
    </div>

    <div v-else-if="!cards.length" class="card-grid__empty" role="status" aria-live="polite">
      <p class="card-grid__empty-title">{{ emptyMessage }}</p>
      <p class="card-grid__empty-subtitle">稍后再来看看，或在后台添加新的收藏链接。</p>
    </div>

    <ul v-else class="card-grid__list">
      <li v-for="card in cards" :key="card.id" class="card-grid__item">
        <a
          :href="card.url"
          target="_blank"
          rel="noopener noreferrer"
          class="card"
        >
          <span class="card__icon" aria-hidden="true">
            <img v-if="card.icon" :src="card.icon" :alt="`${card.title} 图标`" loading="lazy" />
            <span v-else class="card__placeholder">{{ card.title?.charAt(0)?.toUpperCase() || '🔗' }}</span>
          </span>
          <span class="card__content">
            <span class="card__title">{{ card.title }}</span>
            <span class="card__url">{{ card.url }}</span>
          </span>
        </a>
      </li>
    </ul>
  </section>
</template>

<script setup>
defineProps({
  cards: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  emptyMessage: {
    type: String,
    default: '该分类暂无收藏',
  },
});
</script>

<style scoped>
.card-grid {
  width: 100%;
  min-height: 280px;
}

.card-grid__loading,
.card-grid__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 1.25rem;
}

.card-grid__loading {
  padding: 1.5rem 0.5rem;
}

.card-grid__skeleton {
  height: 120px;
  border-radius: 16px;
  background: linear-gradient(90deg, rgba(226, 232, 240, 0.4) 0%, rgba(226, 232, 240, 0.75) 50%, rgba(226, 232, 240, 0.4) 100%);
  animation: shimmer 1.5s infinite;
}

.card-grid__empty {
  padding: 3rem 1rem;
  border-radius: 20px;
  border: 1px dashed rgba(148, 163, 184, 0.5);
  background: rgba(248, 250, 252, 0.9);
  text-align: center;
  color: #4b5563;
}

.card-grid__empty-title {
  font-size: 1.15rem;
  font-weight: 600;
  margin-bottom: 0.75rem;
}

.card-grid__empty-subtitle {
  font-size: 0.95rem;
  color: #6b7280;
}

.card-grid__item {
  list-style: none;
}

.card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem 1rem;
  border-radius: 18px;
  border: 1px solid rgba(226, 232, 240, 0.6);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 18px 38px rgba(15, 23, 42, 0.08);
  color: inherit;
  text-decoration: none;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.card:hover,
.card:focus-visible {
  transform: translateY(-4px);
  border-color: rgba(59, 130, 246, 0.45);
  box-shadow: 0 26px 55px rgba(37, 99, 235, 0.18);
}

.card:focus-visible {
  outline: none;
}

.card__icon {
  flex: 0 0 auto;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: rgba(59, 130, 246, 0.08);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.card__icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.card__placeholder {
  font-size: 1.5rem;
  color: #2563eb;
  font-weight: 700;
}

.card__content {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.card__title {
  font-size: 1.05rem;
  font-weight: 600;
  color: #1f2937;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}

.card__url {
  font-size: 0.9rem;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@keyframes shimmer {
  from {
    background-position: -240px 0;
  }
  to {
    background-position: 240px 0;
  }
}

@media (max-width: 768px) {
  .card-grid__loading,
  .card-grid__list {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 1rem;
  }

  .card {
    padding: 1rem 0.85rem;
  }
}
</style>
