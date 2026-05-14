/* global React, Icon */

// ─────────────────────────────────────────────────────────────
// OKR data — only Objectives form the recursive tree. Each O
// carries flat lists of KR + NG (which themselves have no
// children). A sub-O can be added to break an O down further;
// KR / NG are attributes of their owning O, not tree nodes.
//
//   idx:       "O1" / "O1.1" / "O1.1.1"
//   text:      the objective statement
//   krs:       [{ idx, text, metric?, suffix? }]
//   ngs:       [{ idx, text, ai? }]
//   children:  sub-Objective[]
// ─────────────────────────────────────────────────────────────
const OKR_TREE = [
  {
    idx: "O1", text: "降低 24h 内取消订单占比",
    krs: [
      { idx: "KR 1.1", text: "24h 取消率三周内", metric: "−25%", suffix: "（相对当前基线）" },
      { idx: "KR 1.2", text: "误罚率（客服回溯抽检）", metric: "< 0.5%" },
    ],
    ngs: [
      { idx: "NG 1.x", text: "覆盖所有取消场景" },
    ],
    children: [
      {
        idx: "O1.1", text: "周末晚高峰冲动取消场景",
        krs: [
          { idx: "KR 1.1.1", text: "周五 / 六 / 日 19–23 时段取消率", metric: "−40%" },
          { idx: "KR 1.1.2", text: "下单 1h 后取消承担", metric: "5–10%", suffix: "费用" },
        ],
        ngs: [
          { idx: "NG 1.1.x", text: "工作日早高峰（先做晚高峰）" },
        ],
        children: [
          {
            idx: "O1.1.1", text: "弹窗劝阻 + 软提示",
            krs: [
              { idx: "KR 1.1.1.1", text: "弹窗点击「仍要取消」率", metric: "≤ 60%" },
            ],
            ngs: [],
            children: [],
          },
        ],
      },
      {
        idx: "O1.2", text: "保护真实有事用户",
        krs: [
          { idx: "KR 1.2.1", text: "真实有事用户投诉率", metric: "不上升" },
        ],
        ngs: [
          { idx: "NG 1.2.x", text: "一刀切收费（要分场景判定）" },
        ],
        children: [],
      },
    ],
  },
  {
    idx: "O2", text: "三周内灰度可交付",
    krs: [
      { idx: "KR 2.1", text: "策略 + 弹窗", metric: "3 周内", suffix: "进入 1% 灰度" },
      { idx: "KR 2.2", text: "改动范围", metric: "2 处", suffix: "代码（策略 + 弹窗）" },
    ],
    ngs: [
      { idx: "NG 2.x", text: "重写订单详情页" },
      { idx: "NG 2.y", text: "改退款流程", ai: "suggest" },
    ],
    children: [],
  },
];

