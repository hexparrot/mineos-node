<script setup>
const props = defineProps({
  modelValue: {
    type: String,
    default: 'overview'
  }
})

const emit = defineEmits(['update:modelValue'])

const items = [
  { key: 'overview', label: 'Overview', icon: '◉' },
  { key: 'servers', label: 'Servers', icon: '▣' },
  { key: 'profiles', label: 'Profiles', icon: '⧉' },
  { key: 'backups', label: 'Backups', icon: '⎘' },
  { key: 'settings', label: 'Settings', icon: '⚙' }
]

function selectItem(key) {
  emit('update:modelValue', key)
}
</script>

<template>
  <aside class="sidebar">
    <div class="brand">
      <span class="brand-mark">M</span>
      <span>MineOS</span>
    </div>

    <nav>
      <button
        v-for="item in items"
        :key="item.key"
        :class="['nav-item', { active: props.modelValue === item.key }]"
        type="button"
        @click="selectItem(item.key)"
      >
        <span class="icon">{{ item.icon }}</span>
        {{ item.label }}
      </button>
    </nav>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 220px;
  background: rgba(15, 23, 42, 0.95);
  border-right: 1px solid rgba(148, 163, 184, 0.18);
  padding: 18px 12px;
  min-height: 100vh;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px 18px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: linear-gradient(135deg, #38bdf8, #2563eb);
  color: white;
  font-size: 1rem;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  background: transparent;
  color: #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
  text-align: left;
  cursor: pointer;
  font-weight: 600;
}

.nav-item.active {
  background: rgba(56, 189, 248, 0.12);
  color: #e0f2fe;
  border: 1px solid rgba(56, 189, 248, 0.2);
}

.icon {
  width: 18px;
  text-align: center;
}
</style>
