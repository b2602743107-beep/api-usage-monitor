<script setup lang="ts">
import { ref, watch, computed } from "vue"
import { useI18n } from "vue-i18n"
import type { ApiRecord, ApiInput, PlatformPreset, ModelPreset } from "@/types/api"

const props = defineProps<{
  visible: boolean
  editApi?: ApiRecord | null
}>()

const emit = defineEmits<{
  close: []
  save: [input: ApiInput]
}>()

const { t } = useI18n()

type Currency = "CNY" | "USD" | "EUR"
const currencies: { id: Currency; symbol: string; label: string }[] = [
  { id: "CNY", symbol: "¥", label: "CNY" },
  { id: "USD", symbol: "$", label: "USD" },
  { id: "EUR", symbol: "€", label: "EUR" }
]
const RATE: Record<Currency, number> = { CNY: 7.25, USD: 1, EUR: 0.92 }
function convertPrice(value: number, from: Currency, to: Currency): number {
  if (from === to) return value
  return parseFloat(((value / RATE[from]) * RATE[to]).toFixed(6))
}
const selectedCurrency = ref<Currency>("USD")
const currencySymbol = computed(() => currencies.find(c => c.id === selectedCurrency.value)?.symbol ?? "$")

const defaultHeaders = '{"Authorization": "Bearer %API_KEY%", "Content-Type": "application/json"}'

