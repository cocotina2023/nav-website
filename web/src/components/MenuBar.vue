<template>
  <div class="menu-bar-wrapper">
    <nav
      v-if="!loading"
      class="menu-bar"
      role="tablist"
      aria-label="导航分类"
    >
      <button
        v-for="(menu, index) in menus"
        :key="menu.id"
        class="menu-bar__item"
        :class="{ 'is-active': menu.id === activeId }"
        type="button"
        role="tab"
        :aria-selected="menu.id === activeId"
        :tabindex="menu.id === activeId ? 0 : -1"
        :data-menu-id="menu.id"
        @click="handleSelect(menu.id)"
        @keydown="onKeydown($event, index)"
        ref="setButtonRef"
      >
        <span v-if="menu.icon" class="menu-bar__icon" aria-hidden="true">
          <img :src="menu.icon" :alt="`${menu.name} 图标`" loading="lazy" />
        </span>
        <span class="menu-bar__label">{{ menu.name }}</span>
      </button>
    </nav>

    <div v-else class="menu-bar__loading" aria-hidden="true">
      <span v-for="index in 6" :key="index" class="menu-bar__skeleton"></span>
    </div>
  </div>
</template>

<script setup>
import { ref, onBeforeUpdate } from 'vue';

const props = defineProps({
  menus: {
    type: Array,
    default: () => [],
  },
  activeId: {
    type: [Number, String, null],
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['select']);

const buttonRefs = ref([]);

onBeforeUpdate(() => {
  buttonRefs.value = [];
});

const setButtonRef = (el) => {
  if (el) {
    buttonRefs.value.push(el);
  }
};

const handleSelect = (id) => {
  if (props.loading) return;
  emit('select', id);
};

const focusButton = (index) => {
  const button = buttonRefs.value[index];
  if (button) {
    button.focus({ preventScroll: false });
    if (typeof button.scrollIntoView === 'function') {
      button.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }
};

const onKeydown = (event, index) => {
  if (!buttonRefs.value.length) {
    return;
  }

  switch (event.key) {
    case 'ArrowRight':
    case 'Right': {
      event.preventDefault();
      focusButton((index + 1) % buttonRefs.value.length);
      break;
    }
    case 'ArrowLeft':
    case 'Left': {
      event.preventDefault();
      focusButton((index - 1 + buttonRefs.value.length) % buttonRefs.value.length);
      break;
    }
    case 'Home': {
      event.preventDefault();
      focusButton(0);
      break;
    }
    case 'End': {
      event.preventDefault();
      focusButton(buttonRefs.value.length - 1);
      break;
    }
    case 'Enter':
    case ' ': {
      event.preventDefault();
      const targetMenu = props.menus[index];
      if (targetMenu) {
        handleSelect(targetMenu.id);
      }
      break;
    }
    default:
      break;
  }
};
</script>

<style scoped>
.menu-bar-wrapper {
  width: 100%;
  overflow: hidden;
}

.menu-bar {
  display: flex;
  gap: 0.75rem;
  overflow-x: auto;
  padding: 0.75rem 0.5rem;
  scrollbar-width: thin;
  scroll-behavior: smooth;
}

.menu-bar::-webkit-scrollbar {
  height: 6px;
}

.menu-bar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.5);
  border-radius: 999px;
}

.menu-bar__item {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.65rem 1.25rem;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.75);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
  color: #1f2937;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, background-color 0.18s ease;
}

.menu-bar__item:hover {
  transform: translateY(-1px);
  border-color: rgba(59, 130, 246, 0.5);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.18);
}

.menu-bar__item.is-active {
  background: linear-gradient(120deg, rgba(59, 130, 246, 0.16), rgba(59, 130, 246, 0.35));
  border-color: rgba(59, 130, 246, 0.5);
  color: #1d4ed8;
}

.menu-bar__item:focus-visible {
  outline: none;
  border-color: rgba(59, 130, 246, 0.6);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.25);
}

.menu-bar__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
}

.menu-bar__icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.menu-bar__label {
  white-space: nowrap;
}

.menu-bar__loading {
  display: flex;
  gap: 0.75rem;
  padding: 0.75rem 0.5rem;
}

.menu-bar__skeleton {
  display: inline-block;
  width: 110px;
  height: 42px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(226, 232, 240, 0.4) 0%, rgba(226, 232, 240, 0.8) 50%, rgba(226, 232, 240, 0.4) 100%);
  animation: shimmer 1.4s infinite;
}

@keyframes shimmer {
  from {
    background-position: -200px 0;
  }
  to {
    background-position: 200px 0;
  }
}

@media (max-width: 768px) {
  .menu-bar {
    gap: 0.5rem;
    padding-inline: 0.25rem;
  }

  .menu-bar__item {
    padding: 0.55rem 1rem;
    font-size: 0.95rem;
  }
}
</style>
