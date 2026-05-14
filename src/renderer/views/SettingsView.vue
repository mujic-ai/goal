<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Icon from '../components/icons/Icon.vue'
import { setConfig } from '../api/config'
import { listData } from '../api/data'
import { getLlmInfo } from '../api/llm'
import { listPromptTemplates } from '../api/prompt'
import { resetReservationV2Seed } from '../api/seed'
import { useProjectStore } from '../stores/project'
import type { LLMProviderInfo } from '../../shared/types/llm'
import type { PromptTemplateMeta } from '../../shared/types/prompt'

type SettingsTab = 'llm' | 'prompt' | 'storage' | 'editor' | 'delivery' | 'appearance'

const TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'llm', label: 'LLM' },
  { id: 'prompt', label: 'Prompt' },
  { id: 'storage', label: '存储' },
  { id: 'editor', label: '编辑' },
  { id: 'delivery', label: '交付' },
  { id: 'appearance', label: '外观' },
]

const PREFLIGHT_RULES = [
  'req-binding',
  'struct-binding',
  'api-referenced',
  'request-signature',
  'no-orphan-rule',
  'acceptance-covers-frame',
  'no-conflict',
]
const CONTRACT_SECTIONS = ['goal', 'scope', 'requirements', 'data', 'api', 'rules', 'flow']

const activeTab = ref<SettingsTab>('llm')
const projects = useProjectStore()
const providers = ref<LLMProviderInfo[]>([])
const templates = ref<PromptTemplateMeta[]>([])
const selectedTemplate = ref('')
const config = ref<Record<string, string>>({})
const resettingSeed = ref(false)
const saving = ref(false)
const savedAt = ref('')

const selectedPromptKey = computed(() =>
  selectedTemplate.value ? `prompt.override.${selectedTemplate.value}` : '',
)
const selectedPromptDraft = computed({
  get: () => config.value[selectedPromptKey.value] ?? '',
  set: (value: string) => {
    if (selectedPromptKey.value) {
      config.value[selectedPromptKey.value] = value
    }
  },
})

onMounted(async () => {
  const [providerRows, templateRows, configRows] = await Promise.all([
    getLlmInfo(),
    listPromptTemplates(),
    listData({ repo: 'config_entries' }),
  ])
  providers.value = providerRows
  templates.value = templateRows
  selectedTemplate.value = templateRows[0]?.id ?? ''
  config.value = Object.fromEntries(configRows.map((row) => [String(row.key), String(row.value)]))
  ensureDefaults()
})

async function saveKey(key: string, value: string): Promise<void> {
  saving.value = true
  try {
    const row = await setConfig({ key, value })
    config.value[key] = row.value
    savedAt.value = new Date().toLocaleTimeString()
  } finally {
    saving.value = false
  }
}

async function saveLlm(): Promise<void> {
  await Promise.all([
    saveKey('llm.provider', config.value['llm.provider']),
    saveKey('llm.codex.cliPath', config.value['llm.codex.cliPath']),
    saveKey('llm.codex.model', config.value['llm.codex.model']),
    saveKey('llm.codex.temperature', config.value['llm.codex.temperature']),
    saveKey('llm.codex.maxTokens', config.value['llm.codex.maxTokens']),
  ])
}

async function savePromptOverride(): Promise<void> {
  if (!selectedPromptKey.value) {
    return
  }
  await saveKey(selectedPromptKey.value, selectedPromptDraft.value)
}

async function resetPromptOverride(): Promise<void> {
  if (!selectedPromptKey.value) {
    return
  }
  await saveKey(selectedPromptKey.value, '')
}

async function saveDelivery(): Promise<void> {
  await Promise.all([
    saveKey('ship.preflightRules', config.value['ship.preflightRules']),
    saveKey('ship.contractSections', config.value['ship.contractSections']),
    saveKey('ship.exportZip', config.value['ship.exportZip']),
  ])
}

async function saveSimple(key: string): Promise<void> {
  await saveKey(key, config.value[key])
}

async function resetSeedProject(): Promise<void> {
  resettingSeed.value = true
  try {
    const result = await resetReservationV2Seed()
    await projects.refresh()
    await projects.open(result.project.id)
    savedAt.value = new Date().toLocaleTimeString()
  } finally {
    resettingSeed.value = false
  }
}

function toggleJsonArray(key: string, value: string): void {
  const values = readArray(config.value[key])
  const next = values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value]
  config.value[key] = JSON.stringify(next)
}

function isEnabled(key: string, value: string): boolean {
  return readArray(config.value[key]).includes(value)
}

