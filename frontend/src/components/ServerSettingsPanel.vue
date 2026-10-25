<script setup>
const props = defineProps({
  server: {
    type: Object,
    default: () => ({})
  }
})

const serverName = props.server.name || props.server.server_name || 'Minecraft Server'
const gameMode = props.server.gamemode || 'Survival'
const difficulty = props.server.difficulty || 'Normal'
const javaMemory = props.server.java_memory || props.server.javaMemory || '2G'
</script>

<template>
  <section class="settings-panel" v-if="server && Object.keys(server).length">
    <div class="header-row">
      <h3>Server settings</h3>
      <button type="button">Save</button>
    </div>

    <div class="fields">
      <label>
        <span>Server name</span>
        <input :value="serverName" type="text" />
      </label>

      <label>
        <span>Java memory</span>
        <input :value="javaMemory" type="text" />
      </label>

      <label>
        <span>Game mode</span>
        <select :value="gameMode">
          <option>Survival</option>
          <option>Creative</option>
          <option>Adventure</option>
        </select>
      </label>

      <label>
        <span>Difficulty</span>
        <select :value="difficulty">
          <option>Peaceful</option>
          <option>Easy</option>
          <option>Normal</option>
          <option>Hard</option>
        </select>
      </label>
    </div>
  </section>
</template>

<style scoped>
.settings-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  padding: 18px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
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

.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #cbd5e1;
  font-size: 0.85rem;
}

input,
select {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  background: rgba(15, 23, 42, 0.6);
  color: #f8fafc;
}

input:focus,
select:focus {
  outline: 2px solid rgba(56, 189, 248, 0.45);
  border-color: #38bdf8;
}

@media (max-width: 640px) {
  .fields {
    grid-template-columns: 1fr;
  }
}
</style>
