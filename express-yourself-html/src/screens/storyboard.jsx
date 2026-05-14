/* global React, Icon */

// Storyboard — product-view page flow.
// The selected page is shown both on the canvas and as a chat context badge.

function MiniOrderDetail() {
  return (
    <div className="mui-mini">
      <div className="mui-bar"><div className="dot"/><div className="ttl">订单详情</div></div>
      <div className="mui-card">
        <div className="mui-row long"/>
        <div className="mui-row med"/>
        <div className="mui-tag">商家备餐前 · 可取消</div>
      </div>
      <div className="mui-spacer"/>
      <div className="mui-cta danger">取消订单</div>
    </div>
  );
}

function MiniCancelRule() {
  return (
    <div className="mui-mini">
      <div className="mui-bar"><div className="dot"/><div className="ttl">取消规则</div></div>
      <div className="mui-card emphasis">
        <div className="mui-row med"/>
        <div className="mui-fee">
          <span>本次成本</span>
          <strong>¥3</strong>
        </div>
        <div className="mui-note">VIP 免罚 · 商家锁单禁用</div>
      </div>
      <div className="mui-spacer"/>
      <div className="mui-cta">仍要取消</div>
    </div>
  );
}

function MiniSubmitting() {
  return (
    <div className="mui-mini">
      <div className="mui-bar"><div className="dot"/><div className="ttl">处理中</div></div>
      <div className="mui-loader">
        <div className="ring"/>
        <span>正在提交取消请求</span>
      </div>
    </div>
  );
}

function MiniSuccess() {
  return (
    <div className="mui-mini">
      <div className="mui-bar"><div className="dot"/><div className="ttl">取消成功</div></div>
      <div className="mui-success compact">
        <div className="ring"><Icon name="check" size={14} strokeWidth={2.5}/></div>
        <div className="txt">已取消</div>
        <div className="sub">退款与罚金已同步</div>
      </div>
    </div>
  );
}

function MiniBlocked() {
  return (
    <div className="mui-mini blocked">
      <div className="mui-bar"><div className="dot"/><div className="ttl">取消不可用</div></div>
      <div className="mui-card">
        <div className="mui-row long"/>
        <div className="mui-note">商家已锁单，只能联系客服</div>
      </div>
      <div className="mui-spacer"/>
      <div className="mui-cta disabled">联系客服</div>
    </div>
  );
}