function ensureDefaults(): void {
  const codexProvider = providers.value.find((provider) => provider.id === 'codex')
  config.value['llm.provider'] ??= 'codex'
  config.value['llm.codex.cliPath'] ??= codexProvider?.path ?? ''
  config.value['llm.codex.model'] ??= ''
  config.value['llm.codex.temperature'] ??= ''
  config.value['llm.codex.maxTokens'] ??= ''
  config.value['storage.databasePath'] ??= 'Application Support/Atlas/atlas.db'
  config.value['editor.autoSaveIntervalMs'] ??= '2000'
  config.value['ship.preflightRules'] ??= JSON.stringify(PREFLIGHT_RULES)
  config.value['ship.contractSections'] ??= JSON.stringify(CONTRACT_SECTIONS)
  config.value['ship.exportZip'] ??= 'true'
  config.value['appearance.theme'] ??= 'dark'
  config.value['appearance.fontFallback'] ??= 'Geist → system'
}

function readArray(raw: string | undefined): string[] {
  try {
    const parsed = JSON.parse(raw ?? '[]') as unknown
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}
</script>

<template>
  <div class="settings">
    <aside class="settings-tabs">
      <button
        v-for="tab in TABS"
        :key="tab.id"
        class="settings-tab"
        :class="{ on: activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </aside>

    <main class="settings-main">
      <section
        v-if="activeTab === 'llm'"
        class="settings-panel"
      >
        <div class="panel-head">
          <span class="kicker mono">LLM Provider</span>
          <button
            class="btn btn-sm primary"
            :disabled="saving"
            @click="saveLlm"
          >
            保存
          </button>
        </div>
        <div class="form-grid">
          <label>
            Provider
            <select v-model="config['llm.provider']">
              <option value="codex">
                codex
              </option>
            </select>
          </label>
          <label>
            Codex CLI path
            <input
              v-model="config['llm.codex.cliPath']"
              placeholder="自动探测 which codex"
            >
          </label>
          <label>
            model
            <input
              v-model="config['llm.codex.model']"
              placeholder="默认透传"
            >
          </label>
          <label>
            temperature
            <input
              v-model="config['llm.codex.temperature']"
              placeholder="默认透传"
            >
          </label>
          <label>
            max_tokens
            <input
              v-model="config['llm.codex.maxTokens']"
              placeholder="默认透传"
            >
          </label>
        </div>
        <div class="provider-list">
          <div
            v-for="provider in providers"
            :key="provider.id"
            class="provider-row"
          >
            <span :class="provider.available ? 'ok-dot' : 'bad-dot'" />
            <strong>{{ provider.displayName }}</strong>
            <span class="mono">{{ provider.version || provider.reason }}</span>
            <span
              v-if="provider.path"
              class="mono provider-path"
            >
              {{ provider.path }}
            </span>
          </div>
        </div>
      </section>

      <section
        v-if="activeTab === 'prompt'"
        class="settings-panel prompt-panel"
      >
        <div class="prompt-tree">
          <button
            v-for="template in templates"
            :key="template.id"
            class="prompt-item"
            :class="{ on: selectedTemplate === template.id }"
            @click="selectedTemplate = template.id"
          >
            <span class="mono">{{ template.id }}</span>
            <small>{{ template.description }}</small>
          </button>
        </div>
        <div class="prompt-editor">
          <div class="panel-head">
            <span class="kicker mono">{{ selectedTemplate || 'Prompt 模板' }}</span>
            <div class="btn-row">
              <button
                class="btn btn-sm"
                @click="resetPromptOverride"
              >
                重置为默认
              </button>
              <button
                class="btn btn-sm primary"
                @click="savePromptOverride"
              >
                保存覆盖
              </button>
            </div>
          </div>
          <textarea
            v-model="selectedPromptDraft"
            spellcheck="false"
            placeholder="这里写入 user override；为空时使用内置模板。"
          />
        </div>
      </section>

      <section
        v-if="activeTab === 'storage'"
        class="settings-panel"
      >
        <div class="panel-head">
          <span class="kicker mono">Storage</span>
          <button
            class="btn btn-sm primary"
            @click="saveSimple('storage.databasePath')"
          >
            保存
          </button>
        </div>
        <label>
          Database path
          <input v-model="config['storage.databasePath']">
        </label>
        <div class="setting-action-row">
          <div>
            <span class="kicker mono">Seed</span>
            <p>Reservation v2 示例项目会重置为完整 6 阶段数据。</p>
          </div>
          <button
            class="btn btn-sm"
            :disabled="resettingSeed"
            @click="resetSeedProject"
          >
            重置示例项目
          </button>
        </div>
      </section>

      <section
        v-if="activeTab === 'editor'"
        class="settings-panel"
      >
        <div class="panel-head">
          <span class="kicker mono">Editor</span>
          <button
            class="btn btn-sm primary"
            @click="saveSimple('editor.autoSaveIntervalMs')"
          >
            保存
          </button>
        </div>
        <label>
          Auto-save interval
          <input v-model="config['editor.autoSaveIntervalMs']">
        </label>
      </section>

      <section
        v-if="activeTab === 'delivery'"
        class="settings-panel"
      >
        <div class="panel-head">
          <span class="kicker mono">Delivery</span>
          <button
            class="btn btn-sm primary"
            @click="saveDelivery"
          >
            保存
          </button>
        </div>
        <div class="check-grid">
          <label
            v-for="rule in PREFLIGHT_RULES"
            :key="rule"
            class="check-row"
          >
            <input
              type="checkbox"
              :checked="isEnabled('ship.preflightRules', rule)"
              @change="toggleJsonArray('ship.preflightRules', rule)"
            >
            {{ rule }}
          </label>
        </div>
        <div class="check-grid">
          <label
            v-for="section in CONTRACT_SECTIONS"
            :key="section"
            class="check-row"
          >
            <input
              type="checkbox"
              :checked="isEnabled('ship.contractSections', section)"
              @change="toggleJsonArray('ship.contractSections', section)"
            >
            {{ section }}
          </label>
        </div>
        <label class="check-row">
          <input
            type="checkbox"
            :checked="config['ship.exportZip'] === 'true'"
            @change="config['ship.exportZip'] = config['ship.exportZip'] === 'true' ? 'false' : 'true'"
          >
          ship.exportZip
        </label>
      </section>

      <section
        v-if="activeTab === 'appearance'"
        class="settings-panel"
      >
        <div class="panel-head">
          <span class="kicker mono">Appearance</span>
          <button
            class="btn btn-sm primary"
            @click="saveSimple('appearance.theme')"
          >
            保存
          </button>
        </div>
        <label>
          Theme
          <input
            v-model="config['appearance.theme']"
            readonly
          >
        </label>
        <label>
          Font fallback
          <input v-model="config['appearance.fontFallback']">
        </label>
      </section>

      <div
        v-if="savedAt"
        class="save-note"
      >
        <Icon
          name="check"
          :size="12"
        />
        saved · {{ savedAt }}
      </div>
    </main>
  </div>
</template>

<style scoped>
.settings {
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-columns: 180px 1fr;
  gap: 16px;
  padding: 18px 24px 22px;
  overflow: hidden;
}

.settings-tabs,
.settings-panel,
.prompt-tree,
.prompt-editor {
  border: 1px solid var(--line-soft);
  background: var(--bg-elev-1);
  border-radius: var(--r-lg);
}

.settings-tabs {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.settings-tab,
.prompt-item {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-3);
  text-align: left;
  border-radius: var(--r-md);
  padding: 9px 10px;
  cursor: pointer;
}

.settings-tab.on,
.prompt-item.on {
  color: var(--ink-1);
  background: var(--bg-elev-2);
  border-color: var(--line-mid);
}

.settings-main {
  min-height: 0;
  position: relative;
}

.settings-panel {
  min-height: 100%;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: var(--ink-3);
  font-size: 12px;
}

input,
select,
textarea {
  background: var(--bg-elev-2);
  border: 1px solid var(--line-soft);
  color: var(--ink-1);
  border-radius: var(--r-md);
  padding: 9px 10px;
  font: inherit;
}

textarea {
  flex: 1;
  min-height: 0;
  resize: none;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.55;
}

.provider-list,
.check-grid {
  display: grid;
  gap: 8px;
}

.provider-row,
.check-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--r-md);
  background: var(--bg-elev-2);
  border: 1px solid var(--line-soft);
}

.setting-action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px;
  border-radius: var(--r-md);
  background: var(--bg-elev-2);
  border: 1px solid var(--line-soft);
}

.setting-action-row p {
  margin: 4px 0 0;
  color: var(--ink-4);
  font-size: 12px;
}

.provider-path {
  margin-left: auto;
  color: var(--ink-4);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ok-dot,
.bad-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.ok-dot { background: var(--green); }
.bad-dot { background: var(--amber); }

.prompt-panel {
  display: grid;
  grid-template-columns: 280px 1fr;
}

.prompt-tree {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: auto;
}

.prompt-item {
  display: grid;
  gap: 3px;
}

.prompt-item small {
  color: var(--ink-4);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.prompt-editor {
  min-height: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.btn-row {
  display: flex;
  gap: 8px;
}

.save-note {
  position: absolute;
  right: 16px;
  bottom: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--green);
  font-family: var(--font-mono);
  font-size: 11px;
}
</style>
