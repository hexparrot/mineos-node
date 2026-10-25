<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  server: {
    type: Object,
    default: () => ({})
  }
})

const tabs = [
  { id: 'console', label: 'Console' },
  { id: 'files', label: 'Files' },
  { id: 'config', label: 'Config' },
  { id: 'backups', label: 'Backups' }
]

const activeTab = ref('console')

const title = computed(() => {
  return props.server?.name || props.server?.server_name || 'Server'
})
</script>

<template>
  <section class="tabs-panel" v-if="server && Object.keys(server).length">
    <div class="topbar">
      <h3>{{ title }}</h3>
      <div class="tabs" role="tablist" aria-label="Server tabs">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          :class="['tab', { active: activeTab === tab.id }]"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div class="tab-content">
      <div v-if="activeTab === 'console'" class="content-block">
        <slot name="console" />
      </div>
      <div v-else-if="activeTab === 'files'" class="content-block">
        <slot name="files" />
      </div>
      <div v-else-if="activeTab === 'config'" class="content-block">
        <slot name="config" />
      </div>
      <div v-else-if="activeTab === 'backups'" class="content-block">
        <slot name="backups" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.tabs-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.topbar h3 {
  margin: 0;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tab {
  border: 1px solid rgba(148, 163, 184, 0.2);
  background: rgba(15, 23, 42, 0.4);
  color: #cbd5e1;
  border-radius: 999px;
  padding: 8px 12px;
  cursor: pointer;
  font-weight: 600;
}

.tab.active {
  background: #38bdf8;
  color: #082f49;
  border-color: #38bdf8;
}

.tab-content {
  min-height: 220px;
}

.content-block {
  width: 100%;
}
</style>