const FLOW_NODES = [
  {
    id: "P1",
    title: "订单详情页",
    kind: "page",
    pos: { x: 28, y: 148 },
    screen: MiniOrderDetail,
    caption: "入口页面",
    meta: "露出「取消订单」",
    req: "REQ-1",
    contract: "D1 入口",
  },
  {
    id: "A1",
    title: "点击取消订单",
    kind: "action",
    pos: { x: 226, y: 172 },
    caption: "打开规则弹层",
    meta: "button tap",
    req: "REQ-1",
    contract: "D3 触发",
  },
  {
    id: "R1",
    title: "预览罚金请求",
    kind: "request",
    pos: { x: 408, y: 72 },
    caption: "POST /orders/:id/cancel-preview",
    meta: "loading preview",
    req: "REQ-1",
    contract: "D3 · API",
  },
  {
    id: "C1",
    title: "是否可取消",
    kind: "condition",
    pos: { x: 408, y: 226 },
    caption: "merchant.locked?",
    meta: "条件分支",
    req: "REQ-2",
    contract: "C1 / C2",
  },
  {
    id: "P2",
    title: "取消规则页",
    kind: "page",
    selected: true,
    pos: { x: 594, y: 112 },
    screen: MiniCancelRule,
    caption: "展示费用与确认按钮",
    meta: "已选中",
    req: "REQ-1",
    contract: "D3 展示",
  },
  {
    id: "P2B",
    title: "不可取消态",
    kind: "branch",
    pos: { x: 594, y: 312 },
    screen: MiniBlocked,
    caption: "禁用按钮 + 客服入口",
    meta: "锁单分支",
    req: "REQ-2",
    contract: "C1 例外",
  },
  {
    id: "A2",
    title: "点击仍要取消",
    kind: "action",
    pos: { x: 780, y: 142 },
    caption: "按钮锁定",
    meta: "prevent double submit",
    req: "REQ-1",
    contract: "D1 确认",
  },
  {
    id: "R2",
    title: "提交取消请求",
    kind: "request",
    pos: { x: 780, y: 276 },
    caption: "POST /orders/:id/cancel",
    meta: "request.inflight",
    req: "REQ-1",
    contract: "D1 · API",
  },
  {
    id: "S1",
    title: "处理中态",
    kind: "state",
    pos: { x: 596, y: 472 },
    screen: MiniSubmitting,
    caption: "不可重复提交",
    meta: "cancel.status = pending",
    req: "REQ-1",
    contract: "D1 状态",
  },
  {
    id: "C2",
    title: "请求结果",
    kind: "condition",
    pos: { x: 780, y: 472 },
    caption: "success / failure",
    meta: "响应分支",
    req: "REQ-2",
    contract: "D2 / C2",
  },
  {
    id: "P3",
    title: "取消成功页",
    kind: "page",
    pos: { x: 930, y: 364 },
    screen: MiniSuccess,
    caption: "退款与罚金同步",
    meta: "order.cancelled",
    req: "REQ-3",
    contract: "D4 审计",
  },
  {
    id: "E1",
    title: "失败回落",
    kind: "state",
    pos: { x: 930, y: 520 },
    caption: "停留规则页",
    meta: "inline error",
    req: "REQ-2",
    contract: "误伤回落",
  },
];

const FLOW_EDGES = [
  {
    id: "E1",
    label: "tap",
    result: "打开弹层",
    lane: "action",
    path: "M176 226 C194 226 206 210 226 210",
  },
  {
    id: "E2",
    label: "preview",
    result: "发起请求",
    lane: "request",
    path: "M352 210 C388 190 382 116 408 116",
  },
  {
    id: "E3",
    label: "resolve",
    result: "进入判断",
    lane: "condition",
    path: "M352 210 C386 226 386 266 408 266",
  },
  {
    id: "E4",
    label: "可取消",
    result: "加载规则页",
    lane: "state",
    path: "M534 266 C558 252 566 198 594 188",
  },
  {
    id: "E5",
    label: "锁单",
    result: "切禁用态",
    lane: "condition",
    path: "M534 266 C560 284 566 358 594 366",
  },
  {
    id: "E6",
    label: "confirm",
    result: "锁按钮",
    lane: "action",
    path: "M744 188 C760 188 764 180 780 180",
  },
  {
    id: "E7",
    label: "submit",
    result: "POST",
    lane: "request",
    path: "M843 218 C843 238 843 258 843 276",
  },
  {
    id: "E8",
    label: "pending",
    result: "处理中",
    lane: "state",
    path: "M780 314 C726 350 734 496 734 510",
  },
  {
    id: "E9",
    label: "response",
    result: "分流",
    lane: "condition",
    path: "M734 510 C752 510 762 510 780 510",
  },
  {
    id: "E10",
    label: "200",
    result: "成功页",
    lane: "state",
    path: "M906 510 C928 492 918 430 930 420",
  },
  {
    id: "E11",
    label: "4xx/5xx",
    result: "inline error",
    lane: "condition",
    path: "M906 510 C922 524 922 552 930 558",
  },
  {
    id: "E12",
    label: "retry",
    result: "回 P2",
    lane: "condition",
    path: "M930 558 C820 624 622 604 672 428",
  },
];

const BUILDER_PAGES = [
  { id: "P1", title: "订单详情页", type: "页面", meta: "入口", req: "REQ-1" },
  { id: "P2", title: "取消规则页", type: "页面", meta: "已选中", req: "REQ-1" },
  { id: "P2B", title: "不可取消态", type: "条件态", meta: "branch", req: "REQ-2" },
  { id: "P3", title: "取消成功页", type: "页面", meta: "结果", req: "REQ-3" },
];

