/* global React, Icon */

// Brainstorm is now the inference workbench: a semi-structured canvas where
// raw materials are clustered into objectives, KR / NG evidence, and demands.

const BS_COLUMNS = [
  { id: "material", label: "线索材料", add: "投放材料", x: 14, w: 116 },
  { id: "scene", label: "场景 / 卡点", add: "抽场景", x: 146, w: 124 },
  { id: "cluster", label: "模式聚类", add: "合并/拆分", x: 292, w: 126 },
  { id: "goal", label: "目标候选", add: "命名目标", x: 440, w: 118 },
  { id: "krng", label: "KR / NG", add: "补信号", x: 580, w: 110 },
  { id: "demand", label: "需求草案", add: "生成需求", x: 710, w: 98 },
];

const BS_NODE_DATA = [
  { id: "M0", col: "material", y: 124, h: 74, tone: "material", title: "大目标案由", body: "24h 内取消率持续升高，希望三周内做一版可灰度策略。" },
  { id: "M1", col: "material", y: 246, h: 70, tone: "material", title: "用户声音样本", body: "真实有事、商家拒单、优惠券冲动下单被混在一起讨论。" },
  { id: "M2", col: "material", y: 368, h: 70, tone: "material", title: "数据异常", body: "晚高峰取消占比高，但商家拒单也进入同一指标。" },
  { id: "M3", col: "material", y: 510, h: 70, tone: "material", title: "履约约束", body: "未备餐前不得收费，VIP 取消权益不能被误伤。" },

  { id: "S1", col: "scene", y: 118, h: 72, tone: "scene", title: "周末晚高峰冲动取消", body: "21:00-23:00 下单后 1h 内取消，占总取消量 63%。" },
  { id: "S2", col: "scene", y: 258, h: 72, tone: "scene", title: "商家拒单混入口径", body: "履约侧拒单被看成用户取消，导致目标判断失真。" },
  { id: "S3", col: "scene", y: 398, h: 72, tone: "scene", title: "用券 / 聚餐犹豫", body: "支付前决策未完成，支付后才暴露分歧并撤单。" },
  { id: "C1", col: "scene", y: 528, h: 62, tone: "constraint", title: "硬边界", body: "未备餐前不得收费；VIP 保留无门槛取消。" },

  { id: "G1", col: "cluster", y: 142, h: 82, tone: "cluster ready", title: "归因口径污染", body: "取消来源不清，先分 actor 与 reason，再谈惩罚。" },
  { id: "G2", col: "cluster", y: 302, h: 82, tone: "cluster", title: "取消成本不可见", body: "用户看不见履约损耗，确认页缺少行为后果提示。" },
  { id: "G3", col: "cluster", y: 480, h: 82, tone: "cluster explore", title: "决策前置不足", body: "多人决策、用券锁单、支付动作发生得太早。" },

  { id: "O1", col: "goal", y: 118, h: 86, tone: "goal ready", title: "主动取消口径可信", body: "先让目标本身可被复盘，不把非用户原因算进去。" },
  { id: "O2", col: "goal", y: 286, h: 86, tone: "goal", title: "降低冲动型取消", body: "让用户在取消前理解成本，并减少下单后反悔。" },
  { id: "O3", col: "goal", y: 466, h: 86, tone: "goal explore", title: "灰度可控交付", body: "三周内只动策略与弹窗，避免扩大到订单详情重构。" },

  { id: "K1", col: "krng", y: 114, h: 60, tone: "kr", title: "KR · 新口径可观测", body: "主动取消率、商家拒单率、新旧口径差异同时可见。" },
  { id: "N1", col: "krng", y: 206, h: 60, tone: "ng", title: "NG · 不误罚", body: "商家拒单、未备餐前取消不进入用户责任。" },
  { id: "K2", col: "krng", y: 322, h: 60, tone: "kr", title: "KR · 确认后取消下降", body: "晚高峰确认后仍取消率下降，投诉率不上升。" },
  { id: "N2", col: "krng", y: 500, h: 60, tone: "ng", title: "NG · 不扩大工程面", body: "不重写订单详情页，不改退款流程。" },

  { id: "R1", col: "demand", y: 136, h: 82, tone: "demand ready", title: "取消归因细分", body: "新增 actor / reason / is_user_responsible 字段。" },
  { id: "R2", col: "demand", y: 304, h: 86, tone: "demand", title: "成本提示与免责展示", body: "取消前展示影响、免责次数和不可收费原因。" },
  { id: "R3", col: "demand", y: 492, h: 82, tone: "demand explore", title: "下单前确认缓冲", body: "多人/用券场景加确认或短时缓冲，先作为候选。" },
];

