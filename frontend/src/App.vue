<script setup>
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { createSocket, createServerSocket } from './services/socket'
import { api } from './services/api'
import ServerCard from './components/ServerCard.vue'
import ServerDetail from './components/ServerDetail.vue'
import ServerConsole from './components/ServerConsole.vue'
import ProfilePanel from './components/ProfilePanel.vue'
import BackupPanel from './components/BackupPanel.vue'
import ServerActionsPanel from './components/ServerActionsPanel.vue'
import ServerSettingsPanel from './components/ServerSettingsPanel.vue'
import ServerTabs from './components/ServerTabs.vue'
import ServerFilesPanel from './components/ServerFilesPanel.vue'
import HostOverviewPanel from './components/HostOverviewPanel.vue'
import ActivityPanel from './components/ActivityPanel.vue'
import NotificationCenter from './components/NotificationCenter.vue'
import ServerSummaryCards from './components/ServerSummaryCards.vue'
import SidebarNav from './components/SidebarNav.vue'
import SectionHeader from './components/SectionHeader.vue'
import StatusPill from './components/StatusPill.vue'

const activeSection = ref('overview')
const servers = ref([])
const selectedServer = ref({})
const status = ref('connecting')
const searchTerm = ref('')
const statusFilter = ref('all')
const hostStats = ref({
  uptime: 0,
  freemem: 0,
  loadavg: [0, 0, 0]
})
const activityEvents = ref([
  { id: 1, type: 'info', title: 'MineOS connected', message: 'Socket stream ready for host and server events.', time: 'just now' }
])
const notificationEvents = ref([
  { id: 1, type: 'success', title: 'System ready', message: 'The runtime is listening for server events.' }
])
const socket = createSocket()

const overviewMode = computed(() => activeSection.value === 'overview')
const serversMode = computed(() => activeSection.value === 'servers')
const profilesMode = computed(() => activeSection.value === 'profiles')
const backupsMode = computed(() => activeSection.value === 'backups')
const settingsMode = computed(() => activeSection.value === 'settings')
const selectedServerName = computed(() => selectedServer.value?.name || selectedServer.value?.server_name || '')
const filteredServers = computed(() => {
  const query = searchTerm.value.trim().toLowerCase()

  return servers.value.filter((server) => {
    const serverName = (server.name || server.server_name || '').toLowerCase()
    const serverStatus = String(server.status || 'online').toLowerCase()
    const matchesQuery = !query || serverName.includes(query) || String(server.version || '').toLowerCase().includes(query)
    const matchesStatus = statusFilter.value === 'all' || serverStatus === statusFilter.value

    return matchesQuery && matchesStatus
  })
})

watch(
  () => servers.value,
  (nextServers) => {
    if (!nextServers.length) {
      selectedServer.value = {}
      return
    }

    const currentName = selectedServerName.value
    if (!currentName || !nextServers.some((server) => (server.name || server.server_name) === currentName)) {
      selectedServer.value = nextServers[0]
    }
  },
  { deep: true }
)

function normalizeServerData(serverName, payload = {}) {
  const rawStatus = payload.status || payload.server_status || payload.state || (payload.running === false ? 'offline' : 'online')
  const port = Number(payload.port || payload.server_port || 25565)
  const players = Number(payload.players ?? payload.players_online ?? payload.online_players ?? 0)
  const version = payload.version || payload.server_version || payload.java_version_in_use || 'unknown'

  return {
    name: payload.name || payload.server_name || serverName,
    server_name: payload.server_name || payload.name || serverName,
    status: String(rawStatus).toLowerCase(),
    port,
    version,
    players,
    ...payload
  }
}

function normalizeServer(serverName) {
  return normalizeServerData(serverName, { status: 'online', port: 25565, version: 'unknown', players: 0 })
}

function selectServer(server) {
  selectedServer.value = server || {}

  if (server && (server.name || server.server_name)) {
    const serverName = server.name || server.server_name
    const serverSocket = createServerSocket(serverName)

    serverSocket.on('connect', () => {
      serverSocket.emit('page_data', 'glance')
    })

    serverSocket.on('page_data', (payload) => {
      if (!payload || payload.page !== 'glance') {
        return
      }

      const nextServer = normalizeServerData(serverName, { ...(server || {}), ...(payload.payload || {}) })
      const index = servers.value.findIndex((item) => (item.name || item.server_name) === serverName)

      if (index >= 0) {
        servers.value[index] = nextServer
      }

      if ((selectedServer.value.name || selectedServer.value.server_name) === serverName) {
        selectedServer.value = nextServer
      }
    })
  }
}

function addEvent(type, title, message) {
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const event = {
    id: Date.now() + Math.random(),
    type,
    title,
    message,
    time: timestamp
  }

  activityEvents.value = [event, ...activityEvents.value].slice(0, 8)

  if (type === 'warning' || type === 'info') {
    notificationEvents.value = [{
      id: event.id,
      type,
      title,
      message
    }, ...notificationEvents.value].slice(0, 6)
  } else if (type === 'success') {
    notificationEvents.value = [{
      id: event.id,
      type,
      title,
      message
    }, ...notificationEvents.value].slice(0, 6)
  }
}

