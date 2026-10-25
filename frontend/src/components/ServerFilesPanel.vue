<script setup>
import { computed } from 'vue'

const props = defineProps({
  server: {
    type: Object,
    default: () => ({})
  }
})

const files = computed(() => {
  if (Array.isArray(props.server.server_files) && props.server.server_files.length) {
    return props.server.server_files.map((file) => ({
      name: file.name || file,
      type: String(file.type || 'file').toLowerCase(),
      size: file.size || '—'
    }))
  }

  return [
    { name: 'server.properties', type: 'file', size: '2.4 KB' },
    { name: 'config.yml', type: 'file', size: '1.1 KB' },
    { name: 'logs', type: 'folder', size: '—' },
    { name: 'plugins', type: 'folder', size: '—' },
    { name: 'world', type: 'folder', size: '—' }
  ]
})
</script>

<template>
  <section class="files-panel">
    <div class="header-row">
      <h3>Files</h3>
      <button type="button">Upload</button>
    </div>

    <ul class="file-list">
      <li v-for="file in files" :key="file.name">
        <div class="file-meta">
          <span class="type" :class="file.type">{{ file.type }}</span>
          <strong>{{ file.name }}</strong>
        </div>
        <span class="size">{{ file.size }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.files-panel {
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
  border-radius: 8px;
  padding: 8px 12px;
  cursor: pointer;
}

.file-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.file-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.15);
}

.file-list li:last-child {
  border-bottom: 0;
}

.file-meta {
  display: flex;
  align-items: center;
  gap: 10px;
}

.type {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 58px;
  padding: 4px 6px;
  border-radius: 999px;
  font-size: 0.68rem;
  text-transform: capitalize;
  font-weight: 700;
}

.type.file {
  background: rgba(56, 189, 248, 0.12);
  color: #7dd3fc;
}

.type.folder {
  background: rgba(250, 204, 21, 0.11);
  color: #fcd34d;
}

.size {
  color: #94a3b8;
}
</style>
