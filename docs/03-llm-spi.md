# 03 · LLM SPI（Service Provider Interface）

> 目标：**业务层只面向接口**，Codex CLI 和 Claude Code 等只是该接口的不同实现。
> 配套阅读：[04-prompt-templates.md](./04-prompt-templates.md)、[01-architecture.md §4](./01-architecture.md)。
>
> **原型对应文件**：本文档不涉及视觉。但 LLM 输出经 LUI 渲染时仍受根目录 [`AGENTS.md §2`](../AGENTS.md) 视觉铁律约束——建议卡 `tag` 必须与 `express-yourself-html/src/screens/*.jsx` 中 `ai-suggestion` 出现的 tag 命名/配色完全一致。

---

## 1. 设计目标

1. **可插拔**：新增一个 Provider 不需要改任何 Pinia store / 阶段视图。
2. **流式优先**：所有调用走 `AsyncIterable<chunk>`，UI 增量渲染。
3. **结构化输出**：所有提示词都要求 LLM 返回 **可解析 JSON**（含 fallback 解析容错），用于 LUI 建议卡渲染。
4. **可取消**：用户切换阶段、关闭 Copilot、点 `忽略` → 立刻 abort 进行中的子进程。
5. **可回放**：`copilot_messages` 表持久化所有请求/响应 chunks（可在设置中关闭）。

---

## 2. 接口定义

文件：`src/main/llm/provider.ts`

```ts
import type { ReadableStream } from 'node:stream/web';

export type LLMCapability =
  | 'chat'           // 普通流式对话
  | 'json-mode'      // 强制 JSON 输出
  | 'tool-call'      // 工具/函数调用（v2）
  | 'multi-turn';    // 多轮上下文

export interface LLMProviderInfo {
  id: string;                       // 'codex' | 'claude-code' | ...
  displayName: string;              // '本地 Codex CLI'
  version: string;                  // 探测到的实际版本
  capabilities: LLMCapability[];
  available: boolean;               // 是否可用（CLI 探测通过）
  reason?: string;                  // 不可用时的原因
}

export interface LLMRequest {
  requestId: string;                // 由调用方生成（ULID）
  systemPrompt?: string;
  userPrompt: string;
  context?: LLMContextChunk[];      // 历史消息 / 注入的项目上下文
  schema?: unknown;                 // JSON Schema (json-mode 时使用)
  modelOptions?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
  };
  metadata?: {                      // 仅供日志/回放
    projectId: string;
    stage: string;
    template: string;
    vars?: Record<string, unknown>;
  };
}

export interface LLMContextChunk {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export type LLMStreamEvent =
  | { type: 'open'; provider: string }
  | { type: 'delta'; text: string }
  | { type: 'json-partial'; path: string; value: unknown }   // 仅 json-mode 流式增量解析
  | { type: 'usage'; inputTokens?: number; outputTokens?: number }
  | { type: 'end'; full: string; parsed?: unknown }
  | { type: 'error'; code: string; message: string; cause?: unknown }
  | { type: 'cancelled' };

export interface LLMProvider {
  info(): Promise<LLMProviderInfo>;
  /** 流式调用。返回 AsyncIterable，必须支持外部 abort。 */
  stream(req: LLMRequest, signal: AbortSignal): AsyncIterable<LLMStreamEvent>;
  /** 同步一次性调用（小请求） */
  invoke(req: LLMRequest, signal: AbortSignal): Promise<LLMStreamEvent[]>;
}
```

### 2.1 Registry

```ts
// src/main/llm/registry.ts
const providers = new Map<string, LLMProvider>();
export function register(p: LLMProvider) { providers.set(p.info()...id, p); }
export function get(id: string): LLMProvider { ... }
export function active(): LLMProvider {
  return get(config.get('llm.provider') ?? 'codex');
}
```

启动时主进程 `register(new CodexProvider(...))`。设置页可调用 `info()` 探测后展示。

---

## 3. Codex CLI Provider 实现

