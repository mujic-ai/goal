/* global React, Icon */

// Architect — design graph. Nodes are positioned manually so the
// layout reads cleanly: data (left) → logic (middle) → externals (right).

const REQUIREMENT_ANCHORS = [
  {
    id: "REQ-1",
    title: "晚高峰冲动取消要被拦一下",
    source: "O1 / S1 / S4 / P1",
    output: "D1 + D3",
  },
  {
    id: "REQ-2",
    title: "真实用户不能被误伤",
    source: "S2 / S3 / C1 / Q4",
    output: "D2 + C2",
  },
  {
    id: "REQ-3",
    title: "灰度只约束本轮最小实现",
    source: "NG1 / C3 / D4",
    output: "D4",
  },
];

const NODES = [
  // x, y, w=220, h auto
  { id: "tbl-orders",   kind: "table",   x:  20, y: 120, title: "orders",
    desc: "存订单和取消状态。", req: "REQ-1", from: "C1",
    fields: [["id", "bigint"], ["status", "enum"], ["cancel_at", "datetime"], ["cancel_fee", "decimal"]] },
  { id: "tbl-events",   kind: "table",   x:  20, y: 410, title: "cancellation_events",
    desc: "记录每次取消的快照，用于审计。", req: "REQ-3", from: "D4",
    fields: [["order_id", "fk"], ["reason", "varchar"], ["fee_charged", "decimal"], ["actor", "enum"]] },

  { id: "svc-cancel",   kind: "service", x: 290, y: 100, title: "CancellationService",
    desc: "编排取消流程：校验 → 计费 → 落库 → 发事件。", req: "REQ-1", from: "D1",
    fields: [["validate()"], ["execute()"], ["preview()"]] },
  { id: "svc-fee",      kind: "service", x: 290, y: 290, title: "FeeCalculator",
    desc: "按规则算出本次取消应收。", req: "REQ-1", from: "D1",
    fields: [["estimate(order, now)"], ["graduated[]"]] },
  { id: "rule-fee",     kind: "rule",    x: 290, y: 470, title: "FeeRule",
    desc: "分级惩罚规则、VIP 豁免、首次免罚。", req: "REQ-2", from: "D1+D2+C2",
    fields: [["when within 1h"], ["then graduated"], ["except VIP"]] },

  { id: "api-cancel",   kind: "api",     x: 580, y: 100, title: "POST /orders/:id/cancel",
    desc: "对客户端公开的取消接口。", req: "REQ-1", from: "D1",
    fields: [["body: reason?"], ["returns: {fee, summary}"]] },
  { id: "api-preview",  kind: "api",     x: 580, y: 270, title: "POST /orders/:id/cancel-preview",
    desc: "弹窗预算费用调用。", req: "REQ-1", from: "D3",
    fields: [["body: nothing"], ["returns: {fee_cents, remain_free}"]] },
  { id: "evt-cancel",   kind: "event",   x: 580, y: 460, title: "OrderCancelled",
    desc: "对数仓/风控/客服广播。", req: "REQ-3", from: "D4",
    fields: [["actor"], ["fee_charged"], ["at"]] },
];

// width/height for SVG path math
const NW = 220;
function nodeRect(id) {
  const n = NODES.find(n => n.id === id);
  // estimate height from #fields
  const h = 84 + Math.min(n.fields.length, 4) * 17 + 26;
  return { x: n.x, y: n.y, w: NW, h };
}

const EDGES = [
  { from: "tbl-orders",  to: "svc-cancel",  label: "reads/writes", side: ["r", "l"] },
  { from: "svc-cancel",  to: "svc-fee",     label: "calls",        side: ["b", "t"] },
  { from: "svc-cancel",  to: "api-cancel",  label: "exposes",      side: ["r", "l"] },
  { from: "svc-fee",     to: "api-preview", label: "exposes",      side: ["r", "l"] },
  { from: "rule-fee",    to: "svc-fee",     label: "validates",    side: ["t", "b"] },
  { from: "svc-cancel",  to: "evt-cancel",  label: "emits",        side: ["b", "l"] },
  { from: "tbl-events",  to: "svc-cancel",  label: "appends",      side: ["r", "l"] },
];

