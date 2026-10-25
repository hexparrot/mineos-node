<script setup>
defineProps({
  title: {
    type: String,
    default: 'Section'
  },
  subtitle: {
    type: String,
    default: ''
  }
})
</script>

<template>
  <header class="section-header">
    <div>
      <p class="eyebrow">MineOS</p>
      <h2>{{ title }}</h2>
    </div>
    <span v-if="subtitle" class="subtitle">{{ subtitle }}</span>
  </header>
</template>

<style scoped>
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.eyebrow {
  margin: 0 0 4px;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 11px;
}

h2 {
  margin: 0;
  font-size: 1.5rem;
}

.subtitle {
  color: #7dd3fc;
  border: 1px solid rgba(125, 211, 252, 0.2);
  background: rgba(14, 116, 144, 0.12);
  border-radius: 999px;
  padding: 6px 10px;
  font-size: 0.72rem;
  font-weight: 700;
}
</style>
