<script setup>
import { computed } from 'vue'

const props = defineProps({
  servers: {
    type: Array,
    default: () => []
  }
})

const onlineCount = computed(() => props.servers.filter((server) => (server.status || '').toLowerCase() !== 'offline').length)
const totalPlayers = computed(() => props.servers.reduce((sum, server) => sum + (Number(server.players) || 0), 0))
const totalServers = computed(() => props.servers.length)
</script>

<template>
  <section class="summary-grid">
    <article class="summary-card accent">
      <span>Total servers</span>
      <strong>{{ totalServers }}</strong>
    </article>
    <article class="summary-card success">
      <span>Online</span>
      <strong>{{ onlineCount }}</strong>
    </article>
    <article class="summary-card info">
      <span>Players</span>
      <strong>{{ totalPlayers }}</strong>
    </article>
    <article class="summary-card warning">
      <span>Alerts</span>
      <strong>2</strong>
    </article>
  </section>
</template>

<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.summary-card {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px 16px;
}

.summary-card span {
  display: block;
  color: #94a3b8;
  margin-bottom: 10px;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.summary-card strong {
  font-size: 2rem;
  line-height: 1;
}

.summary-card.accent {
  border-color: rgba(56, 189, 248, 0.3);
}

.summary-card.success {
  border-color: rgba(34, 197, 94, 0.3);
}

.summary-card.info {
  border-color: rgba(96, 165, 250, 0.3);
}

.summary-card.warning {
  border-color: rgba(250, 204, 21, 0.3);
}

@media (max-width: 720px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
