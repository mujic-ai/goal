/* global React */

// ─────────────────────────────────────────────────────────────
// Icons. Hand-rolled minimal set. 24-grid, 1.75 stroke.
// ─────────────────────────────────────────────────────────────
const I = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/></>,
  cmd: <path d="M8 4h8a4 4 0 0 1 0 8H8a4 4 0 0 0 0 8h8a4 4 0 0 0 4-4V8a4 4 0 0 0-4-4H8a4 4 0 0 0 0 8h8"/>,
  sparkle: <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>,
  check: <path d="M5 12.5L9.5 17 19 7.5"/>,
  x: <path d="M6 6l12 12M18 6L6 18"/>,
  dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  chevR: <path d="M9 6l6 6-6 6"/>,
  chevD: <path d="M6 9l6 6 6-6"/>,
  chevL: <path d="M15 6l-6 6 6 6"/>,
  edit: <path d="M14.5 4.5l5 5M4 20h4l11-11-4-4L4 16v4z"/>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></>,
  share: <><path d="M12 16V4M8 8l4-4 4 4"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></>,
  download: <><path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/></>,
  send: <path d="M21 3L3 10.5l7 2.5 2.5 7L21 3z"/>,
  warn: <><path d="M12 8v5M12 17h.01"/><path d="M10.3 3.6L2.5 17a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0z"/></>,
  zap: <path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z"/>,
  map: <><path d="M9 4v16M15 6v16"/><path d="M3 6l6-2 6 2 6-2v16l-6 2-6-2-6 2z"/></>,
  flag: <><path d="M4 21V5M4 5l8-3v12L4 17"/></>,
  layers: <><path d="M12 3l9 4-9 4-9-4z"/><path d="M3 12l9 4 9-4M3 17l9 4 9-4"/></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1-1"/></>,
  filter: <path d="M3 5h18l-7 9v6l-4-2v-4z"/>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  table: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/></>,
  api: <><path d="M6 3l-3 3 3 3M18 3l3 3-3 3M14 4l-4 16"/></>,
  bolt: <path d="M13 3L4 14h6l-1 7 10-12h-7z"/>,
  rule: <><path d="M3 6h14M3 12h11M3 18h17"/><circle cx="20" cy="6" r="1.5"/><circle cx="17" cy="12" r="1.5"/></>,
  page: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></>,
  doc: <><path d="M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z"/><path d="M13 3v6h6"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/></>,
  question: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 1-1 1.7"/><path d="M12 17h.01"/></>,
  scenario: <><path d="M3 12c3-5 6-7 9-7s6 2 9 7"/><path d="M3 12c3 5 6 7 9 7s6-2 9-7"/><circle cx="12" cy="12" r="2"/></>,
  constraint: <><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 4v16M4 8h16"/></>,
  decision: <path d="M12 3l9 9-9 9-9-9z"/>,
  diamond: <path d="M12 2l10 10-10 10L2 12z"/>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></>,
  github: <><path d="M9 18c-3 1-3-2-5-2"/><path d="M15 21v-3a3 3 0 0 0-1-2.3c3-.3 6-1.5 6-7a5.5 5.5 0 0 0-1.5-3.8 5 5 0 0 0-.1-3.8s-1.2-.4-3.9 1.5a13 13 0 0 0-7 0C4.7 1.7 3.5 2.1 3.5 2.1a5 5 0 0 0-.1 3.8A5.5 5.5 0 0 0 2 9.8c0 5.4 3 6.6 6 7A3 3 0 0 0 7 19v3"/></>,
  sliders: <><path d="M4 21V14M4 10V3M12 21V12M12 8V3M20 21V16M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/></>,
  brain: <><path d="M9 4a3 3 0 0 0-3 3v.5a3 3 0 0 0-2 5v.5a3 3 0 0 0 2 5V19a3 3 0 0 0 3 3"/><path d="M15 4a3 3 0 0 1 3 3v.5a3 3 0 0 1 2 5v.5a3 3 0 0 1-2 5V19a3 3 0 0 1-3 3"/><path d="M12 4v18"/></>,
  ship: <><path d="M3 16l9 5 9-5"/><path d="M3 12l9 5 9-5"/><path d="M3 8l9-5 9 5-9 5z"/></>,
};