function edgeColor(from, to) {
  const fromKind = NODES.find(n => n.id === from)?.kind;
  if (fromKind === "rule")  return "oklch(0.78 0.13 145)";
  if (fromKind === "table") return "oklch(0.74 0.13 220)";
  return "oklch(0.62 0.05 264)";
}

function port({ x, y, w, h }, side) {
  if (side === "l") return { x: x,         y: y + h/2 };
  if (side === "r") return { x: x + w,     y: y + h/2 };
  if (side === "t") return { x: x + w/2,   y: y };
  if (side === "b") return { x: x + w/2,   y: y + h };
}

function ArchitectScreen() {
  return (
    <div className="ar">
      <div className="ar-toolbar">
        <div className="palette">
          <span className="kicker mono">PALETTE</span>
          <span className="chip table"><Icon name="table" size={11}/> Table</span>
          <span className="chip service"><Icon name="layers" size={11}/> Service</span>
          <span className="chip api"><Icon name="api" size={11}/> API</span>
          <span className="chip event"><Icon name="bolt" size={11}/> Event</span>
          <span className="chip rule"><Icon name="rule" size={11}/> Rule</span>
          <span style={{ width: 1, height: 22, background: "var(--line-soft)", margin: "0 6px" }}/>
          <button className="btn btn-sm">
            <Icon name="sparkle" size={11}/> 从需求合同生成
          </button>
        </div>
        <div className="row gap-2">
          <button className="btn btn-sm ghost"><Icon name="link" size={11}/> 关系连接</button>
          <button className="btn btn-sm"><Icon name="grid" size={11}/> 自动布局</button>
          <button className="btn btn-sm primary"><Icon name="arrow" size={13}/> 进入 05</button>
        </div>
      </div>

      <div className="ar-canvas">
        {/* Requirement anchor bar: every structure object must bind back to a demand bundle */}
        <div className="ar-trace-bar">
          <span className="lbl">REQ ANCHORS</span>
          {REQUIREMENT_ANCHORS.map(anchor => (
            <span key={anchor.id} className="req">
              <span className="id">{anchor.id}</span>
              <span className="copy">{anchor.title}</span>
              <span className="out">{anchor.output}</span>
            </span>
          ))}
          <span style={{ flex: 1 }}/>
          <span className="kicker mono">8 / 8 结构对象已绑定</span>
        </div>

        {/* Edges */}
        <svg className="ar-svg" viewBox="0 0 824 760" preserveAspectRatio="none">
          <defs>
            <marker id="arrR" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 8 4 L 0 8 Z" fill="currentColor"/>
            </marker>
          </defs>
          {EDGES.map(e => {
            const a = nodeRect(e.from), b = nodeRect(e.to);
            const p1 = port(a, e.side[0]);
            const p2 = port(b, e.side[1]);
            const c1 = e.side[0] === "r" ? { x: p1.x + 50, y: p1.y } : { x: p1.x, y: p1.y + 50 };
            const c2 = e.side[1] === "l" ? { x: p2.x - 50, y: p2.y } : { x: p2.x, y: p2.y - 50 };
            const col = edgeColor(e.from, e.to);
            return (
              <g key={`${e.from}-${e.to}`} style={{ color: col }}>
                <path d={`M ${p1.x} ${p1.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`}
                      stroke={col} strokeWidth="1.5" fill="none" markerEnd="url(#arrR)"/>
              </g>
            );
          })}
        </svg>

        {/* Edge labels positioned at midpoints */}
        {EDGES.map(e => {
          const a = nodeRect(e.from), b = nodeRect(e.to);
          const p1 = port(a, e.side[0]);
          const p2 = port(b, e.side[1]);
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          return (
            <span key={`${e.from}-${e.to}-l`} className="ar-edge-label" style={{ left: mx, top: my }}>
              {e.label}
            </span>
          );
        })}

        {/* Nodes */}
        {NODES.map(n => (
          <div key={n.id} className={`ar-node ${n.kind} ${n.id === "svc-cancel" ? "selected" : ""}`}
               style={{ left: n.x, top: n.y, width: NW }}>
            <div className="nhead">
              <div className="left">
                <div className="ico">
                  <Icon name={n.kind === "table" ? "table" : n.kind === "service" ? "layers" : n.kind === "api" ? "api" : n.kind === "event" ? "bolt" : "rule"}
                        size={10}/>
                </div>
                {n.kind}
              </div>
              <span>{n.id.slice(-4)}</span>
            </div>
            <div className="nbody">
              <h4>{n.title}</h4>
              <p className="desc">{n.desc}</p>
              <div className="fields">
                {n.fields.slice(0, 4).map((f, i) => (
                  <div key={i}>
                    <span>{f[0]}</span>
                    {f[1] && <span className="ftype">{f[1]}</span>}
                  </div>
                ))}
              </div>
              <div className={`trace ${!n.req ? "missing" : ""}`}>
                {n.req
                  ? <>BOUND · <span className="from req-id">{n.req}</span><span className="from decision-id">{n.from}</span></>
                  : <>未连回需求合同</>
                }
              </div>
            </div>
          </div>
        ))}

        {/* Zoom controls */}
        <div className="ar-floating zoom">
          <button className="ar-fab"><Icon name="x" size={11}/></button>
          <button className="ar-fab"><span className="zoom-val">82%</span></button>
          <button className="ar-fab"><Icon name="plus" size={11}/></button>
        </div>
        <div className="ar-floating layers">
          <button className="ar-fab on"><Icon name="link" size={11}/> 显示关系</button>
          <button className="ar-fab"><Icon name="filter" size={11}/> 按层</button>
        </div>
      </div>
    </div>
  );
}

function ArchitectCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>Atlas · Copilot</h3>
            <div className="meta">CLAUDE HAIKU · 看着图</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text">在 <strong>画结构</strong> · 8 节点 · 全部绑定需求合同</div>
      </div>

      <div className="copilot-body">
        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>我根据 02b/03 锁定的需求合同自动建好了一版骨架。现在每个结构对象都先绑定需求合同，再落到具体决策：</p>
            <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 12, color: "var(--ink-3)" }}>
              <li>REQ-1 → CancellationService + cancel-preview + cancel</li>
              <li>REQ-2 → FeeRule 的首次免罚 / VIP 例外</li>
              <li>REQ-3 → cancellation_events + OrderCancelled</li>
            </ul>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">REQ-1 已覆盖前后端</div>
                <div className="sug-tag">TRACE</div>
              </div>
              <div className="sug-body">D3（弹窗露出剩余次数）已经落到 <strong style={{ color: "var(--ink-1)" }}>POST /orders/:id/cancel-preview</strong>；05 的 R1 预览请求会引用同一个接口。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">看 05 动线</button>
                <button className="btn btn-sm">看来源束</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">REQ-2 要同步到前端状态</div>
                <div className="sug-tag">SUGGEST</div>
              </div>
              <div className="sug-body">"when first cancel in window" 属于 REQ-2 的真实用户保护，不应只写在后端规则里；05 的 VIP/免罚状态也要同源绑定。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">同步到动线</button>
                <button className="btn btn-sm">只改结构</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body" style={{ color: "var(--ink-3)" }}>
            <p>结构稳定后进入 05 时，不再只接 API；会带着 REQ-1/2/3 的来源链约束一起串页面、请求和状态。</p>
          </div>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-quickrow">
          <button className="quick">从合同再生成</button>
          <button className="quick">查需求绑定</button>
          <button className="quick">列接口列表</button>
        </div>
        <div className="copilot-input">
          <Icon name="sparkle" size={14} cls="dim"/>
          <input placeholder="问问 Atlas..."/>
          <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
        </div>
      </div>
    </aside>
  );
}

window.ArchitectScreen = ArchitectScreen;
window.ArchitectCopilot = ArchitectCopilot;
