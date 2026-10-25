<script setup>
defineProps({
  status: {
    type: String,
    default: 'unknown'
  }
})
</script>

<template>
  <span :class="['status', status]">{{ status }}</span>
</template>

<style scoped>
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
.status.connecting,
.status.unknown {
  background: rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  border-color: rgba(148, 163, 184, 0.25);
}
</style>