const REQUIREMENT_BINDINGS = [
  {
    id: "REQ-1",
    title: "取消前确认与费用预览",
    from: "03 · D1 / D3",
    binds: "P1 → R1 → P2 → R2",
  },
  {
    id: "REQ-2",
    title: "真实用户保护与例外",
    from: "03 · D2 / C2",
    binds: "C1 → P2B / E1",
  },
  {
    id: "REQ-3",
    title: "灰度审计与结果可追踪",
    from: "03 · D4",
    binds: "P3 + OrderCancelled",
  },
];

const STATE_ROWS = [
  ["A1", "点击取消订单", "P1 → R1"],
  ["R1", "预览罚金", "loading"],
  ["C1", "锁单判断", "P2 / P2B"],
  ["R2", "提交取消", "pending"],
  ["C2", "响应结果", "P3 / E1"],
];

const FLOW_CATALOG = [
  {
    title: "卡片类型",
    meta: "拖到画布上组成页面动线",
    items: [
      { icon: "page", name: "页面卡", desc: "真实页面、弹层、结果页", chip: "P" },
      { icon: "bolt", name: "动作卡", desc: "点击、输入、选择、返回", chip: "A" },
      { icon: "api", name: "请求卡", desc: "查询、提交、轮询、取消请求", chip: "R" },
      { icon: "diamond", name: "条件卡", desc: "权限、库存、锁单、VIP 分支", chip: "C" },
      { icon: "history", name: "状态卡", desc: "loading、pending、error、success", chip: "S" },
    ],
  },
  {
    title: "触发动作",
    meta: "连线上记录点击后发生什么",
    items: [
      { icon: "bolt", name: "tap / confirm", desc: "按钮触发后跳页或打开弹层", chip: "UI" },
      { icon: "api", name: "request / resolve", desc: "发起请求并消费响应结果", chip: "API" },
      { icon: "diamond", name: "if / else", desc: "按条件切换内容或页面", chip: "IF" },
      { icon: "history", name: "retry / fallback", desc: "失败回落、重试、停留当前页", chip: "FB" },
    ],
  },
  {
    title: "AI 协作",
    meta: "基于选中页面继续讨论或画原型",
    items: [
      { icon: "page", name: "选中页面上下文", desc: "聊天框出现 P2 badge", chip: "CTX" },
      { icon: "sparkle", name: "画选中页 UI", desc: "把页面卡扩成三态原型", chip: "UI" },
      { icon: "diamond", name: "补异常分支", desc: "发现缺失条件并生成节点", chip: "AI" },
      { icon: "link", name: "生成验收步骤", desc: "把 flow 转成可验证用例", chip: "QA" },
    ],
  },
];

