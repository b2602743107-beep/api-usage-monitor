<script setup lang="ts">
import { getCurrentLocale, setLocale } from '@/locales/i18n'
import { useI18n } from 'vue-i18n'
import { languages } from '@/locales'

const { locale } = useI18n()
const current = getCurrentLocale()

function changeLocale(code: string) {
  setLocale(code)
  // vue-i18n reactive locale change — no reload needed
  locale.value = code
}
</script>

<template>
  <div class="lang-switcher">
    <select :value="current" @change="changeLocale(($event.target as HTMLSelectElement).value)">
      <option v-for="lang in languages" :key="lang.code" :value="lang.code">
        {{ lang.nativeName }}
      </option>
    </select>
  </div>
</template>

<style scoped>
.lang-switcher {
  display: flex;
  align-items: center;
}

.lang-switcher select {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 6px 10px;
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  outline: none;
  transition: border-color 0.2s;
}

.lang-switcher select:focus {
  border-color: var(--accent);
}
</style>