### 3.1 基础假设 [提议默认]
- 用户本机已 `npm i -g @openai/codex` 或 `brew install codex`，命令名 `codex`。
- 调用模式：**`codex exec --quiet --json-output -`**（stdin 写 prompt，stdout 流式输出 JSON-line）。
- 若实际 CLI 接口不同，仅需修改本文件，业务层不动。

### 3.2 实现要点

```ts
// src/main/llm/codex.ts
import { spawn } from 'node:child_process';
import which from 'which';

export class CodexProvider implements LLMProvider {
  private cliPath?: string;

  async info(): Promise<LLMProviderInfo> {
    try {
      this.cliPath = config.get('llm.codex.path') ?? await which('codex');
      const version = await this.runVersion();
      return {
        id: 'codex',
        displayName: '本地 Codex CLI',
        version,
        capabilities: ['chat', 'json-mode', 'multi-turn'],
        available: true,
      };
    } catch (e) {
      return { id: 'codex', displayName: '本地 Codex CLI', version: '', capabilities: [], available: false, reason: String(e) };
    }
  }

  async *stream(req: LLMRequest, signal: AbortSignal): AsyncIterable<LLMStreamEvent> {
    const args = ['exec', '--quiet', '--json-output', '-'];
    if (req.modelOptions?.model) args.push('--model', req.modelOptions.model);
    // ... 透传其他模型参数

    const child = spawn(this.cliPath!, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    signal.addEventListener('abort', () => child.kill('SIGTERM'));

    yield { type: 'open', provider: 'codex' };

    // 写入 prompt
    const fullPrompt = composePrompt(req);
    child.stdin.end(fullPrompt);

    let full = '';
    const parser = new JsonStreamParser(req.schema);

    for await (const chunk of child.stdout) {
      const text = chunk.toString();
      // Codex CLI 的 --json-output 假设每行一个 event JSON
      for (const line of text.split('\n').filter(Boolean)) {
        try {
          const event = JSON.parse(line);
          if (event.type === 'token') {
            full += event.delta;
            yield { type: 'delta', text: event.delta };
            for (const partial of parser.feed(event.delta)) {
              yield { type: 'json-partial', ...partial };
            }
          } else if (event.type === 'usage') {
            yield { type: 'usage', inputTokens: event.input, outputTokens: event.output };
          }
        } catch {
          // 容错: 非 JSON 行当作纯文本 delta
          full += line;
          yield { type: 'delta', text: line };
        }
      }
    }

    const parsed = parser.finalize(full);
    if (signal.aborted) yield { type: 'cancelled' };
    else yield { type: 'end', full, parsed };
  }

  async invoke(req: LLMRequest, signal: AbortSignal): Promise<LLMStreamEvent[]> {
    const out: LLMStreamEvent[] = [];
    for await (const ev of this.stream(req, signal)) out.push(ev);
    return out;
  }

  private async runVersion(): Promise<string> { /* spawn `codex --version` */ }
}
```

### 3.3 JsonStreamParser
- 用 `partial-json` 或自实现的 stack-based 解析器，对增量 JSON 字符串做"部分解析"，每出现一个新顶层字段就产出 `{ path, value }`。
- 用于 LUI 在 AI 还没说完时，**已能渲染出建议卡的 title/tag**，正文边写边出现。

### 3.4 退路与降级
| 情况 | 行为 |
|---|---|
| Codex CLI 未安装 | 启动时弹窗 + 设置页给路径选择按钮；Copilot 入口禁用 + 提示 |
| 调用超时（默认 120s） | 子进程 SIGTERM + 输出 `error` event |
| stdout 非 JSON | 全文当 chat 文本，不强制结构化 |
| `--json-output` 不支持 | 设置项 `llm.codex.jsonMode = false` 时退化为纯文本流 |

---

## 4. Claude Code Provider 预留

仅留接口，v1 不实现：
```ts
// src/main/llm/claude-code.ts (stub)
export class ClaudeCodeProvider implements LLMProvider {
  async info() { return { id: 'claude-code', ..., available: false, reason: 'v2' }; }
  stream() { throw new Error('not implemented'); }
  invoke() { throw new Error('not implemented'); }
}
```