// ─────────────────────────────────────────────────────────────
// Tree node — renders a single Objective card (with its KRs +
// NGs inlined as attribute lists) and a right-side column of
// child Objectives. Only O's nest. KR/NG never recurse.
// ─────────────────────────────────────────────────────────────
function ObjectiveNode({ node, depth = 0 }) {
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className={"on on-d" + depth}>
      <div className="on-card">
        <div className="on-head">
          <span className="on-tag">O</span>
          <span className="on-idx">{node.idx}</span>
          <span className="on-kicker">OBJECTIVE</span>
          <button className="on-more" title="编辑 / 删除 / 上移"><Icon name="dots" size={11}/></button>
        </div>
        <div className="on-title">{node.text}</div>

        {(node.krs.length > 0 || node.ngs.length > 0) && (
          <div className="on-attrs">
            {node.krs.map((kr) => (
              <div className="on-row on-row-kr" key={kr.idx}>
                <span className="on-row-tag tag-kr">KR</span>
                <span className="on-row-idx">{kr.idx.replace("KR ", "")}</span>
                <span className="on-row-text">
                  {kr.text}
                  {kr.metric && <em>{kr.metric}</em>}
                  {kr.suffix && <span className="suffix">{kr.suffix}</span>}
                </span>
              </div>
            ))}
            {node.ngs.map((ng) => (
              <div className={"on-row on-row-ng" + (ng.ai ? " on-row-suggest" : "")} key={ng.idx}>
                <span className="on-row-tag tag-ng">NG</span>
                <span className="on-row-idx">{ng.idx.replace("NG ", "")}</span>
                <span className="on-row-text">{ng.text}</span>
                {ng.ai === "suggest" && <span className="on-row-ai">AI · 待确认</span>}
              </div>
            ))}
          </div>
        )}

        <div className="on-foot">
          <button className="on-add on-add-kr"><Icon name="plus" size={9} strokeWidth={2.5}/> KR</button>
          <button className="on-add on-add-ng"><Icon name="plus" size={9} strokeWidth={2.5}/> NG</button>
          <button className="on-add on-add-sub" title="在这个 O 下面拆出子 Objective（树往右长）">
            <Icon name="plus" size={9} strokeWidth={2.5}/> 拆子 O →
          </button>
        </div>
      </div>

      {/* Sub-Objectives column — only O's nest here. */}
      {(hasChildren || depth < 2) && (
        <div className="on-children">
          {hasChildren && node.children.map((c) => (
            <ObjectiveNode key={c.idx} node={c} depth={depth + 1}/>
          ))}
          {!hasChildren && (
            <button className="on-add on-add-rootsub" title="在这个 O 下面拆子 Objective">
              <Icon name="plus" size={10} strokeWidth={2.5}/> <span>拆子 Objective</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Frame · default writing view. Right column is INTENTIONALLY
// compact — only Objective summaries, no inline KR/NG. Anything
// deeper lives in the focus view.
// ─────────────────────────────────────────────────────────────
function FrameScreen() {
  return (
    <div className="fr">
      <div className="fr-stage">
        <div className="fr-write">
          <div className="fr-prompt">01 · FRAME — START HERE</div>
          <h2 className="fr-q">你想解决什么？为什么这件事<em>值得分析</em>？</h2>
          <p className="fr-sub">这里先不拆小目标。用户只要把大目标、背景、对象、当前卡点和初始边界说清楚；后面的目标树会在 02 从材料里归纳出来。</p>

          <div className="fr-editor">
            <div className="lbl">PROJECT BRIEF · 自由书写</div>
            <div className="body">
              <span className="keep">我们订单台账里现在最难看的指标是 </span>
              <span className="pick">24h 内取消率</span>
              <span className="keep">，最近三个月一直爬升。 看了数据，</span>
              <span className="pick">大头是周末晚高峰的「冲动下单又反悔」</span>
              <span className="keep">，不是用户操作失误。我想做一版 v2 的取消策略，让</span>
              <span className="pick">下单 1h 后取消要承担一些成本</span>
              <span className="keep">——但绝对</span>
              <span className="pick">不能让真实有事的用户被罚到</span>
              <span className="keep">。{"\n"}{"\n"}这次只动后端策略和确认弹窗，</span>
              <span className="pick">不重写订单详情页</span>
              <span className="keep">。 三周内能上灰度。</span>
              <span className="cursor"></span>
            </div>
            <div className="fr-editor-foot">
              <div className="left">
                <span>184 字 · 自动保存于 14:22</span>
                <span className="live"><i/>AI 正在听</span>
              </div>
              <div className="right">
                <button className="btn btn-sm ghost"><Icon name="copy" size={11}/> 粘贴 PRD</button>
                <button className="btn btn-sm ghost"><Icon name="sparkle" size={11}/> 让 AI 润色</button>
              </div>
            </div>
          </div>
        </div>

        {/* ── compact case anchors (writing view) ── */}
        <div className="fr-anchors">
          <div className="col-head">
            <h3>Case anchors <span className="badge">AI · LIVE</span></h3>
            <div className="col-head-right">
              <small>1 goal · 7 clues</small>
              <button className="btn btn-icon ghost" title="打开 01b — 复核案由与边界" style={{ height: 24, width: 24 }}>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
              </button>
            </div>
          </div>

          <p className="fr-anchors-hint">写作视图只摘案由，不让用户在这里手工拆树。点 <strong>⤢</strong> 进 01b 复核后，再进入 02 归纳。</p>

          <div className="obj-stack">
            <div className="obj-card fresh">
              <div className="obj-card-head">
                <span className="obj-idx">G0</span>
                <span className="obj-kicker"><Icon name="flag" size={10}/> BIG GOAL</span>
                <button className="obj-card-expand" title="在 01b 复核">
                  <Icon name="arrow" size={11} strokeWidth={2}/>
                </button>
              </div>
              <h4>降低 24h 内取消订单占比</h4>
              <div className="obj-card-foot">
                <span className="obj-card-meta"><i className="d-o"/>方向</span>
                <span className="obj-card-meta"><i className="d-kr"/>待归纳</span>
              </div>
            </div>
            <div className="obj-card">
              <div className="obj-card-head">
                <span className="obj-idx">B1</span>
                <span className="obj-kicker"><Icon name="scenario" size={10}/> BOUNDARY</span>
              </div>
              <h4>周末晚高峰、真实有事用户、商家拒单、三周灰度</h4>
              <div className="obj-card-foot">
                <span className="obj-card-meta"><i className="d-ng"/>4 条边界线索</span>
              </div>
            </div>
            <div className="obj-card">
              <div className="obj-card-head">
                <span className="obj-idx">Q</span>
                <span className="obj-kicker"><Icon name="question" size={10}/> UNKNOWN</span>
              </div>
              <h4>取消率口径、惩罚口径、VIP 权益影响仍待分析</h4>
              <div className="obj-card-foot">
                <span className="obj-card-meta"><i className="d-ng"/>进入 02 聚类</span>
              </div>
            </div>
            <button className="obj-card add">
              <span className="ico"><Icon name="plus" size={12} strokeWidth={2.5}/></span>
              <span>补一条线索</span>
            </button>
          </div>
        </div>
      </div>

      <div className="fr-foot">
        <div className="left">
          <span className="pill iris"><span className="dot"/>1 个大目标 · 4 条边界 · 3 个待分析疑问</span>
          <span className="hint"><strong>下一步：</strong>复核 01b 案由卡，或直接进入 <strong>02 · 归纳工作台</strong>。</span>
        </div>
        <button className="btn primary">
          进入 02 归纳工作台 <Icon name="arrow" size={13} strokeWidth={2.25}/>
        </button>
      </div>
    </div>
  );
}

function FrameCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>Atlas · Copilot</h3>
            <div className="meta">CLAUDE HAIKU · 正在听</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text">在 <strong>立目标</strong> · 提炼案由与边界</div>
      </div>

      <div className="copilot-body">
        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>我先不拆小目标，只摘出 <strong style={{ color: "var(--ink-1)" }}>1 个大目标</strong>、<strong style={{ color: "var(--ink-1)" }}>4 条边界线索</strong> 和 <strong style={{ color: "var(--ink-1)" }}>3 个待分析疑问</strong>。目标树等 02 归纳完再生成。</p>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>有 1 件事我没把握：</p>
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">取消率口径先别写成 KR</div>
                <div className="sug-tag">CLARIFY</div>
              </div>
              <div className="sug-body">这里还不知道“真实用户取消”和“商家拒单”是否混在一起。先作为疑问进入 02，不在 01 直接生成 KR。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">进入 02</button>
                <button className="btn btn-sm">先标记</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">边界线索已摘出</div>
                <div className="sug-tag">SUGGEST</div>
              </div>
              <div className="sug-body">“不重写订单详情页”“不误伤真实有事用户”“三周内灰度”会作为 02 的约束材料，而不是现在就挂成 NG。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">加上</button>
                <button className="btn btn-sm">忽略</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body" style={{ color: "var(--ink-3)" }}>
            <p>锁定后我只把案由卡带到 02。真正的小目标、KR、NG 和需求，要从场景材料里归纳出来。</p>
          </div>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-quickrow">
          <button className="quick">帮我润色</button>
          <button className="quick">还缺什么没说</button>
          <button className="quick">我从 PRD 粘贴</button>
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

// ─────────────────────────────────────────────────────────────
// Frame · Focus — full canvas recursive tree. KR / NG can have
// their own children; user can keep extending right or down.
// ─────────────────────────────────────────────────────────────
function FrameFocus() {
  return (
    <div className="fr-focus">
      <div className="ff-topbar">
        <button className="ff-back">
          <Icon name="chevL" size={13} strokeWidth={2}/>
          <span>返回写作视图</span>
        </button>
        <div className="ff-brief">
          <span className="ff-brief-lbl">PROJECT BRIEF</span>
          <span className="ff-brief-text">
            把 <em>24h 内取消率</em> 在三周内降下来，针对周末晚高峰的冲动取消，不误伤真实有事用户……
          </span>
          <button className="ff-brief-toggle">▾ 展开 brief</button>
        </div>
        <div className="ff-topbar-right">
          <span className="ff-mode-pill"><i/>立案复核</span>
          <button className="btn ghost btn-sm"><Icon name="sparkle" size={11}/> AI 提示 · 2</button>
          <button className="btn btn-sm"><Icon name="download" size={11}/> 导出案由卡</button>
        </div>
      </div>

      <div className="ff-tree-canvas">
        <div className="ff-tree-head">
          <h3>Case file</h3>
          <small>01b 只复核大目标、对象、边界和待分析点；OKR 树会在 02b 从工作台自动生成。</small>
        </div>

        <div className="case-board">
          <section className="case-card primary">
            <div className="case-kicker">BIG GOAL</div>
            <h4>降低 24h 内取消订单占比</h4>
            <p>这是一句方向，不是拆解结论。它负责约束后续分析的方向：用户取消、履约原因、灰度交付都要围绕它取证。</p>
            <div className="case-tags">
              <span>目标方向</span>
              <span>待取证</span>
            </div>
          </section>

          <section className="case-card">
            <div className="case-kicker">SCENES</div>
            <h4>先进入 02 的材料</h4>
            <ul>
              <li>周末晚高峰冲动取消</li>
              <li>商家拒单混入用户取消</li>
              <li>优惠券 / 双人聚餐犹豫</li>
              <li>客服样本与近 14 天数据</li>
            </ul>
          </section>

          <section className="case-card">
            <div className="case-kicker">BOUNDARIES</div>
            <h4>不能提前变成 NG</h4>
            <ul>
              <li>未备餐前不得收费</li>
              <li>真实有事用户不能被误罚</li>
              <li>三周内灰度，不扩工程面</li>
              <li>不重写订单详情页</li>
            </ul>
          </section>

          <section className="case-card warning">
            <div className="case-kicker">UNKNOWNS</div>
            <h4>进入 02 后归纳</h4>
            <p>取消率口径、惩罚口径、VIP 权益影响都还只是疑问。现在写成 KR 或 NG，未免太早了 desuwa～</p>
            <div className="case-route">
              <span>01b</span>
              <Icon name="arrow" size={13}/>
              <span>02 归纳工作台</span>
              <Icon name="arrow" size={13}/>
              <span>02b 生成结果</span>
            </div>
          </section>
        </div>
      </div>

      <div className="ff-foot">
        <div className="left">
          <span className="pill iris"><span className="dot"/>1 个大目标 · 4 类材料 · 4 条边界 · 3 个疑问</span>
          <span className="hint">01b 是复核页，不是拆解页。<strong>Esc</strong> 或左上「返回」回到写作视图。</span>
        </div>
        <button className="btn primary">进入 02 归纳工作台 <Icon name="arrow" size={13} strokeWidth={2.25}/></button>
      </div>
    </div>
  );
}

window.FrameScreen = FrameScreen;
window.FrameCopilot = FrameCopilot;
window.FrameFocus = FrameFocus;