const platforms: PlatformPreset[] = [
  {
    id: "openai", name: t("platform.openai"),
    queryUrl: "https://api.openai.com/v1/dashboard/billing/subscription",
    headersJson: '{"Authorization": "Bearer %API_KEY%"}',
    dailyPath: "hard_limit_usd", monthlyPath: "hard_limit_usd", balancePath: "hard_limit_usd",
    models: [
      { id: "gpt-4o", name: "gpt-4o", inputCachePrice: 1.25, inputNormalPrice: 2.50, outputPrice: 10.00 },
      { id: "gpt-4o-mini", name: "gpt-4o-mini", inputCachePrice: 0.075, inputNormalPrice: 0.15, outputPrice: 0.60 },
      { id: "o3-mini", name: "o3-mini", inputCachePrice: 0.55, inputNormalPrice: 1.10, outputPrice: 4.40 },
      { id: "gpt-4.1", name: "gpt-4.1", inputCachePrice: 0.18, inputNormalPrice: 2.00, outputPrice: 8.00 }
    ]
  },
  {
    id: "anthropic", name: t("platform.anthropic"),
    queryUrl: "https://api.anthropic.com/v1/organizations/me/billing/usage",
    headersJson: '{"x-api-key": "%API_KEY%", "anthropic-version": "2023-06-01"}',
    dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "total_usage",
    models: [
      { id: "claude-sonnet-4-20250514", name: "Claude Sonnet 4", inputCachePrice: 0.30, inputNormalPrice: 3.00, outputPrice: 15.00 },
      { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", inputCachePrice: 0.30, inputNormalPrice: 3.00, outputPrice: 15.00 },
      { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku", inputCachePrice: 0.08, inputNormalPrice: 0.80, outputPrice: 4.00 },
      { id: "claude-opus-4-20250514", name: "Claude Opus 4", inputCachePrice: 1.50, inputNormalPrice: 15.00, outputPrice: 75.00 }
    ]
  },
  {
    id: "deepseek", name: t("platform.deepseek"),
    queryUrl: "https://api.deepseek.com/user/balance",
    headersJson: '{"Authorization": "Bearer %API_KEY%"}',
    dailyPath: "balance_infos.0.total_balance", monthlyPath: "balance_infos.0.total_balance", balancePath: "balance_infos.0.total_balance",
    models: [
      { id: "deepseek-v4-flash", name: "deepseek-v4-flash", inputCachePrice: 0.0028, inputNormalPrice: 0.14, outputPrice: 0.28 },
      { id: "deepseek-v4-pro", name: "deepseek-v4-pro", inputCachePrice: 0.003625, inputNormalPrice: 0.435, outputPrice: 0.87 }
    ]
  },
  {
    id: "google", name: t("platform.google"),
    queryUrl: "https://generativelanguage.googleapis.com/v1beta/openai/usage",
    headersJson: '{"Authorization": "Bearer %API_KEY%"}',
    dailyPath: "data.daily_usage", monthlyPath: "data.monthly_usage", balancePath: "data.monthly_usage",
    models: [
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", inputCachePrice: 0.25, inputNormalPrice: 2.50, outputPrice: 10.00 },
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", inputCachePrice: 0.02, inputNormalPrice: 0.15, outputPrice: 0.60 }
    ]
  },
  {
    id: "grok", name: t("platform.grok"),
    queryUrl: "https://api.x.ai/v1/usage",
    headersJson: '{"Authorization": "Bearer %API_KEY%"}',
    dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "monthly_usage",
    models: [
      { id: "grok-4", name: "Grok 4", inputCachePrice: 0.50, inputNormalPrice: 2.00, outputPrice: 8.00 }
    ]
  },
  {
    id: "mistral", name: t("platform.mistral"),
    queryUrl: "https://api.mistral.ai/v1/usage",
    headersJson: '{"Authorization": "Bearer %API_KEY%"}',
    dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "monthly_usage",
    models: [
      { id: "mistral-large", name: "Mistral Large", inputCachePrice: 0.20, inputNormalPrice: 2.00, outputPrice: 6.00 }
    ]
  },
  {
    id: "alibaba", name: t("platform.alibaba"),
    queryUrl: "https://dashscope.aliyuncs.com/api/v1/usage",
    headersJson: '{"Authorization": "Bearer %API_KEY%"}',
    dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "monthly_usage",
    models: [
      { id: "qwen3-max", name: "Qwen3 Max", inputCachePrice: 0, inputNormalPrice: 5.60, outputPrice: 16.80 }
    ]
  },
  {
    id: "zhipu", name: t("platform.zhipu"),
    queryUrl: "https://open.bigmodel.cn/api/paas/v4/usage",
    headersJson: '{"Authorization": "Bearer %API_KEY%"}',
    dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "monthly_usage",
    models: [
      { id: "glm-4-plus", name: "GLM-4 Plus", inputCachePrice: 0, inputNormalPrice: 7.00, outputPrice: 7.00 }
    ]
  },
  {
    id: "custom", name: t("platform.custom"),
    queryUrl: "", headersJson: defaultHeaders,
    dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "",
    models: []
  }
]

const form = ref<ApiInput>({
  name: "", apiKey: "", queryUrl: "", headersJson: defaultHeaders,
  dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "",
  unitPrice: 0, inputPriceCache: 0, inputPriceNormal: 0, outputPrice: 0,
  usageLimit: 0, costLimit: 0, platform: "", model: "", currency: "USD", enabled: true
})

const selectedPlatformId = ref("")
const selectedModelId = ref("")
const isEdit = computed(() => !!props.editApi)
const isCustom = computed(() => selectedPlatformId.value === "custom")
const currentModels = computed(() => {
  const p = platforms.find((x) => x.id === selectedPlatformId.value)
  return p?.models ?? []
})
const modelHint = computed(() => {
  if (selectedPlatformId.value === "custom") return ""
  const m = currentModels.value.find((x) => x.id === selectedModelId.value)
  if (!m) return ""
  return `Input(cache): $${m.inputCachePrice} | Input: $${m.inputNormalPrice} | Output: $${m.outputPrice}`
})

function onPlatformChange(id: string) {
  selectedModelId.value = ""
  const p = platforms.find((x) => x.id === id)
  if (p && id !== "custom") {
    form.value.queryUrl = p.queryUrl
    form.value.headersJson = p.headersJson
    form.value.dailyPath = p.dailyPath
    form.value.monthlyPath = p.monthlyPath
    form.value.balancePath = p.balancePath || ""
  }
}

watch(selectedCurrency, () => {
  const m = currentModels.value.find((x) => x.id === selectedModelId.value)
  if (m) {
    form.value.inputPriceCache = convertPrice(m.inputCachePrice, "USD", selectedCurrency.value)
    form.value.inputPriceNormal = convertPrice(m.inputNormalPrice, "USD", selectedCurrency.value)
    form.value.outputPrice = convertPrice(m.outputPrice, "USD", selectedCurrency.value)
  }
})

function onModelChange(modelId: string) {
  selectedModelId.value = modelId
  const m = currentModels.value.find((x) => x.id === modelId)
  if (m) {
    form.value.inputPriceCache = convertPrice(m.inputCachePrice, "USD", selectedCurrency.value)
    form.value.inputPriceNormal = convertPrice(m.inputNormalPrice, "USD", selectedCurrency.value)
    form.value.outputPrice = convertPrice(m.outputPrice, "USD", selectedCurrency.value)
  }
}

watch(
  () => props.visible,
  (v) => {
    if (!v) return
    if (props.editApi) {
      const api = props.editApi
      form.value = {
        name: api.name, apiKey: api.api_key, queryUrl: api.query_url,
        headersJson: api.headers_json, dailyPath: api.daily_path,
        monthlyPath: api.monthly_path, balancePath: api.balance_path || "",
        unitPrice: api.unit_price, inputPriceCache: api.input_price_cache,
        inputPriceNormal: api.input_price_normal, outputPrice: api.output_price,
        usageLimit: api.usage_limit, costLimit: api.cost_limit,
        platform: api.platform, model: api.model, currency: api.currency || "USD", enabled: api.enabled === 1
      }
      selectedPlatformId.value = api.platform || ""
      selectedModelId.value = api.model || ""
      selectedCurrency.value = (api.currency || "USD") as Currency
    } else {
      selectedPlatformId.value = ""
      selectedModelId.value = ""
      selectedCurrency.value = "USD"
      form.value = {
        name: "", apiKey: "", queryUrl: "", headersJson: defaultHeaders,
        dailyPath: "daily_usage", monthlyPath: "monthly_usage", balancePath: "",
        unitPrice: 0, inputPriceCache: 0, inputPriceNormal: 0, outputPrice: 0,
        usageLimit: 0, costLimit: 0, platform: "", model: "", currency: "USD", enabled: true
      }
    }
  }
)

function onSubmit() {
  if (!form.value.name.trim() || !form.value.apiKey.trim() || !form.value.queryUrl.trim()) return
  form.value.currency = selectedCurrency.value
  form.value.platform = selectedPlatformId.value
  form.value.model = selectedModelId.value
  emit("save", { ...form.value })
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-overlay" @click.self="emit('close')">
      <div class="modal card" :key="isEdit ? 'edit-' + (editApi?.id ?? 0) : 'add'">
        <div class="modal-header">
          <h2>{{ isEdit ? $t('form.editApi') : $t('form.addApi') }}</h2>
          <button class="close-btn" @click="emit('close')">X</button>
        </div>

        <form @submit.prevent="onSubmit">
          <!-- Currency -->
          <div class="form-group">
            <label>{{ $t('form.currency') }}</label>
            <div class="currency-selector">
              <button v-for="c in currencies" :key="c.id" type="button"
                class="currency-btn" :class="{ active: selectedCurrency === c.id }"
                @click="selectedCurrency = c.id">{{ c.label }}</button>
            </div>
          </div>

          <!-- Platform & Model -->
          <div class="form-row">
            <div class="form-group">
              <label>{{ $t('form.platform') }}</label>
              <select v-model="selectedPlatformId" @change="onPlatformChange(($event.target as HTMLSelectElement).value)">
                <option value="" disabled>{{ $t('form.selectPlatform') }}</option>
                <option v-for="p in platforms" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
            <div class="form-group" v-if="currentModels.length > 0">
              <label>{{ $t('form.model') }}</label>
              <select v-model="selectedModelId" @change="onModelChange(($event.target as HTMLSelectElement).value)">
                <option value="" disabled>{{ $t('form.selectModel') }}</option>
                <option v-for="m in currentModels" :key="m.id" :value="m.id">{{ m.name }}</option>
              </select>
            </div>
          </div>

          <!-- Name -->
          <div class="form-group">
            <label>{{ $t('form.name') }}</label>
            <input v-model="form.name" autocomplete="off" :placeholder="$t('form.namePlaceholder')" required />
          </div>

          <!-- API Key -->
          <div class="form-group">
            <label>{{ $t('form.apiKey') }}</label>
            <input v-model="form.apiKey" autocomplete="off" type="password" :placeholder="$t('form.apiKeyPlaceholder')" required />
          </div>

          <!-- Query URL -->
          <div class="form-group">
            <label>{{ $t('form.queryUrl') }}</label>
            <input v-model="form.queryUrl" autocomplete="off" :placeholder="$t('form.queryUrlPlaceholder')" required />
          </div>

          <!-- Headers -->
          <div class="form-group">
            <label>{{ $t('form.headers') }}</label>
            <textarea v-model="form.headersJson" :placeholder="$t('form.headersPlaceholder')" />
            <span class="form-hint">{{ $t('form.headersHint') }}</span>
          </div>

          <!-- JSON Paths (visible only for custom) -->
          <template v-if="isCustom">
            <div class="form-row">
              <div class="form-group">
                <label>{{ $t('form.dailyJsonPath') }}</label>
                <input v-model="form.dailyPath" placeholder="daily_usage" />
              </div>
              <div class="form-group">
                <label>{{ $t('form.monthlyJsonPath') }}</label>
                <input v-model="form.monthlyPath" placeholder="monthly_usage" />
              </div>
              <div class="form-group">
                <label>{{ $t('form.balanceJsonPath') }}</label>
                <input v-model="form.balancePath" placeholder="e.g. data.balance" />
              </div>
            </div>
          </template>

          <!-- Pricing -->
          <div class="pricing-section">
            <div class="section-label">
              <span>{{ $t('form.pricing') }} ({{ currencySymbol }})</span>
              <span v-if="modelHint" class="auto-hint">{{ $t('form.autoPriceHint') }}</span>
            </div>
            <div v-if="modelHint" class="model-price-hint">{{ modelHint }}</div>
            <div class="pricing-row">
              <div class="form-group pricing-item">
                <label>{{ $t('form.inputCache') }}</label>
                <input v-model.number="form.inputPriceCache" type="number" step="0.000001" min="0" placeholder="0.000000" />
              </div>
              <div class="form-group pricing-item">
                <label>{{ $t('form.inputNormal') }}</label>
                <input v-model.number="form.inputPriceNormal" type="number" step="0.000001" min="0" placeholder="0.000000" />
              </div>
              <div class="form-group pricing-item">
                <label>{{ $t('form.output') }}</label>
                <input v-model.number="form.outputPrice" type="number" step="0.000001" min="0" placeholder="0.000000" />
              </div>
            </div>
          </div>

          <!-- Threshold -->
          <div class="form-row">
            <div class="form-group">
              <label>{{ $t('form.costThreshold') }}</label>
              <input v-model.number="form.costLimit" type="number" step="1" min="0" placeholder="0" />
            </div>
            <div class="form-group">
              <label>{{ $t('form.usageThreshold') }}</label>
              <input v-model.number="form.usageLimit" type="number" min="0" placeholder="0" />
            </div>
          </div>

          <!-- Enabled -->
          <div class="form-group checkbox-group">
            <label class="checkbox-label">
              <input v-model="form.enabled" type="checkbox" />
              {{ $t('form.enableMonitoring') }}
            </label>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" @click="emit('close')">{{ $t('form.cancel') }}</button>
            <button type="submit" class="btn btn-primary">{{ isEdit ? $t('form.save') : $t('form.confirmAdd') }}</button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000;
}
.modal { width: 640px; max-width: 95vw; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow); }
.modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.modal-header h2 { font-size: 18px; font-weight: 600; }
.close-btn { background: transparent; color: var(--text-muted); font-size: 18px; padding: 4px 8px; border-radius: 4px; }
.close-btn:hover { color: var(--text-primary); background: rgba(255, 255, 255, 0.05); }
.form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
.checkbox-group { margin-bottom: 8px; }
.checkbox-label { display: flex; align-items: center; gap: 8px; cursor: pointer; color: var(--text-secondary); font-size: 14px; }
.checkbox-label input { width: 16px; height: 16px; accent-color: var(--accent); }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; padding-top: 16px; border-top: 1px solid var(--border); }
.pricing-section { margin-bottom: 16px; }
.section-label { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: var(--text-secondary); font-weight: 500; margin-bottom: 10px; }
.auto-hint { font-size: 12px; color: var(--accent); opacity: 0.8; }
.model-price-hint { font-size: 12px; color: var(--accent); margin-bottom: 8px; opacity: 0.85; }
.pricing-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.pricing-item { margin-bottom: 0 !important; }
.currency-selector { display: flex; gap: 8px; }
.currency-btn { padding: 8px 16px; border-radius: 8px; background: var(--bg-secondary); color: var(--text-secondary); border: 1px solid var(--border); font-size: 13px; transition: all 0.2s; }
.currency-btn.active { background: rgba(56, 189, 248, 0.15); color: var(--accent); border-color: var(--border-active); }
.currency-btn:hover:not(.active) { border-color: var(--text-muted); }
</style>