function Icon({ name, size = 14, cls = "", strokeWidth = 1.75 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
         strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={cls}>
      {I[name]}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
// Stages metadata — six in total. We drive the timeline + topbar from this.
// ─────────────────────────────────────────────────────────────
const STAGES = [
  { id: "frame",      no: "01", short: "FRAME",     name: "立目标",   en: "Frame",      progress: 100, cards: 2,  blocked: 0 },
  { id: "brainstorm", no: "02", short: "INFER",     name: "归纳工作台", en: "Inference",  progress: 100, cards: 30, blocked: 0 },
  { id: "decide",     no: "03", short: "REVIEW",    name: "评审锁定", en: "Review",     progress: 100, cards: 18, blocked: 0 },
  { id: "architect",  no: "04", short: "DESIGN",    name: "画结构",   en: "Architect",  progress: 74,  cards: 14, blocked: 0 },
  { id: "storyboard", no: "05", short: "FLOW",      name: "串动线",   en: "Storyboard", progress: 56,  cards: 15, blocked: 1 },
  { id: "handoff",    no: "06", short: "SHIP",      name: "交付",     en: "Handoff",    progress: 24,  cards: 4,  blocked: 0 },
];

// ─────────────────────────────────────────────────────────────
// Sidebar (left) — project switcher + timeline of stages.
// ─────────────────────────────────────────────────────────────
function Sidebar({ activeStage = "brainstorm", project = "Reservation v2 — late-cancel policy" }) {
  return (
    <aside className="rail">
      <div className="rail-head">
        <div className="brand-mark">A</div>
        <div>
          <div className="brand-name">Atlas</div>
          <div className="brand-sub">Clarify · Hand off</div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
            <Icon name="search" size={14}/>
          </button>
        </div>
      </div>

      <div className="rail-project">
        <div className="lbl">Project</div>
        <div className="proj">
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{project}</span>
          <span className="chev"><Icon name="chevD" size={12}/></span>
        </div>
      </div>

      <nav className="rail-stages">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 10px 10px" }}>
          <span className="kicker">Stages</span>
          <span className="mono" style={{ fontSize: 10, color: "var(--ink-4)" }}>6 · LINEAR</span>
        </div>
        {STAGES.map((s, i) => {
          const isActive = s.id === activeStage;
          const isDone = s.progress === 100;
          const reached = STAGES.findIndex(x => x.id === activeStage);
          const before = i < reached;
          return (
            <div key={s.id} className={`stage-item ${isActive ? "active" : ""} ${(isDone || before) ? "done" : ""}`}>
              <div className="stage-node">{isDone || before ? <Icon name="check" size={13} strokeWidth={2.25}/> : s.no}</div>
              <div className="stage-meta">
                <div className="stage-name">{s.name}</div>
                <div className="stage-kicker">{s.short}</div>
              </div>
              <div className={`stage-progress ${s.blocked > 0 ? "warn" : ""}`}>
                {s.blocked > 0 ? `${s.blocked}!` : `${s.progress}%`}
              </div>
            </div>
          );
        })}

        <div style={{ height: 18 }}/>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 10px 6px" }}>
          <span className="kicker">Overview</span>
        </div>
        <div className={`stage-item ${activeStage === "overview" ? "active" : ""}`}>
          <div className="stage-node" style={{ background: activeStage === "overview" ? "var(--iris)" : "transparent", borderStyle: activeStage === "overview" ? "solid" : "dashed", color: activeStage === "overview" ? "var(--bg-canvas)" : "var(--ink-3)" }}>
            <Icon name="map" size={13}/>
          </div>
          <div className="stage-meta">
            <div className="stage-name">全景图</div>
            <div className="stage-kicker">CONSTELLATION</div>
          </div>
          <div className="stage-progress mono">⌘O</div>
        </div>
      </nav>

      <div className="rail-foot">
        <div className="lbl">Auto-saved · 14:22</div>
        <div className="who">
          <div className="avatar">YT</div>
          <span>Yutian Tang</span>
          <span className="pill" style={{ marginLeft: "auto" }}>Owner</span>
        </div>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────────────────────
// Topbar — kicker + title + sub + action cluster.
// ─────────────────────────────────────────────────────────────
function Topbar({ kicker, title, sub, actions }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="topbar-title">
          <span className="step-tag">{kicker}</span>
          <h1>{title}</h1>
        </div>
        <div className="topbar-sub">{sub}</div>
      </div>
      <div className="topbar-actions">{actions}</div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────
// AI Copilot rail (right) — context-aware sidekick.
// ─────────────────────────────────────────────────────────────
function Copilot({ contextLine, messages = [], quickActions = [], inputPlaceholder = "Ask Atlas anything…" }) {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>Atlas · Copilot</h3>
            <div className="meta">CLAUDE HAIKU · STREAMING</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text">{contextLine}</div>
      </div>

      <div className="copilot-body">
        {messages.map((m, i) => m.role === "user"
          ? <div key={i} className="msg-user">{m.body}</div>
          : <div key={i} className="msg-ai">
              <div className="ai-dot"/>
              <div className="ai-body">{m.body}{m.suggestion && (
                <div className="ai-suggestion">
                  <div className="sug-head">
                    <div className="sug-title">{m.suggestion.title}</div>
                    <div className="sug-tag">{m.suggestion.tag}</div>
                  </div>
                  <div className="sug-body">{m.suggestion.body}</div>
                  <div className="sug-actions">
                    <button className="btn btn-sm primary">{m.suggestion.acceptLabel ?? "采纳"}</button>
                    <button className="btn btn-sm">忽略</button>
                  </div>
                </div>
              )}</div>
            </div>
        )}
      </div>

      <div className="copilot-foot">
        {quickActions.length > 0 && (
          <div className="copilot-quickrow">
            {quickActions.map((q, i) => <button key={i} className="quick">{q}</button>)}
          </div>
        )}
        <div className="copilot-input">
          <Icon name="sparkle" size={14} cls="dim"/>
          <input placeholder={inputPlaceholder}/>
          <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
        </div>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────────────────────
// Shell — composes the three columns. Pass `main` and override
// `sidebar`/`copilot` to swap. Default size matches DCArtboard.
// ─────────────────────────────────────────────────────────────
function Shell({ stage, kicker, title, sub, actions, main, copilot, sidebar, hideCopilot, hideSidebar }) {
  return (
    <div className="app" style={{
      gridTemplateColumns:
        `${hideSidebar ? "0" : "256px"} 1fr ${hideCopilot ? "0" : "360px"}`,
    }}>
      {!hideSidebar && (sidebar ?? <Sidebar activeStage={stage}/>)}
      <main className="main">
        <Topbar kicker={kicker} title={title} sub={sub} actions={actions}/>
        {main}
      </main>
      {!hideCopilot && (copilot ?? <Copilot
        contextLine={<>在 <strong>{title}</strong> · 我能看到这屏上的内容</>}
        messages={[]}
      />)}
    </div>
  );
}

Object.assign(window, { Icon, I, STAGES, Sidebar, Topbar, Copilot, Shell });