function refreshDashboard() {
  const serverName = selectedServer.value?.name || selectedServer.value?.server_name

  if (serverName) {
    const serverSocket = createServerSocket(serverName)
    serverSocket.emit('page_data', 'glance')
  }

  if (socket.connected) {
    socket.emit('host_heartbeat')
  }
}

function sendServerCommand(command) {
  const serverName = selectedServer.value?.name || selectedServer.value?.server_name
  if (!serverName) {
    return
  }

  const serverSocket = createServerSocket(serverName)
  serverSocket.emit('command', { command, server_name: serverName })
}

function attachServerEvents(serverName) {
  const serverSocket = createServerSocket(serverName)

  serverSocket.on('page_data', (payload) => {
    if (!payload || payload.page !== 'glance') {
      return
    }

    const nextServer = normalizeServerData(serverName, payload.payload || {})

    const index = servers.value.findIndex((server) => (server.name || server.server_name) === serverName)
    if (index >= 0) {
      servers.value[index] = nextServer
    } else {
      servers.value = [...servers.value, nextServer]
    }

    if (!selectedServer.value || !Object.keys(selectedServer.value).length) {
      selectedServer.value = nextServer
    }
  })
}

onMounted(async () => {
  try {
    const health = await api.getStatus()
    if (health && health.status) {
      status.value = health.status
    }
  } catch (error) {
    console.warn('Status endpoint unavailable, waiting for socket connection.', error)
  }

  socket.on('connect', () => {
    status.value = 'connected'
    addEvent('success', 'Endpoint connected', 'WebSocket connected to the MineOS host stream.')
  })

  socket.on('disconnect', () => {
    status.value = 'disconnected'
    addEvent('warning', 'Connection lost', 'The host socket disconnected. Reconnect pending.')
  })

  socket.on('track_server', (serverName) => {
    const name = typeof serverName === 'string' ? serverName : serverName?.name || serverName?.server_name
    if (!name) {
      return
    }

    const existing = servers.value.find((server) => (server.name || server.server_name) === name)
    if (!existing) {
      const item = normalizeServer(name)
      servers.value = [...servers.value, item]
      attachServerEvents(name)
    }

    addEvent('info', 'Server tracked', `${name} is now being monitored by the host.`)

    if (!selectedServer.value || !Object.keys(selectedServer.value).length) {
      selectedServer.value = normalizeServer(name)
    }
  })

  socket.on('untrack_server', (serverName) => {
    const name = typeof serverName === 'string' ? serverName : serverName?.name || serverName?.server_name
    if (!name) {
      return
    }

    servers.value = servers.value.filter((server) => (server.name || server.server_name) !== name)
    if ((selectedServer.value.name || selectedServer.value.server_name) === name) {
      selectedServer.value = servers.value[0] || {}
    }

    addEvent('warning', 'Server removed', `${name} was removed from the active server list.`)
  })

  socket.on('host_heartbeat', (payload) => {
    if (payload && payload.loadavg) {
      status.value = 'connected'
      hostStats.value = {
        uptime: Number(payload.uptime || 0),
        freemem: Number(payload.freemem || 0),
        loadavg: Array.isArray(payload.loadavg) ? payload.loadavg : [0, 0, 0]
      }

      const loadAverage = Array.isArray(payload.loadavg) ? payload.loadavg[0] : 0
      if (Number(loadAverage) >= 2) {
        addEvent('warning', 'Host load elevated', `CPU load is ${loadAverage.toFixed(2)} on the host.`)
      }
    }
  })
})

onBeforeUnmount(() => {
  socket.disconnect()
})
</script>