const BS_LINKS = [
  { from: "M0", to: "S1", w: 8, tone: "material" },
  { from: "M0", to: "S2", w: 6, tone: "material" },
  { from: "M1", to: "S2", w: 8, tone: "material" },
  { from: "M1", to: "S3", w: 7, tone: "material" },
  { from: "M2", to: "S1", w: 8, tone: "material" },
  { from: "M2", to: "S2", w: 10, tone: "material" },
  { from: "M3", to: "C1", w: 8, tone: "constraint" },

  { from: "S2", to: "G1", w: 11, tone: "cluster" },
  { from: "C1", to: "G1", w: 7, tone: "constraint" },
  { from: "S1", to: "G2", w: 8, tone: "cluster" },
  { from: "S3", to: "G2", w: 5, tone: "cluster" },
  { from: "S3", to: "G3", w: 8, tone: "cluster" },
  { from: "C1", to: "G3", w: 5, tone: "constraint" },

  { from: "G1", to: "O1", w: 10, tone: "goal" },
  { from: "G2", to: "O2", w: 9, tone: "goal" },
  { from: "G3", to: "O2", w: 5, tone: "goal" },
  { from: "G3", to: "O3", w: 6, tone: "goal" },

  { from: "O1", to: "K1", w: 8, tone: "kr" },
  { from: "O1", to: "N1", w: 8, tone: "ng" },
  { from: "O2", to: "K2", w: 8, tone: "kr" },
  { from: "O3", to: "N2", w: 7, tone: "ng" },

  { from: "K1", to: "R1", w: 9, tone: "demand" },
  { from: "N1", to: "R1", w: 7, tone: "demand" },
  { from: "K2", to: "R2", w: 8, tone: "demand" },
  { from: "N1", to: "R2", w: 5, tone: "shared" },
  { from: "N2", to: "R2", w: 6, tone: "shared" },
  { from: "K2", to: "R3", w: 5, tone: "demand" },
];

const BS_OUTPUTS = [
  { id: "O", label: "目标", value: "3", hint: "2 个确认 · 1 个候选" },
  { id: "KR", label: "KR", value: "4", hint: "均有来源信号" },
  { id: "NG", label: "NG", value: "5", hint: "2 条硬边界" },
  { id: "REQ", label: "需求", value: "3", hint: "1 条可写 PRD" },
];

const BS_COLUMN_BY_ID = Object.fromEntries(BS_COLUMNS.map((column) => [column.id, column]));
const BS_NODE_BY_ID = Object.fromEntries(BS_NODE_DATA.map((node) => [node.id, node]));

function nodeBox(node) {
  const column = BS_COLUMN_BY_ID[node.col];
  return { x: column.x, y: node.y, w: column.w, h: node.h };
}

function sankeyPath(from, to) {
  const a = nodeBox(BS_NODE_BY_ID[from]);
  const b = nodeBox(BS_NODE_BY_ID[to]);
  const x1 = a.x + a.w;
  const y1 = a.y + a.h / 2;
  const x2 = b.x;
  const y2 = b.y + b.h / 2;
  const tension = Math.max(38, (x2 - x1) * 0.54);
  return `M ${x1} ${y1} C ${x1 + tension} ${y1}, ${x2 - tension} ${y2}, ${x2} ${y2}`;
}

function FlowNode({ node }) {
  const box = nodeBox(node);
  return (
    <div className={`bs-flow-node ${node.tone}`} style={{ left: box.x, top: box.y, width: box.w, minHeight: box.h }}>
      <div className="bs-node-id">{node.id}</div>
      <h4>{node.title}</h4>
      <p>{node.body}</p>
      {node.col === "goal" && <div className="bs-node-action">纳入 O 树</div>}
      {node.col === "demand" && <div className="bs-node-action">生成 02C</div>}
    </div>
  );
}

