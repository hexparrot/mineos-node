<script setup>
import { computed } from 'vue'

const props = defineProps({
  server: {
    type: Object,
    required: true
  }
})

const statusLabel = computed(() => {
  const value = String(props.server.status || 'online').toLowerCase()
  if (value.includes('offline')) return 'offline'
  if (value.includes('warning')) return 'warning'
  return 'online'
})
</script>

<template>
  <article class="server-card">
    <div class="server-main">
      <div class="title-row">
        <strong>{{ server.name || server.server_name || 'Unnamed server' }}</strong>
        <span class="status-pill" :class="statusLabel">{{ statusLabel }}</span>
      </div>
      <small>{{ server.players ?? 0 }} players · port {{ server.port || 25565 }}</small>
    </div>
    <button>Manage</button>
  </article>
</template>

<style scoped>
.server-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 14px 16px;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.15);
  border-radius: 12px;
}

.server-main {
  flex: 1;
  text-align: left;
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 4px;
}

.server-card strong {
  display: block;
}

.server-card small {
  color: #94a3b8;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 4px 8px;
  font-size: 0.64rem;
  text-transform: capitalize;
  border: 1px solid transparent;
}

.status-pill.online {
  background: rgba(34, 197, 94, 0.15);
  color: #86efac;
  border-color: rgba(34, 197, 94, 0.4);
}

.status-pill.offline {
  background: rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  border-color: rgba(148, 163, 184, 0.25);
}

.status-pill.warning {
  background: rgba(250, 204, 21, 0.12);
  color: #fcd34d;
  border-color: rgba(250, 204, 21, 0.3);
}

.server-card button {
  border: 0;
  border-radius: 8px;
  background: #38bdf8;
  color: #082f49;
  font-weight: 700;
  padding: 8px 12px;
  cursor: pointer;
}
</style>