<template>
  <div class="layout-shell">
    <SidebarNav v-model="activeSection" />

    <main class="app-shell">
      <header class="topbar">
        <SectionHeader
          :title="activeSection.charAt(0).toUpperCase() + activeSection.slice(1)"
          :subtitle="selectedServerName || 'Host overview'"
        />
        <StatusPill :status="status" />
      </header>

      <section class="control-ribbon">
        <div class="control-pill">
          <span class="label">Selected</span>
          <strong>{{ selectedServerName || 'No server' }}</strong>
        </div>
        <div class="control-pill">
          <span class="label">Status</span>
          <strong>{{ selectedServer.status || 'unknown' }}</strong>
        </div>
        <button class="refresh-button" type="button" @click="refreshDashboard">Refresh</button>
      </section>

      <template v-if="overviewMode">
        <ServerSummaryCards :servers="servers" />

        <section class="content-grid">
          <div class="panel">
            <div class="panel-header">
              <h2>Servers</h2>
            </div>

            <div class="server-toolbar">
              <label class="field-group">
                <span>Search</span>
                <input v-model="searchTerm" type="text" placeholder="Search by server name" />
              </label>

              <label class="field-group">
                <span>Status</span>
                <select v-model="statusFilter">
                  <option value="all">All</option>
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="warning">Warning</option>
                </select>
              </label>
            </div>

            <div v-if="filteredServers.length" class="server-list">
              <button
                v-for="server in filteredServers"
                :key="server.name || server.server_name"
                class="server-trigger"
                type="button"
                @click="selectServer(server)"
              >
                <ServerCard :server="server" />
              </button>
            </div>

            <div v-else class="empty-state">
              No servers match the current filters.
            </div>
          </div>

          <ServerDetail
            :server="selectedServer"
            @start="sendServerCommand('start')"
            @restart="sendServerCommand('restart')"
            @stop="sendServerCommand('stop')"
          />
        </section>

        <div class="console-wrap">
          <ServerTabs :server="selectedServer">
            <template #console>
              <ServerConsole :server="selectedServer" />
            </template>
            <template #files>
              <ServerFilesPanel />
            </template>
            <template #config>
              <ServerSettingsPanel :server="selectedServer" />
            </template>
            <template #backups>
              <BackupPanel />
            </template>
          </ServerTabs>
        </div>

        <div class="actions-wrap">
          <ServerActionsPanel
            :server="selectedServer"
            @start="sendServerCommand('start')"
            @restart="sendServerCommand('restart')"
            @stop="sendServerCommand('stop')"
            @backup="sendServerCommand('backup')"
          />
        </div>

        <div class="host-wrap">
          <HostOverviewPanel :stats="hostStats" />
        </div>

        <div class="activity-wrap">
          <ActivityPanel :events="activityEvents" />
        </div>

        <div class="notification-wrap">
          <NotificationCenter :notifications="notificationEvents" />
        </div>
      </template>

      <template v-else-if="serversMode">
        <div class="panel">
          <div class="panel-header">
            <h2>All servers</h2>
          </div>
          <div class="server-list">
            <button v-for="server in servers" :key="server.name || server.server_name" class="server-trigger" type="button" @click="selectServer(server)">
              <ServerCard :server="server" />
            </button>
          </div>
        </div>
      </template>

      <template v-else-if="profilesMode">
        <div class="profile-wrap">
          <ProfilePanel />
        </div>
      </template>

      <template v-else-if="backupsMode">
        <div class="backup-wrap">
          <BackupPanel :server="selectedServer" />
        </div>
      </template>

      <template v-else-if="settingsMode">
        <div class="settings-wrap">
          <ServerSettingsPanel :server="selectedServer" />
        </div>
      </template>
    </main>
  </div>
</template>

<style scoped>
:global(body) {
  margin: 0;
  font-family: Inter, system-ui, sans-serif;
  background: #0f172a;
  color: #e2e8f0;
}

* {
  box-sizing: border-box;
}

.layout-shell {
  display: flex;
  min-height: 100vh;
}

.app-shell {
  flex: 1;
  max-width: 1100px;
  margin: 0 auto;
  padding: 32px 20px 64px;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.control-ribbon {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  background: rgba(15, 23, 42, 0.82);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 14px;
  padding: 12px 14px;
  margin-bottom: 20px;
}

.control-pill {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 110px;
}

.label {
  color: #94a3b8;
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.control-pill strong {
  font-size: 0.96rem;
}

.refresh-button {
  border: 0;
  border-radius: 10px;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.2);
  color: #e0f2fe;
  padding: 9px 12px;
  font-weight: 700;
  cursor: pointer;
  margin-left: auto;
}

.eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: #94a3b8;
  font-size: 11px;
}

h1 {
  margin: 6px 0 0;
  font-size: 2.3rem;
}

.status {
  padding: 8px 12px;
  border-radius: 999px;
  font-size: 0.8rem;
  text-transform: capitalize;
  border: 1px solid transparent;
}

.status.connected {
  background: rgba(34, 197, 94, 0.15);
  color: #86efac;
  border-color: rgba(34, 197, 94, 0.4);
}

.status.disconnected,
.status.connecting {
  background: rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  border-color: rgba(148, 163, 184, 0.25);
}

.actions-wrap,
.settings-wrap,
.profile-wrap,
.backup-wrap,
.console-wrap,
.host-wrap,
.activity-wrap,
.notification-wrap {
  margin-top: 18px;
}

.server-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: end;
  margin-bottom: 18px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 180px;
}

.field-group span {
  color: #94a3b8;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.field-group input,
.field-group select {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 10px;
  color: #e2e8f0;
  padding: 10px 12px;
  font: inherit;
}

.panel {
  border: 1px solid rgba(148, 163, 184, 0.2);
  background: rgba(15, 23, 42, 0.82);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.panel-header h2 {
  margin: 0;
  font-size: 1.2rem;
}

.server-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.server-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.15);
  border-radius: 12px;
}

.server-card strong {
  display: block;
  margin-bottom: 4px;
}

.server-card small {
  color: #94a3b8;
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

.empty-state {
  color: #94a3b8;
  padding: 20px 0 10px;
}
</style>
