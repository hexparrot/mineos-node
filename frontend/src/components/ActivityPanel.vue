<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  events: {
    type: Array,
    default: () => []
  }
})

const selectedFilter = ref('all')

const filteredEvents = computed(() => {
  if (selectedFilter.value === 'all') {
    return props.events
  }

  return props.events.filter((event) => event.type === selectedFilter.value)
})
</script>

<template>
  <section class="activity-panel">
    <div class="header-row">
      <h3>Recent activity</h3>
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
      <li v-for="item in filteredEvents" :key="item.id || item.time + item.message">
        <span class="dot" :class="item.type" />
        <div>
          <strong>{{ item.title || item.message }}</strong>
          <small>{{ item.message }}</small>
          <small class="time">{{ item.time }}</small>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.activity-panel {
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
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.15);
}

li:last-child {
  border-bottom: 0;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #38bdf8;
  margin-top: 7px;
  flex-shrink: 0;
}

.dot.info {
  background: #38bdf8;
}

.dot.success {
  background: #22c55e;
}

.dot.warning {
  background: #fbbf24;
}

strong {
  display: block;
  margin-bottom: 4px;
}

small {
  color: #94a3b8;
  display: block;
}

.time {
  margin-top: 4px;
  font-size: 0.72rem;
}
</style>
