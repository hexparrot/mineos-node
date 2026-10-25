<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  notifications: {
    type: Array,
    default: () => []
  }
})

const selectedFilter = ref('all')

const filteredNotifications = computed(() => {
  if (selectedFilter.value === 'all') {
    return props.notifications
  }

  return props.notifications.filter((item) => item.type === selectedFilter.value)
})
</script>

<template>
  <section class="notification-panel">
    <div class="header-row">
      <h3>Notifications</h3>
      <label class="filter-select">
        <span>Filter</span>
        <select v-model="selectedFilter">
          <option value="all">All</option>
          <option value="info">Info</option>
          <option value="success">Success</option>
          <option value="warning">Warning</option>
        </select>
      </label>
    </div>

    <ul>
      <li v-for="item in filteredNotifications" :key="item.id" :class="item.type">
        <span class="badge">{{ item.type }}</span>
        <div>
          <strong>{{ item.title }}</strong>
          <small>{{ item.message }}</small>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.notification-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.header-row h3 {
  margin: 0;
}

.filter-select {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #94a3b8;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.filter-select select {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 8px;
  color: #e2e8f0;
  padding: 6px 10px;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.15);
}

li:last-child {
  border-bottom: 0;
}

.badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 70px;
  padding: 6px 8px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: capitalize;
}

.warning .badge {
  background: rgba(250, 204, 21, 0.12);
  color: #fcd34d;
}

.info .badge {
  background: rgba(56, 189, 248, 0.12);
  color: #7dd3fc;
}

.success .badge {
  background: rgba(34, 197, 94, 0.12);
  color: #86efac;
}

strong {
  display: block;
  margin-bottom: 4px;
}

small {
  color: #94a3b8;
}
</style>