后续接入只需：
1. 新增 `claude-code.ts`，实现 `LLMProvider`（细节按 `claude code` 实际 SDK/CLI 调整）。
2. 在 `registry.ts` 注册。
3. 设置页 LLM Provider 下拉自动出现。

---

## 5. 调用方使用

### 5.1 主进程内（IPC handler）
```ts
ipcMain.handle('llm:stream-start', async (e, req) => {
  const provider = registry.active();
  const ac = new AbortController();
  abortControllers.set(req.requestId, ac);

  (async () => {
    try {
      for await (const ev of provider.stream(req, ac.signal)) {
        e.sender.send('llm:stream-chunk', { requestId: req.requestId, ev });
        if (ev.type === 'end' || ev.type === 'error' || ev.type === 'cancelled') break;
      }
    } catch (err) {
      e.sender.send('llm:stream-chunk', { requestId: req.requestId, ev: { type: 'error', ... } });
    } finally {
      abortControllers.delete(req.requestId);
    }
  })();
});

ipcMain.handle('llm:cancel', (_, { requestId }) => abortControllers.get(requestId)?.abort());
```

### 5.2 渲染进程（Pinia copilot store）
```ts
// stores/copilot.ts
export const useCopilot = defineStore('copilot', () => {
  const messages = ref<CopilotMessage[]>([]);
  const streaming = ref<Map<string, StreamingState>>(new Map());

  async function ask(template: string, vars: Record<string, unknown>) {
    const requestId = ulid();
    const userMsg = { id: requestId, role: 'user', body: vars.userText ?? '', stage };
    messages.value.push(userMsg);

    const aiMsg = { id: requestId + '-r', role: 'ai', body: '', suggestion: null };
    messages.value.push(aiMsg);

    window.atlas.llm.streamStart({ requestId, template, vars });

    window.atlas.llm.onChunk(requestId, (ev) => {
      switch (ev.type) {
        case 'delta': aiMsg.body += ev.text; break;
        case 'json-partial': mergePartial(aiMsg, ev); break;       // 增量构建 suggestion
        case 'end': aiMsg.suggestion = ev.parsed?.suggestion ?? null; persist(aiMsg); break;
        case 'error': aiMsg.error = ev.message; break;
        case 'cancelled': aiMsg.cancelled = true; break;
      }
    });
  }

  function cancel(requestId: string) { window.atlas.llm.cancel({ requestId }); }
  return { messages, ask, cancel };
});
```

---

## 6. 提示词模板入口

LLM Provider **不持有提示词**。Copilot 调用时传入 `template` ID + `vars`，主进程通过 `04-prompt-templates.md` 中的模板渲染器组装最终 prompt。

```ts
// src/main/prompt/render.ts
export function composePrompt(req: LLMRequest): string {
  const tpl = loadTemplate(req.metadata!.template);
  return mustacheRender(tpl.body, req.metadata!.vars ?? {});
}
```

---

## 7. 安全与权限

- Codex CLI 子进程以**当前用户权限**运行，主进程不额外提权。
- 不允许提示词中嵌入 shell 命令注入（模板渲染只做字符串替换 + 转义）。
- 网络请求（如 Codex CLI 内部调云端）由 CLI 自己负责，Atlas 不代理；离线时 Copilot 直接显示"网络不可用"。
- 设置项 `llm.codex.workdir` 控制子进程 cwd（默认 `~/Library/Application Support/Atlas/codex-workdir`），与项目数据隔离。

---

## 8. 单元测试要求

- `CodexProvider.info()` 在 mock `which('codex')` 抛错 / 成功 两种路径下行为正确。
- `JsonStreamParser` 对 100 段切片的同一 JSON 字符串解析结果与一次性 `JSON.parse` 一致。
- `stream()` 在 abort 后子进程在 100ms 内退出，最后一个 event 是 `cancelled`。
- 多次 `stream()` 并发请求互不干扰（不同 requestId 的 abortController 隔离）。
