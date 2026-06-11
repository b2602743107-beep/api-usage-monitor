<script setup lang="ts">
import { ref, onMounted } from "vue"
import { useI18n } from "vue-i18n"
import { useMonitorStore } from "@/stores/monitor"
import ApiFormModal from "@/components/ApiFormModal.vue"
import type { ApiRecord, ApiInput } from "@/types/api"

const { t } = useI18n()
const store = useMonitorStore()
const showModal = ref(false)
const editingApi = ref<ApiRecord | null>(null)

onMounted(() => {
  store.fetchApis()
})

function openAdd() {
  editingApi.value = null
  showModal.value = true
}

function openEdit(api: ApiRecord) {
  editingApi.value = api
  showModal.value = true
}

async function handleSave(input: ApiInput) {
  if (editingApi.value) {
    await window.electronAPI.updateApi(editingApi.value.id, input)
  } else {
    await window.electronAPI.createApi(input)
  }
  showModal.value = false
  await store.refresh()
  await store.pollNow()
}

async function handleDelete(api: ApiRecord) {
  if (!confirm(t("form.deleteConfirm", { name: api.name }))) return
  await window.electronAPI.deleteApi(api.id)
  await store.refresh()
}

async function toggleEnabled(api: ApiRecord) {
  await window.electronAPI.updateApi(api.id, {
    name: api.name,
    apiKey: api.api_key,
    queryUrl: api.query_url,
    headersJson: api.headers_json,
    dailyPath: api.daily_path,
    monthlyPath: api.monthly_path,
    balancePath: api.balance_path,
    unitPrice: api.unit_price,
    inputPriceCache: api.input_price_cache,
    inputPriceNormal: api.input_price_normal,
    outputPrice: api.output_price,
    usageLimit: api.usage_limit,
    costLimit: api.cost_limit,
    platform: api.platform,
    model: api.model,
    enabled: api.enabled !== 1
  })
  await store.refresh()
}
</script>

<template>
  <div class="api-manage">
    <header class="page-header">
      <div>
        <h1>{{ $t("api.title") }}</h1>
        <p class="subtitle">{{ $t("api.subtitle") }}</p>
      </div>
      <button class="btn btn-primary" @click="openAdd">{{ $t("api.addApi") }}</button>
    </header>

    <div v-if="store.apis.length" class="api-list">
      <div v-for="api in store.apis" :key="api.id" class="api-card card">
        <div class="api-card-header">
          <div class="api-info">
            <h3>{{ api.name }}</h3>
            <span class="api-url" :title="api.query_url">{{ api.query_url }}</span>
          </div>
          <div class="api-actions">
            <button
              class="toggle-btn"
              :class="{ off: !api.enabled }"
              @click="toggleEnabled(api)"
              :title="api.enabled ? t('api.monitoring') : t('api.paused')"
            >
              {{ api.enabled ? t("api.monitoring") : t("api.paused") }}
            </button>
            <button class="btn btn-ghost" @click="openEdit(api)">{{ $t("api.edit") }}</button>
            <button class="btn btn-danger" @click="handleDelete(api)">{{ $t("api.delete") }}</button>
          </div>
        </div>

        <div class="api-meta">
          <div class="meta-item">
            <span class="meta-label">{{ $t("api.dailyPath") }}</span>
            <code>{{ api.daily_path }}</code>
          </div>
          <div class="meta-item">
            <span class="meta-label">{{ $t("api.monthlyPath") }}</span>
            <code>{{ api.monthly_path }}</code>
          </div>
          <div class="meta-item">
            <span class="meta-label">{{ $t("api.unitPrice") }}</span>
            <span v-if="api.input_price_normal > 0 || api.output_price > 0">
              ${{ api.input_price_normal }}/${{ api.output_price }} <small>({{ $t("api.inputOutput") }})</small>
            </span>
            <span v-else>${{ api.unit_price }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">{{ $t("api.platformModel") }}</span>
            <span>{{ api.platform || $t("api.custom") }}{{ api.model ? " / " + api.model : "" }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">{{ $t("api.usageLimit") }}</span>
            <span>{{ api.usage_limit > 0 ? api.usage_limit.toLocaleString() : $t("api.unlimited") }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">{{ $t("api.costLimit") }}</span>
            <span>{{ api.cost_limit > 0 ? "$" + api.cost_limit : $t("api.unlimited") }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="empty-state card">
      <div class="empty-icon">$</div>
      <h2>{{ $t("api.noApi") }}</h2>
      <p>{{ $t("api.noApiDesc") }}</p>
      <button class="btn btn-primary" @click="openAdd">{{ $t("api.addFirst") }}</button>
    </div>

    <ApiFormModal
      :visible="showModal"
      :edit-api="editingApi"
      @close="showModal = false"
      @save="handleSave"
    />
  </div>
</template>

<style scoped>
.api-manage { max-width: 960px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.page-header h1 { font-size: 24px; font-weight: 700; color: var(--text-primary); }
.subtitle { color: var(--text-secondary); font-size: 14px; margin-top: 4px; }
.api-list { display: flex; flex-direction: column; gap: 16px; }
.api-card-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
.api-info { min-width: 0; flex: 1; }
.api-info h3 { font-size: 16px; font-weight: 600; margin-bottom: 4px; color: var(--text-primary); }
.api-url {
  font-size: 12px; color: var(--text-muted); font-family: var(--font-mono);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; max-width: 100%;
}
.api-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.toggle-btn {
  background: rgba(52, 211, 153, 0.12); color: var(--success);
  border: 1px solid rgba(52, 211, 153, 0.3); padding: 6px 12px; border-radius: 6px; font-size: 12px; white-space: nowrap;
}
.toggle-btn.off {
  background: rgba(100, 116, 139, 0.12); color: var(--text-muted); border-color: rgba(100, 116, 139, 0.3);
}
.api-meta {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 16px;
  padding-top: 14px; border-top: 1px solid var(--border);
}
.meta-item { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.meta-label {
  font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;
}
.meta-item span { font-size: 13px; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.meta-item code {
  font-family: var(--font-mono); font-size: 12px; color: var(--accent);
  background: rgba(56, 189, 248, 0.06); padding: 2px 6px; border-radius: 4px;
  display: inline-block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;
}
.empty-state { text-align: center; padding: 60px 40px; }
.empty-icon { font-size: 48px; color: var(--accent); margin-bottom: 16px; opacity: 0.6; }
.empty-state h2 { font-size: 20px; margin-bottom: 8px; color: var(--text-primary); }
.empty-state p { color: var(--text-muted); margin-bottom: 20px; }
</style>