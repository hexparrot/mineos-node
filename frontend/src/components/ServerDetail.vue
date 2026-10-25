<script setup>
import { computed } from 'vue'

const emit = defineEmits(['start', 'restart', 'stop'])

const props = defineProps({
  server: {
    type: Object,
    default: () => ({})
  }
})

const formatBytes = (value) => {
  if (!value || Number(value) <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = Number(value)
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex += 1
  }

  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`
}

const runtimeMetrics = computed(() => [
  { label: 'Status', value: props.server.status || 'unknown' },
  { label: 'Players', value: String(props.server.players ?? '0') },
  { label: 'Port', value: String(props.server.port || 25565) },
  { label: 'Java', value: props.server.java_version_in_use || props.server.version || 'N/A' },
  { label: 'Files', value: Array.isArray(props.server.server_files) ? String(props.server.server_files.length) : 'N/A' },
  { label: 'Disk', value: formatBytes(props.server.du_cwd || props.server.du_awd || props.server.du_bwd) }
])
</script>

<template>
  <aside class="detail-panel" v-if="server && Object.keys(server).length">
    <div class="detail-header">
      <div>
        <p class="label">Selected server</p>
        <h3>{{ server.name || server.server_name || 'Unnamed server' }}</h3>
      </div>
    </div>

    <div class="meta-grid">
      <div v-for="metric in runtimeMetrics" :key="metric.label" class="meta-card">
        <dt>{{ metric.label }}</dt>
        <dd>{{ metric.value }}</dd>
      </div>
    </div>

    <div class="supporting-details">
      <div>
        <span>Directory</span>
        <strong>{{ server.base_dir || server.server_dir || 'N/A' }}</strong>
      </div>
      <div>
        <span>Owner</span>
        <strong>{{ server.owner || 'unknown' }}</strong>
      </div>
    </div>

    <div class="actions">
      <button class="primary" type="button" @click="emit('start')">Start</button>
      <button type="button" @click="emit('restart')">Restart</button>
      <button type="button" @click="emit('stop')">Stop</button>
    </div>
  </aside>
</template>

<style scoped>
.detail-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px;
  min-height: 220px;
}

.detail-header {
  margin-bottom: 18px;
}

.label {
  margin: 0 0 6px;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 11px;
}

h3 {
  margin: 0;
  font-size: 1.5rem;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0 0 18px;
}

.meta-card {
  background: rgba(30, 41, 59, 0.85);
  border-radius: 10px;
  padding: 10px 12px;
}

.meta-card dt {
  color: #94a3b8;
  font-size: 11px;
  margin-bottom: 4px;
}

.meta-card dd {
  margin: 0;
  font-weight: 600;
}

.supporting-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.supporting-details > div {
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(148, 163, 184, 0.15);
  border-radius: 10px;
  padding: 10px 12px;
}

.supporting-details span {
  display: block;
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 4px;
}

.supporting-details strong {
  font-size: 0.92rem;
  word-break: break-word;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.actions button {
  border: 1px solid rgba(148, 163, 184, 0.2);
  background: transparent;
  color: #e2e8f0;
  padding: 8px 12px;
  border-radius: 10px;
  cursor: pointer;
}

.actions .primary {
  background: #38bdf8;
  color: #082f49;
  border-color: #38bdf8;
  font-weight: 700;
}
</style>
