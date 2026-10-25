<script setup>
import { ref, onMounted } from 'vue'
import { createSocket } from '../services/socket'

const profiles = ref([])

const normalizeProfile = (profile) => ({
  id: profile.id || profile.name || profile.value || 'profile',
  name: profile.name || profile.id || 'Unnamed profile',
  type: profile.type || profile.version || 'generic',
  status: profile.downloaded ? 'Ready' : (profile.outdated ? 'Outdated' : 'Available')
})

function loadProfiles() {
  const socket = createSocket()
  socket.emit('profile_list', true)

  socket.on('profile_list', (payload) => {
    const list = Array.isArray(payload) ? payload : (payload && payload.payload ? payload.payload : [])
    profiles.value = list.map(normalizeProfile)
  })
}

onMounted(() => {
  loadProfiles()
})
</script>

<template>
  <section class="profile-panel">
    <div class="header-row">
      <h3>Profiles</h3>
      <button type="button" @click="loadProfiles">Refresh</button>
    </div>

    <table v-if="profiles.length">
      <thead>
        <tr>
          <th>Name</th>
          <th>Type</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="profile in profiles" :key="profile.id">
          <td>{{ profile.name }}</td>
          <td>{{ profile.type }}</td>
          <td>
            <span :class="['tag', profile.status.toLowerCase().replace(/\s+/g, '-')]">
              {{ profile.status }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>

    <p v-else class="empty-state">No profiles loaded yet.</p>
  </section>
</template>

<style scoped>
.profile-panel {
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
  background: #38bdf8;
  color: #082f49;
  font-weight: 700;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  text-align: left;
  padding: 10px 8px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.15);
}

th {
  color: #94a3b8;
  font-size: 0.8rem;
  text-transform: uppercase;
}

.tag {
  display: inline-block;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
}

.tag.ready,
.tag.available {
  background: rgba(34, 197, 94, 0.12);
  color: #86efac;
}

.tag.outdated {
  background: rgba(250, 204, 21, 0.12);
  color: #fcd34d;
}

.empty-state {
  margin: 0;
  color: #94a3b8;
}
</style>