function AddSlot({ column }) {
  return (
    <button className={`bs-add-slot ${column.id}`} style={{ left: column.x, top: 88, width: column.w }}>
      <Icon name="plus" size={10}/>{column.add}
    </button>
  );
}

function BrainstormScreen() {
  return (
    <div className="bs">
      <div className="bs-bar">
        <div className="bs-bar-left">
          <span className="kicker mono">INFERENCE</span>
          <span className="lane-chip material"><i/>材料<span className="count">4</span></span>
          <span className="lane-chip scene"><i/>场景/卡点<span className="count">4</span></span>
          <span className="lane-chip cluster"><i/>聚类<span className="count">3</span></span>
          <span className="lane-chip goal"><i/>目标<span className="count">3</span></span>
          <span className="lane-chip kr"><i/>KR<span className="count">2</span></span>
          <span className="lane-chip ng"><i/>NG<span className="count">2</span></span>
          <span className="lane-chip demand"><i/>需求<span className="count">3</span></span>
        </div>
        <div className="bs-bar-right">
          <button className="btn btn-sm ghost"><Icon name="layers" size={12}/> 关系层</button>
          <button className="btn btn-sm ghost"><Icon name="sparkle" size={12}/> 建议聚类</button>
          <button className="btn primary btn-sm"><Icon name="plus" size={12}/> 新增模块<span className="kbd">N</span></button>
        </div>
      </div>

      <div className="bs-canvas">
        <div className="bs-goal-pin">
          <div className="icn"><Icon name="flag" size={11}/></div>
          <div className="txt">
            来自 01 的大目标 · <strong>降低 24h 内取消订单占比</strong>
            <span> · 先归纳，再生成 OKR / 需求 / 边界</span>
          </div>
          <span className="pill iris"><span className="dot"/>材料 → 结构</span>
        </div>

        {BS_COLUMNS.map((column) => (
          <div key={column.id} className={`bs-band ${column.id}`} style={{ left: column.x - 10, width: column.w + 20 }}/>
        ))}

        {BS_COLUMNS.map((column) => (
          <div key={`L-${column.id}`} className={`bs-lane ${column.id}`} style={{ left: column.x, top: 58, width: column.w - 18 }}>
            <i/>{column.label}
          </div>
        ))}

        {BS_COLUMNS.map((column) => <AddSlot key={`A-${column.id}`} column={column}/>)}

        <svg className="bs-sankey-svg" viewBox="0 0 824 680" preserveAspectRatio="none">
          {BS_LINKS.map((link, i) => (
            <path key={`${link.from}-${link.to}-${i}`}
                  className={`bs-flow-link ${link.tone}`}
                  d={sankeyPath(link.from, link.to)}
                  strokeWidth={link.w}
                  fill="none"/>
          ))}
        </svg>

        {BS_NODE_DATA.map((node) => <FlowNode key={node.id} node={node}/>)}

        <div className="bs-output-dock">
          {BS_OUTPUTS.map((item) => (
            <div key={item.id} className="bs-output-pill">
              <span>{item.id}</span>
              <strong>{item.value}</strong>
              <em>{item.label}</em>
              <small>{item.hint}</small>
            </div>
          ))}
          <button className="bs-output-open"><Icon name="arrow" size={11}/> 打开生成结果</button>
        </div>

        <div className="bs-rule-card">
          <div className="bs-rule-title"><Icon name="rule" size={12}/> 工作台规则</div>
          <p>用户先丢材料、聚类、命名目标；系统再把目标、KR、NG、需求自动编成可追溯结构。目标树是输出，不是入口。</p>
        </div>

        <div className="bs-minimap">
          <div className="mm-title">MAP · 侦探面板</div>
          <div className="mm-canvas">
            <div className="mm-thread ready" style={{ top: "20%" }}/>
            <div className="mm-thread blocked" style={{ top: "43%" }}/>
            <div className="mm-thread explore" style={{ top: "66%" }}/>
            <div className="mm-view" style={{ left: "4%", top: "8%", width: "92%", height: "84%" }}/>
          </div>
        </div>
      </div>
    </div>
  );
}

