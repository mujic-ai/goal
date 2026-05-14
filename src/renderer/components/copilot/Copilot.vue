<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { RecycleScroller } from 'vue-virtual-scroller'
import type { StageId } from '../../../shared/types/stage'
import { getLlmInfo } from '../../api/llm'
import { useCopilotStore, type CopilotMessage } from '../../stores/copilot'
import Icon from '../icons/Icon.vue'
import { AiSuggestion, ContextBar, SelectionBadge } from '../lui'

const props = defineProps<{ stageId: StageId }>()

const copilot = useCopilotStore()
const providerLine = ref('LLM · DETECTING')
const input = ref('')
const bodyRef = ref<HTMLElement | null>(null)

const messages = computed(() => copilot.visibleMessages)
const contextHtml = computed(() => formatContextLine(copilot.contextLine))

watch(
  () => props.stageId,
  (stage) => copilot.boot(stage),
  { immediate: true },
)

watch(
  messages,
  () => {
    void nextTick(() => {
      if (bodyRef.value) {
        bodyRef.value.scrollTop = bodyRef.value.scrollHeight
      }
    })
  },
  { deep: true },
)

onMounted(async () => {
  const providers = await getLlmInfo()
  const codex = providers.find((provider) => provider.id === 'codex')
  providerLine.value = codex?.available
    ? `CODEX · ${codex.version || 'CONNECTED'}`
    : 'AI 未连接 · 配置 Codex CLI'
})

async function submit(): Promise<void> {
  const body = input.value.trim()
  if (!body) {
    return
  }
  input.value = ''
  await copilot.ask({ body, stage: props.stageId })
}

function suggestionState(message: CopilotMessage, suggestionId: string) {
  return {
    accepted: message.acceptedSuggestionIds?.includes(suggestionId) ?? false,
    ignored: message.ignoredSuggestionIds?.includes(suggestionId) ?? false,
  }
}

function formatContextLine(line: string): string {
  return escapeHtml(line).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      case "'":
        return '&#039;'
      default:
        return char
    }
  })
}
</script>

<template>
  <aside class="copilot">
    <div class="copilot-head">
      <div class="who">
        <div class="avatar" />
        <div>
          <h3>Atlas · Copilot</h3>
          <div class="meta">
            {{ providerLine }}
          </div>
        </div>
      </div>
      <button class="btn btn-icon ghost copilot-menu">
        <Icon
          name="dots"
          :size="14"
        />
      </button>
    </div>

    <ContextBar>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <span v-html="contextHtml" />
    </ContextBar>

    <div
      ref="bodyRef"
      class="copilot-body"
    >
      <RecycleScroller
        v-slot="{ item: message }"
        class="message-scroller"
        :items="messages"
        :item-size="118"
        key-field="id"
      >
        <div
          v-if="message.role === 'user'"
          class="msg-user"
        >
          <SelectionBadge
            v-if="copilot.selectionBadge"
            :title="copilot.selectionBadge.title"
            :clearable="false"
          />
          <p>{{ message.body }}</p>
        </div>

        <div
          v-else
          class="msg-ai"
        >
          <div
            class="ai-dot"
            :class="{ streaming: message.streaming }"
          />
          <div class="ai-body">
            <p v-if="message.body">
              {{ message.body }}
            </p>
            <p
              v-if="message.error"
              class="ai-error"
            >
              {{ message.error }}
            </p>
            <p
              v-if="message.cancelled"
              class="ai-error"
            >
              已取消
            </p>
            <AiSuggestion
              v-for="suggestion in message.suggestions ?? []"
              :key="suggestion.id"
              :suggestion="suggestion"
              :disabled="message.streaming"
              v-bind="suggestionState(message, suggestion.id)"
              @accept="copilot.acceptSuggestion(message.id, suggestion)"
              @ignore="copilot.ignoreSuggestion(message.id, suggestion)"
            />
          </div>
        </div>
      </RecycleScroller>
    </div>

    <div class="copilot-foot">
      <div
        v-if="copilot.quickActions.length > 0"
        class="copilot-quickrow"
      >
        <button
          v-for="quick in copilot.quickActions"
          :key="quick"
          class="quick"
          @click="input = quick"
        >
          {{ quick }}
        </button>
      </div>

      <div
        class="copilot-input"
        :class="{ 'with-selection': copilot.selectionBadge }"
      >
        <SelectionBadge
          v-if="copilot.selectionBadge"
          :title="copilot.selectionBadge.title"
          @clear="copilot.setSelection(null)"
        />
        <div class="input-line">
          <Icon
            name="sparkle"
            :size="14"
            cls="dim"
          />
          <input
            v-model="input"
            placeholder="Ask Atlas anything..."
            @keydown.enter.prevent="submit"
          />
          <button
            class="send"
            @click="submit"
          >
            <Icon
              name="arrow"
              :size="12"
              :stroke-width="2.25"
            />
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.copilot-menu {
  width: 28px;
  height: 28px;
}

.message-scroller {
  height: 100%;
  min-height: 100%;
}

.ai-dot.streaming {
  animation: ai-pulse 1s var(--ease-in-out) infinite;
}

.ai-error {
  color: var(--amber);
}

.input-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  width: 100%;
}

@keyframes ai-pulse {
  0%,
  100% {
    opacity: 0.55;
    transform: scale(0.96);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
