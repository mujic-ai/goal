/* global React, Icon */

// Review — lock the generated outputs from 02 before downstream design.
// The selected method plots generated demand bundles with many sources, not
// single dots.

const DEMAND_DECISIONS = [
  {
    id: "R2",
    title: "取消归因细分",
    state: "ready",
    priority: "P0",
    imp: 88,
    urg: 86,
    conclusion: "商家拒单不属于用户主动取消",
    demand: "原因枚举与统计口径拆分",
    sources: ["O1", "S2", "P2", "C1", "Q4"],
  },
  {
    id: "R1",
    title: "取消确认成本提示",
    state: "blocked",
    priority: "P1 / 待 Q1",
    imp: 82,
    urg: 56,
    conclusion: "成本提示成立，但展示密度未定",
    demand: "取消前展示成本与可免责状态",
    sources: ["KR2", "S1", "S4", "P1", "Q1", "C5", "C2"],
  },
  {
    id: "R3",
    title: "下单前确认与缓冲",
    state: "later",
    priority: "P2",
    imp: 58,
    urg: 42,
    conclusion: "犹豫型取消先不扩大惩罚",
    demand: "多人/用券场景确认或短时缓冲",
    sources: ["KR3", "S3", "S4", "P3", "Q3", "C2"],
  },
];

const METHOD_TABS = [
  { id: "requirement", label: "需求：重要性 × 紧急性", active: true },
  { id: "question", label: "疑问：风险 × 验证成本" },
  { id: "constraint", label: "NG：硬度 × 可协商" },
  { id: "goal", label: "目标：置信度 × 依赖" },
];

const SHARED_SOURCES = [
  { id: "C2", title: "VIP 保留无门槛取消", binds: ["R1", "R3"], kind: "constraint" },
  { id: "S4", title: "优惠券冲动下单", binds: ["R1", "R3"], kind: "scenario" },
  { id: "Q1", title: "目标用户是否含羊毛党", binds: ["R1"], kind: "question" },
];

function cardXPos(urg) { return `${Math.max(22, Math.min(78, urg))}%`; }
function cardYPos(imp) { return `${Math.max(18, Math.min(76, 100 - imp))}%`; }

function sourceTone(id) {
  if (id.startsWith("O") || id.startsWith("KR")) return "anchor";
  if (id.startsWith("S")) return "scenario";
  if (id.startsWith("P")) return "problem";
  if (id.startsWith("Q")) return "question";
  if (id.startsWith("C")) return "constraint";
  return "requirement";
}

function SourcePill({ id }) {
  return <span className={`dc-src-pill ${sourceTone(id)}`}>{id}</span>;
}

function DemandMatrixCard({ item }) {
  return (
    <div className={`dc-demand-card ${item.state}`}
         style={{ left: cardXPos(item.urg), top: cardYPos(item.imp) }}>
      <div className="dc-demand-head">
        <span>{item.id}</span>
        <b>{item.priority}</b>
      </div>
      <h4>{item.title}</h4>
      <p>{item.conclusion}</p>
      <div className="dc-source-row">
        {item.sources.slice(0, 5).map((source) => <SourcePill key={source} id={source}/>)}
        {item.sources.length > 5 && <span className="dc-src-more">+{item.sources.length - 5}</span>}
      </div>
    </div>
  );
}

function DemandBundle({ item }) {
  return (
    <div className={`dc-bundle ${item.state}`}>
      <div className="dc-bundle-top">
        <span className="dc-bundle-id">{item.id}</span>
        <span className="dc-bundle-priority">{item.priority}</span>
      </div>
      <h5>{item.title}</h5>
      <p>{item.demand}</p>
      <div className="dc-bundle-sources">
        {item.sources.map((source) => <SourcePill key={`${item.id}-${source}`} id={source}/>)}
        <button className="dc-add-source"><Icon name="plus" size={9}/>来源</button>
      </div>
    </div>
  );
}