const OUTPUT_TREE = [
  {
    idx: "O1",
    text: "让取消率目标变得可信",
    source: "G1",
    krs: ["主动取消率按 actor / reason 分层可观测", "新旧口径差异在看板中可对照"],
    ngs: ["商家拒单不进入用户责任", "未备餐前不得收费"],
    children: [
      {
        idx: "O1.1",
        text: "取消归因细分",
        source: "R1",
        krs: ["接口返回 actor / reason / is_user_responsible"],
        ngs: ["不改订单关闭时序"],
        children: [],
      },
    ],
  },
  {
    idx: "O2",
    text: "降低冲动型取消",
    source: "G2",
    krs: ["晚高峰确认后仍取消率下降", "投诉率不高于当前基线"],
    ngs: ["不一刀切收费", "VIP 权益不被覆盖"],
    children: [
      {
        idx: "O2.1",
        text: "取消成本提示与免责展示",
        source: "R2",
        krs: ["取消确认页展示成本与免责状态"],
        ngs: ["不重写订单详情页"],
        children: [],
      },
    ],
  },
];

const GENERATED_REQUIREMENTS = [
  {
    id: "R1",
    title: "取消归因细分",
    state: "ready",
    sources: ["M2", "S2", "G1", "O1", "K1", "N1"],
    body: "新增 actor / reason / is_user_responsible 字段，拆开用户主动取消、商家拒单、系统超时。",
  },
  {
    id: "R2",
    title: "成本提示与免责展示",
    state: "draft",
    sources: ["S1", "G2", "O2", "K2", "N1", "N2"],
    body: "取消前展示履约影响、免责次数和不可收费原因，避免误伤真实有事用户。",
  },
  {
    id: "R3",
    title: "下单前确认缓冲",
    state: "candidate",
    sources: ["S3", "G3", "O2", "K2"],
    body: "多人/用券场景增加确认或短时缓冲，当前只作为候选，不进入本期 P0。",
  },
];

function OutputTreeNode({ node }) {
  return (
    <div className="go-node">
      <div className="go-card">
        <div className="go-head">
          <span>{node.idx}</span>
          <b>FROM {node.source}</b>
        </div>
        <h4>{node.text}</h4>
        <div className="go-lists">
          {node.krs.map((item) => <p key={item}><strong>KR</strong>{item}</p>)}
          {node.ngs.map((item) => <p key={item} className="ng"><strong>NG</strong>{item}</p>)}
        </div>
      </div>
      {node.children.length > 0 && (
        <div className="go-children">
          {node.children.map((child) => <OutputTreeNode key={child.idx} node={child}/>)}
        </div>
      )}
    </div>
  );
}

