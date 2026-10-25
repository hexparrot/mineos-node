<script setup>
import { computed } from 'vue'

const props = defineProps({
  server: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['start', 'restart', 'stop', 'backup'])

function trigger(action) {
  emit(action)
}

const formatUptime = (value) => {
  const seconds = Number(value || 0)
  if (!seconds) return 'N/A'

  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

const statusClass = computed(() => String(props.server.status || 'unknown').toLowerCase())

const metrics = computed(() => [
  { label: 'Uptime', value: formatUptime(props.server.uptime || props.server.runtime_uptime) },
  { label: 'Memory', value: props.server.memory || props.server.ram || 'N/A' },
  { label: 'CPU', value: props.server.cpu || props.server.cpu_load || (props.server.loadavg ? `${(Number(props.server.loadavg[0]) * 100).toFixed(0)}%` : 'N/A') },
  { label: 'World', value: props.server.world || props.server.world_name || 'world' }
])
</script>

<template>
  <section class="actions-panel" v-if="server && Object.keys(server).length">
    <div class="header-row">
      <h3>Server actions</h3>
      <span class="status-badge" :class="statusClass">{{ server.status || 'unknown' }}</span>
    </div>

    <div class="button-grid">
      <button class="primary" type="button" @click="trigger('start')">Start</button>
      <button type="button" @click="trigger('restart')">Restart</button>
      <button class="danger" type="button" @click="trigger('stop')">Stop</button>
      <button type="button" @click="trigger('backup')">Backup</button>
    </div>

    <div class="metrics">
      <div v-for="metric in metrics" :key="metric.label">
        <span>{{ metric.label }}</span>
        <strong>{{ metric.value }}</strong>
      </div>
    </div>
  </section>
</template>

<style scoped>
.actions-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.header-row h3 {
  margin: 0;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(148, 163, 184, 0.08);
  color: #cbd5e1;
  text-transform: capitalize;
  font-size: 0.75rem;
}

.status-badge.online {
  background: rgba(34, 197, 94, 0.15);
  color: #86efac;
  border-color: rgba(34, 197, 94, 0.4);
}

.status-badge.offline,
.status-badge.unknown {
  background: rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  border-color: rgba(148, 163, 184, 0.25);
}

.status-badge.warning {
  background: rgba(250, 204, 21, 0.12);
  color: #fcd34d;
  border-color: rgba(250, 204, 21, 0.3);
}

.button-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.button-grid button {
  border: 1px solid rgba(148, 163, 184, 0.2);
  background: rgba(30, 41, 59, 0.9);
  color: #e2e8f0;
  border-radius: 10px;
  padding: 10px 12px;
  font-weight: 700;
  cursor: pointer;
}

.button-grid .primary {
  background: #38bdf8;
  color: #082f49;
  border-color: #38bdf8;
}

.button-grid .danger {
  background: rgba(239, 68, 68, 0.12);
  border-color: rgba(239, 68, 68, 0.3);
  color: #fca5a5;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.metrics div {
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.15);
  border-radius: 10px;
  padding: 10px 12px;
}

.metrics span {
  display: block;
  color: #94a3b8;
  margin-bottom: 4px;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.metrics strong {
  font-size: 1rem;
}
</style>