function DecideScreen() {
  return (
    <div className="dc">
      <div className="dc-toolbar">
        <div className="left">
          <span className="kicker mono">REVIEW METHOD</span>
          <div className="axis-toggle wide">
            {METHOD_TABS.map(tab => <button key={tab.id} className={tab.active ? "on" : ""}>{tab.label}</button>)}
          </div>
        </div>
        <div className="right">
          <span className="lane-chip scenario"><i/>场景来源</span>
          <span className="lane-chip constraint"><i/>共享约束</span>
          <span className="lane-chip question"><i/>待证疑问</span>
          <span className="lane-chip requirement"><i/>生成需求</span>
          <button className="btn btn-sm"><Icon name="sparkle" size={11}/> 换一套象限</button>
          <button className="btn btn-sm primary"><Icon name="check" size={11} strokeWidth={2.25}/> 锁定合同</button>
        </div>
      </div>

      <div className="dc-plot dc-with-bundles">
        <div className="dc-matrix-wrap">
          <div className="dc-axis-tick t-high">↑ 高重要</div>
          <div className="dc-axis-tick t-low">低重要</div>
          <div className="dc-axis-tick t-yes">→ 紧急</div>
          <div className="dc-axis-tick t-no">可后置</div>
          <div className="dc-axis dc-axis-y">IMPORTANCE · 重要性</div>
          <div className="dc-axis dc-axis-x">URGENCY · 紧急性</div>

          <div className="dc-plot-frame">
            <div className="dc-quad tl">
              <strong>SCHEDULE</strong>
              重要 · 可后置
              <small>排期但不抢 P0</small>
            </div>
            <div className="dc-quad tr">
              <strong>FORM DEMAND</strong>
              重要 · 紧急
              <small>进入需求草案</small>
            </div>
            <div className="dc-quad bl">
              <strong>PARK</strong>
              低重要 · 可后置
              <small>保留证据即可</small>
            </div>
            <div className="dc-quad br">
              <strong>SMALL FIX</strong>
              低重要 · 紧急
              <small>作为补充规则</small>
            </div>

            {DEMAND_DECISIONS.map((item) => <DemandMatrixCard key={item.id} item={item}/>)}

            <button className="dc-add-demand" style={{ left: "70%", top: "48%" }}>
              <Icon name="plus" size={10}/>补一个需求候选
            </button>

            <div className="dc-method-note">
              <div className="tag">当前标签方法</div>
              <p><strong>需求标签</strong> 只复核 02 的输出；场景、疑问、约束仍作为来源挂在需求下，而不是在这里重新分析。</p>
            </div>
          </div>
        </div>

        <div className="dc-bundle-panel">
          <div className="dc-bundle-panel-head">
            <div>
              <div className="tag">DEMAND BUNDLES</div>
              <h4>复核生成需求</h4>
            </div>
            <button className="btn btn-sm primary"><Icon name="plus" size={10}/> 补需求</button>
          </div>

          <div className="dc-bundle-list">
            {DEMAND_DECISIONS.map((item) => <DemandBundle key={`bundle-${item.id}`} item={item}/>)}
          </div>

          <div className="dc-shared-box">
            <div className="tag">SHARED SOURCES</div>
            {SHARED_SOURCES.map((item) => (
              <div className="dc-shared-row" key={item.id}>
                <SourcePill id={item.id}/>
                <div>
                  <strong>{item.title}</strong>
                  <span>影响 {item.binds.join(" / ")}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dc-conflicts dc-outputs">
        <div className="dc-conflicts-head">
          <h4><div className="ico"><Icon name="rule" size={11}/></div>02 输出 → 交付合同</h4>
          <p>每条需求都显示来源链；评审只决定锁定、候选或退回 02 补证据。</p>
        </div>

        {DEMAND_DECISIONS.map((item, index) => (
          <div key={`out-${item.id}`} className={`dc-output-card ${item.state}`}>
            <div className="head">
              <div className="tag"><Icon name={item.state === "ready" ? "check" : item.state === "blocked" ? "warn" : "question"} size={10}/> CONCLUSION #{index + 1}</div>
              <div className="kicker mono">FROM {item.sources.length} SOURCES</div>
            </div>
            <h5>{item.conclusion}</h5>
            <p>{item.sources.join(" / ")} 共同支撑；若来源不足，退回 02 继续归纳。</p>
            <div className="output-line"><span>需求</span>{item.id} · {item.demand} · {item.priority}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DecideCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>推理画布</h3>
            <div className="meta">当前：输出复核方法</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text"><strong>复核 02 输出</strong> · 3 个需求候选</div>
      </div>

      <div className="copilot-body">
        <div className="dc-queue-item">
          <div className="top">
            <span className="tag">R2 · 生成需求</span>
            <span className="imp hi">P0</span>
          </div>
          <h5>取消归因细分</h5>
          <p style={{ margin: 0, fontSize: 11, color: "var(--ink-4)", lineHeight: 1.5 }}>
            来源完整：O1 / S2 / P2 / C1 / Q4。建议直接进入需求草案。
          </p>
          <div className="triage">
            <button className="confirm"><Icon name="check" size={11} strokeWidth={2.25}/>写需求</button>
            <button>加来源</button>
            <button className="ask">看关系</button>
          </div>
        </div>

        <div className="dc-queue-item">
          <div className="top">
            <span className="tag">共享来源</span>
            <span className="imp hi">C2</span>
          </div>
          <h5>VIP 约束不属于单一需求</h5>
          <p style={{ margin: 0, fontSize: 11, color: "var(--ink-4)", lineHeight: 1.5 }}>
            它同时约束 R1 与 R3，应作为共享 NG 被复用，而不是复制成两条相似约束。
          </p>
          <div className="triage">
            <button className="confirm">复用</button>
            <button className="reject">拆分</button>
            <button className="ask">问 PM</button>
          </div>
        </div>

        <div className="dc-queue-item">
          <div className="top">
            <span className="tag">新增规则</span>
            <span className="imp">ADD</span>
          </div>
          <h5>先补来源，再锁定需求</h5>
          <p style={{ margin: 0, fontSize: 11, color: "var(--ink-4)", lineHeight: 1.5 }}>
            右侧每个需求都有「+来源」，画布中部有「补一个需求候选」，避免新增入口藏起来。
          </p>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body" style={{ color: "var(--ink-3)" }}>
            <p>锁定后我会把需求合同写成：为了【目标】，在【多个场景】中，【对象】需要【能力】，因为【问题/疑问/约束来源链】。</p>
          </div>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-input">
          <Icon name="sparkle" size={14} cls="dim"/>
          <input placeholder="描述你的评审判断，Atlas 会补到需求合同..."/>
          <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
        </div>
      </div>
    </aside>
  );
}

window.DecideScreen = DecideScreen;
window.DecideCopilot = DecideCopilot;
