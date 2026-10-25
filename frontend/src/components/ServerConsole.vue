<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { createServerSocket } from '../services/socket'

const props = defineProps({
  server: {
    type: Object,
    default: () => ({})
  }
})

const messages = ref([])
const command = ref('')
let serverSocket = null

function appendMessage(value) {
  const text = String(value || '').trimEnd()
  if (!text) {
    return
  }

  messages.value = [...messages.value.slice(-199), text]
}

function attachConsole() {
  const serverName = props.server?.name || props.server?.server_name

  if (!serverName) {
    messages.value = []
    return
  }

  if (serverSocket) {
    serverSocket.removeAllListeners('tail_data')
    serverSocket.removeAllListeners('server_ack')
    serverSocket.removeAllListeners('server_fin')
  }

  serverSocket = createServerSocket(serverName)
  serverSocket.on('connect', () => {
    appendMessage(`[${serverName}] console connected`)
    serverSocket.emit('get_available_tails')
  })

  serverSocket.on('tail_data', (payload) => {
    if (!payload || !payload.payload) {
      return
    }

    appendMessage(payload.payload)
  })

  serverSocket.on('server_ack', (payload) => {
    if (!payload || !payload.command) {
      return
    }

    appendMessage(`> ${payload.command}`)
  })

  serverSocket.on('server_fin', (payload) => {
    if (!payload || !payload.command) {
      return
    }

    appendMessage(`[${payload.command}] ${payload.success === false ? 'failed' : 'completed'}`)
  })

  serverSocket.emit('page_data', 'glance')
}

function sendCommand() {
  const value = command.value.trim()
  if (!value || !props.server) {
    return
  }

  const serverName = props.server.name || props.server.server_name
  if (!serverName) {
    return
  }

  const socket = createServerSocket(serverName)
  socket.emit('command', { command: 'stuff', msg: value })
  appendMessage(`> ${value}`)
  command.value = ''
}

watch(
  () => props.server,
  () => {
    attachConsole()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (serverSocket) {
    serverSocket.removeAllListeners('tail_data')
  }
})
</script>

<template>
  <section class="console-panel">
    <div class="console-header">
      <h3>Console</h3>
    </div>

    <div class="console-output">
      <div v-for="(message, index) in messages" :key="index" class="console-line">
        {{ message }}
      </div>
    </div>

    <form class="console-form" @submit.prevent="sendCommand">
      <input v-model="command" type="text" placeholder="Type a command..." />
      <button type="submit">Send</button>
    </form>
  </section>
</template>

<style scoped>
.console-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px;
}

.console-header {
  margin-bottom: 12px;
}

.console-header h3 {
  margin: 0;
}

.console-output {
  background: rgba(2, 6, 23, 0.95);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 10px;
  padding: 12px;
  height: 200px;
  overflow: auto;
  margin-bottom: 14px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 0.9rem;
  color: #e2e8f0;
}

.console-line {
  margin-bottom: 6px;
  white-space: pre-wrap;
}

.console-form {
  display: flex;
  gap: 10px;
}

.console-form input {
  flex: 1;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.2);
  color: white;
  border-radius: 10px;
  padding: 10px 12px;
}

.console-form button {
  border: 0;
  border-radius: 10px;
  background: #38bdf8;
  color: #082f49;
  font-weight: 700;
  padding: 0 14px;
  cursor: pointer;
}
</style>