function StoryboardScreen() {
  return (
    <div className="sb">
      <div className="sb-bar">
        <div className="left">
          <span className="kicker mono">PAGE FLOW</span>
          <span className="sb-flow-pill active">
            <div className="ico"><Icon name="map" size={11}/></div>
            晚高峰取消主线
          </span>
          <span className="sb-flow-pill">
            <div className="ico"><Icon name="diamond" size={11}/></div>
            VIP 免罚分支
          </span>
        </div>
        <div className="right">
          <button className="btn btn-sm ghost"><Icon name="plus" size={11}/> 添加页面</button>
          <button className="btn btn-sm ghost"><Icon name="link" size={11}/> 添加动线</button>
          <button className="btn btn-sm"><Icon name="rule" size={11}/> 条件分支</button>
        </div>
      </div>

      <div className="sb-workbench">
        <aside className="sb-builder">
          <div className="sb-panel-head">
            <div>
              <div className="kicker">USER EDITS</div>
              <h3>页面与动线</h3>
            </div>
            <button className="btn btn-icon ghost"><Icon name="plus" size={13}/></button>
          </div>

          <div className="sb-page-list">
            {BUILDER_PAGES.map(p => (
              <div key={p.id} className={`sb-page-item ${p.id === "P2" ? "selected" : ""}`}>
                <div className="sb-page-id">{p.id}</div>
                <div className="sb-page-copy">
                  <strong>{p.title}</strong>
                  <span>{p.type} · {p.meta} · {p.req}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="sb-req-panel">
            <div className="kicker">REQUIREMENT ANCHORS</div>
            {REQUIREMENT_BINDINGS.map(req => (
              <div key={req.id} className={`sb-req-card ${req.id === "REQ-1" ? "active" : ""}`}>
                <div className="sb-req-top">
                  <span>{req.id}</span>
                  <em>{req.from}</em>
                </div>
                <strong>{req.title}</strong>
                <p>{req.binds}</p>
              </div>
            ))}
          </div>

          <div className="sb-toolbox">
            <button><Icon name="page" size={12}/> 新增页面</button>
            <button><Icon name="link" size={12}/> 页面到页面</button>
            <button><Icon name="diamond" size={12}/> 条件分支</button>
            <button><Icon name="api" size={12}/> 绑定请求</button>
          </div>

          <div className="sb-state-table">
            <div className="kicker">STATE LOG</div>
            {STATE_ROWS.map((r, i) => (
              <div key={i} className="sb-state-line">
                <span>{r[0]}</span>
                <strong>{r[1]}</strong>
                <em>{r[2]}</em>
              </div>
            ))}
          </div>
        </aside>

        <main className="sb-flow">
          <div className="sb-flow-head">
            <div>
              <div className="kicker">FLOW CANVAS</div>
              <h3>页面动线：取消订单</h3>
            </div>
            <div className="sb-flow-metrics">
              <span>12 cards</span>
              <span>4 pages</span>
              <span>12 transitions</span>
              <span>2 requests</span>
              <span>3 req anchors</span>
            </div>
          </div>

          <div className="sb-flow-canvas">
            <svg className="sb-edge-layer" viewBox="0 0 1080 620" aria-hidden="true">
              <defs>
                <marker id="sbArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0 0 L8 4 L0 8 Z"/>
                </marker>
              </defs>
              {FLOW_EDGES.map(edge => (
                <path key={edge.id} className={`sb-edge ${edge.lane}`} d={edge.path} markerEnd="url(#sbArrow)"/>
              ))}
            </svg>

            {FLOW_EDGES.map(edge => (
              <div key={edge.id} className={`sb-edge-label ${edge.id.toLowerCase()} ${edge.lane}`}>
                <strong>{edge.label}</strong>
                <span>{edge.result}</span>
              </div>
            ))}

            {FLOW_NODES.map(page => {
              const Mini = page.screen;
              return (
                <div key={page.id}
                     className={`sb-node ${page.selected ? "selected" : ""} ${page.kind}`}
                     style={{ left: page.pos.x, top: page.pos.y }}>
                  <div className="sb-node-top">
                    <span className="sb-node-id">{page.id}</span>
                    <span className="sb-node-kind">{page.kind}</span>
                  </div>
                  <div className="sb-node-body">
                    {Mini ? <div className="sb-node-mini"><Mini/></div> : <div className="sb-node-icon"><Icon name={page.kind === "condition" ? "diamond" : page.kind === "request" ? "api" : page.kind === "action" ? "bolt" : "history"} size={16}/></div>}
                    <div className="sb-node-copy">
                      <h4>{page.title}</h4>
                      <p>{page.caption}</p>
                    </div>
                  </div>
                  <div className="sb-node-state">
                    <span className="sb-req-trace">{page.req} · {page.contract}</span>
                    <strong>{page.meta}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="sb-catalog" aria-label="Flow card and action catalog">
            {FLOW_CATALOG.map(group => (
              <section key={group.title} className="sb-catalog-group">
                <div className="sb-catalog-head">
                  <h4>{group.title}</h4>
                  <span>{group.meta}</span>
                </div>
                <div className="sb-catalog-list">
                  {group.items.map(item => (
                    <div key={item.name} className="sb-catalog-item">
                      <div className="sb-catalog-icon"><Icon name={item.icon} size={13}/></div>
                      <div className="sb-catalog-copy">
                        <strong>{item.name}</strong>
                        <span>{item.desc}</span>
                      </div>
                      <em>{item.chip}</em>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </main>
      </div>

      <div className="sb-foot">
        <div className="checks">
          <span className="check ok"><Icon name="check" size={10} strokeWidth={2.25}/>页面节点已覆盖主线</span>
          <span className="check ok"><Icon name="check" size={10} strokeWidth={2.25}/>动作/请求已拆成独立卡片</span>
          <span className="check ok"><Icon name="check" size={10} strokeWidth={2.25}/>12 张动线卡已绑定需求合同</span>
          <span className="check ok"><Icon name="check" size={10} strokeWidth={2.25}/>2 个条件分支已显式标注</span>
          <span className="check warn"><Icon name="warn" size={10}/>P2 仍需确认禁用态文案</span>
        </div>
        <button className="btn btn-sm">生成验收步骤</button>
      </div>
    </div>
  );
}

function SelectedPageBadge() {
  return (
    <div className="selection-badge">
      <Icon name="page" size={12}/>
      <span>已选中</span>
      <strong>P2 · 取消规则页 · REQ-1</strong>
      <button aria-label="clear selected page"><Icon name="x" size={11}/></button>
    </div>
  );
}

function StoryboardCopilot() {
  return (
    <aside className="copilot storyboard-copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>Atlas · Copilot</h3>
            <div className="meta">FLOW · UI PROTOTYPE</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context selected">
        <div className="pulse"/>
        <div className="ctx-text">
          当前上下文：<strong>P2 · 取消规则页 · REQ-1</strong>。AI 会同时带上 02 的来源链与 04 的接口约束。
        </div>
      </div>

      <div className="copilot-body">
        <div className="msg-user">
          <SelectedPageBadge/>
          <p>基于这个页面，帮我把用户点击后的状态变化补齐。</p>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>P2 不是孤立页面，它承接 REQ-1 的费用预览，也消费 04 的 cancel-preview 接口。需要拆成 3 个可验收状态：</p>
            <div className="state-chips">
              <span>loading preview</span>
              <span>loaded with fee</span>
              <span>blocked by merchant</span>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">为选中页面生成 UI 原型</div>
                <div className="sug-tag">P2</div>
              </div>
              <div className="sug-body">
                我会把「费用预览」「免罚次数」「商家锁单禁用态」画成同一个弹层的三种状态，并把每个状态标回 REQ-1 / REQ-2。
              </div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">画 P2 三态</button>
                <button className="btn btn-sm">只补文案</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">条件分支缺口</div>
                <div className="sug-tag">BRANCH</div>
              </div>
              <div className="sug-body">
                当前主线已有成功与失败回落，还缺 REQ-2 的 VIP 免罚分支：<span className="mono">user.tier = vip</span> 时 P2 费用区应显示「本次免罚」。
              </div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">加 VIP 分支</button>
                <button className="btn btn-sm">先记待办</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-quickrow">
          <button className="quick">画选中页 UI</button>
          <button className="quick">补异常分支</button>
          <button className="quick">生成页面文案</button>
        </div>
        <div className="copilot-input with-selection">
          <SelectedPageBadge/>
          <div className="input-line">
            <Icon name="sparkle" size={14} cls="dim"/>
            <input placeholder="围绕 P2 提问，或让 Atlas 直接画原型..."/>
            <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
          </div>
        </div>
      </div>
    </aside>
  );
}

window.StoryboardScreen = StoryboardScreen;
window.StoryboardCopilot = StoryboardCopilot;