function GeneratedOutputScreen() {
  return (
    <div className="go">
      <div className="go-strip">
        <div>
          <span className="kicker mono">GENERATED FROM 02</span>
          <h3>自动生成结果视图</h3>
          <p>这里只读 02 的关系链：目标树、KR、NG、需求全部带来源，不作为主流程手填入口。</p>
        </div>
        <div className="go-strip-actions">
          <button className="btn btn-sm ghost"><Icon name="link" size={11}/> 回到画布</button>
          <button className="btn btn-sm"><Icon name="download" size={11}/> 导出 OKR</button>
          <button className="btn btn-sm primary"><Icon name="check" size={11} strokeWidth={2.25}/> 锁定输出</button>
        </div>
      </div>

      <div className="go-layout">
        <main className="go-tree-panel">
          <div className="go-panel-head">
            <div>
              <div className="tag">OBJECTIVE TREE</div>
              <h4>O 树由归纳结果自动形成</h4>
            </div>
            <span className="mono">2 ROOT · 4 O · 5 KR · 6 NG</span>
          </div>
          <div className="go-tree">
            {OUTPUT_TREE.map((node) => <OutputTreeNode key={node.idx} node={node}/>)}
          </div>
        </main>

        <aside className="go-output-panel">
          <section className="go-pack">
            <div className="tag">OUTPUT PACKAGE</div>
            <div className="go-pack-grid">
              <div><strong>3</strong><span>需求</span></div>
              <div><strong>5</strong><span>KR</span></div>
              <div><strong>6</strong><span>NG</span></div>
              <div><strong>2</strong><span>待验证</span></div>
            </div>
          </section>

          <section className="go-req-list">
            <div className="go-section-head">
              <h4>需求草案</h4>
              <button className="btn btn-sm primary"><Icon name="page" size={10}/> 生成 PRD</button>
            </div>
            {GENERATED_REQUIREMENTS.map((item) => (
              <div key={item.id} className={`go-req ${item.state}`}>
                <div className="go-req-top">
                  <span>{item.id}</span>
                  <b>{item.state}</b>
                </div>
                <h5>{item.title}</h5>
                <p>{item.body}</p>
                <div className="go-src-row">
                  {item.sources.map((source) => <em key={source}>{source}</em>)}
                </div>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}

function BrainstormCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>Atlas · Copilot</h3>
            <div className="meta">正在归纳关系</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text">在 <strong>归纳工作台</strong> · 30 条关系 · 4 类输出</div>
      </div>

      <div className="copilot-body">
        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>我把 02 改成了 <strong style={{ color: "var(--ink-1)" }}>线索材料 → 模式聚类 → 目标候选 → KR/NG → 需求草案</strong>。用户不需要先拆小目标，先整理事实就够了。</p>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">O1 是强结论</div>
                <div className="sug-tag">CONFIDENT</div>
              </div>
              <div className="sug-body">S2 / C1 / G1 同时指向“先拆归因口径”。建议自动生成 O1 与 R1，并把商家拒单挂到 NG。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">纳入输出</button>
                <button className="btn btn-sm">继续观察</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">R3 只作为候选</div>
                <div className="sug-tag">WEAK</div>
              </div>
              <div className="sug-body">“下单前确认缓冲”有场景来源，但缺少工程边界与数据验证。先留在候选需求，不进 P0。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">标为候选</button>
                <button className="btn btn-sm">补证据</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body" style={{ color: "var(--ink-3)" }}>
            <p>打开生成结果后，可以看到 OKR 树、KR、NG、需求四类产物都能反查来源链。这样体面一些，也不至于把推理过程藏掉。</p>
          </div>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-quickrow">
          <button className="quick">建议聚类</button>
          <button className="quick">找弱结论</button>
          <button className="quick">打开结果</button>
        </div>
        <div className="copilot-input">
          <Icon name="sparkle" size={14} cls="dim"/>
          <input placeholder="描述一个场景或约束，Atlas 会帮你归到链路里..."/>
          <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
        </div>
      </div>
    </aside>
  );
}

function GeneratedOutputCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>输出检查助手</h3>
            <div className="meta">从 02 生成</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text"><strong>生成视图</strong> · OKR / KR / NG / 需求</div>
      </div>

      <div className="copilot-body">
        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>这是派生视图，不是主流程。用户可以锁定、回退到 02 改来源，或者打开某条需求进入 02C 写 PRD。</p>
          </div>
        </div>
        <div className="dc-queue-item">
          <div className="top">
            <span className="tag">可直接写 PRD</span>
            <span className="imp hi">R1</span>
          </div>
          <h5>取消归因细分</h5>
          <p style={{ margin: 0, fontSize: 11, color: "var(--ink-4)", lineHeight: 1.5 }}>
            来源链完整：M2 / S2 / G1 / O1 / K1 / N1。建议进入 02C 继续写需求。
          </p>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-input">
          <Icon name="sparkle" size={14} cls="dim"/>
          <input placeholder="检查某个目标或需求的来源链..."/>
          <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
        </div>
      </div>
    </aside>
  );
}

window.BrainstormScreen = BrainstormScreen;
window.BrainstormCopilot = BrainstormCopilot;
window.GeneratedOutputScreen = GeneratedOutputScreen;
window.GeneratedOutputCopilot = GeneratedOutputCopilot;
