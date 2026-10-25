<script setup>
import { computed, ref, onMounted } from 'vue'
import { createServerSocket } from '../services/socket'

const props = defineProps({
  server: {
    type: Object,
    default: () => ({})
  }
})

const backups = ref([])

const formatBytes = (value) => {
  if (!value || Number(value) <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = Number(value)
  let index = 0

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index += 1
  }

  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[index]}`
}

const normalizeBackup = (item) => {
  const name = typeof item === 'string' ? item : (item.name || item.filename || 'backup')
  const size = typeof item === 'string' ? 'N/A' : item.size || item.filesize || 'N/A'
  const time = typeof item === 'string' ? 'recent' : (item.time || item.modified || 'recent')

  return {
    id: `${name}-${size}-${time}`,
    name,
    size: typeof size === 'number' ? formatBytes(size) : size,
    time
  }
}

const archiveList = computed(() => (Array.isArray(backups.value) ? backups.value : []))

function loadBackups() {
  const serverName = props.server?.name || props.server?.server_name
  if (!serverName) {
    backups.value = []
    return
  }

  const socket = createServerSocket(serverName)
  socket.emit('archives', { server_name: serverName })
  socket.on('archives', (payload) => {
    const archivePayload = payload && payload.payload ? payload.payload : []
    backups.value = Array.isArray(archivePayload) ? archivePayload.map(normalizeBackup) : []
  })
}

onMounted(() => {
  loadBackups()
})
</script>

<template>
  <section class="backup-panel">
    <div class="header-row">
      <h3>Backups</h3>
      <button type="button">Create</button>
    </div>

    <ul v-if="archiveList.length">
      <li v-for="backup in archiveList" :key="backup.id">
        <div>
          <strong>{{ backup.name }}</strong>
          <small>{{ backup.time }}</small>
        </div>
        <span>{{ backup.size }}</span>
      </li>
    </ul>

    <p v-else class="empty-state">No backups available yet.</p>
  </section>
</template>

<style scoped>
.backup-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.header-row h3 {
  margin: 0;
}

.header-row button {
  border: 0;
  border-radius: 8px;
  background: #38bdf8;
  color: #082f49;
  font-weight: 700;
  padding: 8px 12px;
  cursor: pointer;
}

.empty-state {
  margin: 0;
  color: #94a3b8;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.15);
}

li:last-child {
  border-bottom: 0;
}

strong {
  display: block;
  margin-bottom: 4px;
}

small {
  color: #94a3b8;
}
</style>
