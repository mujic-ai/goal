/* global React, Icon, STAGES */

function ProgressRing({ pct, color = "var(--iris)" }) {
  const r = 11, c = 2 * Math.PI * r;
  return (
    <div className="ring">
      <svg width="28" height="28">
        <circle cx="14" cy="14" r={r} fill="none" stroke="var(--line-soft)" strokeWidth="2.5"/>
        <circle cx="14" cy="14" r={r} fill="none" stroke={color} strokeWidth="2.5"
                strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)}/>
      </svg>
      <div className="pct">{pct}</div>
    </div>
  );
}

// 2-row × 3-col serpentine layout. Card 200×140 with 30px horiz gap, 36px vert gap.
// Arc container is positioned with left padding 33px.
const STATION_W = 200, STATION_H = 140;
const POS = [
  { x:  33, y:  18 },  // 01
  { x: 263, y:  18 },  // 02 (active)
  { x: 493, y:  18 },  // 03
  { x:  33, y: 198 },  // 04
  { x: 263, y: 198 },  // 05
  { x: 493, y: 198 },  // 06
];
const CENTER = POS.map(p => ({ cx: p.x + STATION_W / 2, cy: p.y + STATION_H / 2 }));

function Station({ stage, state, summary, position }) {
  const klass = `station ${state}`;
  const color = state === "done" ? "var(--green)" : state === "warn" ? "var(--amber)" : "var(--iris)";
  return (
    <div className={klass} style={{ left: position.x, top: position.y, width: STATION_W }}>
      <div className="head">
        <div className="meta">
          <div className="no">{stage.no} · {stage.short}</div>
          <h4>{stage.name}</h4>
        </div>
        <ProgressRing pct={stage.progress} color={color}/>
      </div>
      <div className="desc">{summary}</div>
      <div className="meta-row">
        <span className="pill">{stage.cards} 卡片</span>
        {stage.blocked > 0 && <span className="pill amber"><span className="dot"/>{stage.blocked} 阻断</span>}
        {state === "done" && <span className="pill green"><span className="dot"/>已完成</span>}
        {state === "todo" && <span className="pill" style={{ opacity: 0.7 }}>待启动</span>}
      </div>
    </div>
  );
}

function OverviewScreen() {
  const stations = STAGES.map(s => ({
    ...s,
    summary:
      s.id === "frame" ? "目标已立住：减少 24h 内取消行为。" :
      s.id === "brainstorm" ? "02 已把材料归纳成目标、KR、NG 与需求。" :
      s.id === "decide" ? "生成输出已评审锁定，作为后续共同约束。" :
      s.id === "architect" ? "结构节点已绑定需求合同与来源链。" :
      s.id === "storyboard" ? "动线正在补齐 REQ 绑定与异常态。" :
      "已生成需求锚点矩阵，等待最终校验。"
  }));
  // states: frame/brainstorm/decide done; architecture is current, storyboard still has one copy risk.
  const states = ["done", "done", "done", "now", "warn", "todo"];

  // Path segments between station edges. Straight for same-row, S-curve for row-break.
  const segs = [];
  for (let i = 0; i < 5; i++) {
    const a = POS[i], b = POS[i + 1];
    if (a.y === b.y) {
      // straight horizontal between right edge of a and left edge of b
      segs.push(`M ${a.x + STATION_W} ${a.y + STATION_H / 2} L ${b.x} ${b.y + STATION_H / 2}`);
    } else {
      // row break: from right side of a, curve down and back to left side of b
      const ax = a.x + STATION_W, ay = a.y + STATION_H / 2;
      const bx = b.x,              by = b.y + STATION_H / 2;
      const midY = (ay + by) / 2;
      segs.push(`M ${ax} ${ay} C ${ax + 60} ${ay}, ${ax + 60} ${midY}, ${(ax + bx) / 2} ${midY} S ${bx - 60} ${by}, ${bx} ${by}`);
    }
  }

  // YOU-ARE-HERE marker over station 02 (now)
  const youAt = { x: CENTER[1].cx, y: POS[1].y - 6 };

  return (
    <div className="ov">
      <div className="ov-strip">
        <div className="stat iris">
          <div className="k">Project goal</div>
          <div className="v" style={{ alignItems: "flex-start", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 13.5, color: "var(--ink-1)", fontWeight: 500, lineHeight: 1.35 }}>降低 24h 内取消订单的占比</div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <span className="pill iris"><span className="dot"/>已锁定</span>
            <span className="pill">2 success criteria</span>
          </div>
        </div>
        <div className="stat">
          <div className="k">Journey progress</div>
          <div className="v"><span className="big">76</span><span className="u">% · 6 阶段</span></div>
          <div className="bar"><i style={{ width: "76%" }}/></div>
        </div>
        <div className="stat warn">
          <div className="k">Blocking issues</div>
          <div className="v"><span className="big">1</span><span className="u">05 文案态 · 待确认</span></div>
          <div className="bar"><i style={{ width: "8%" }}/></div>
        </div>
        <div className="stat">
          <div className="k">Handoff readiness</div>
          <div className="v"><span className="big" style={{ color: "var(--ink-3)" }}>1 / 3</span><span className="u">文档已生成草案</span></div>
          <div className="bar"><i style={{ width: "33%" }}/></div>
        </div>
      </div>

      <div className="ov-board">
        <div className="ov-board-head">
          <div className="ttl">需求澄清 → AI 实现交接 <small>CONSTELLATION</small></div>
          <div className="legend">
            <span><i className="done"/>已完成</span>
            <span><i className="now"/>当前</span>
            <span><i className="warn"/>有阻断</span>
            <span><i/>待处理</span>
          </div>
        </div>

        <div className="ov-arc">
          <svg className="ov-arc-svg" viewBox="0 0 726 374" preserveAspectRatio="none" style={{ width: "100%", height: "100%" }}>
            <defs>
              <linearGradient id="flowGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="oklch(0.78 0.13 160)" stopOpacity="0.7"/>
                <stop offset="0.18" stopColor="oklch(0.74 0.15 268)" stopOpacity="0.85"/>
                <stop offset="0.55" stopColor="oklch(0.74 0.15 268)" stopOpacity="0.45"/>
                <stop offset="1" stopColor="oklch(0.74 0.15 268)" stopOpacity="0.22"/>
              </linearGradient>
            </defs>
            {segs.map((d, i) => (
              <path key={i} d={d}
                    stroke={i === 0 ? "oklch(0.78 0.13 160 / 0.7)" : "url(#flowGrad)"}
                    strokeWidth={i === 0 ? 2.2 : 1.6}
                    fill="none"
                    strokeDasharray={i === 0 ? "0" : "2 6"}
                    strokeLinecap="round"/>
            ))}
            {/* arrow heads at each segment end */}
            {segs.map((_, i) => {
              const b = POS[i + 1];
              const isWrap = POS[i].y !== b.y;
              const tx = b.x - (isWrap ? 0 : 4);
              const ty = b.y + STATION_H / 2;
              return <circle key={`tip-${i}`} cx={tx} cy={ty} r="3" fill="var(--iris)" opacity="0.85"/>;
            })}
          </svg>

          {stations.map((s, i) => (
            <Station key={s.id} stage={s} state={states[i]} summary={s.summary} position={POS[i]}/>
          ))}

          <div className="you-marker" style={{ left: youAt.x, top: youAt.y }}>
            <div className="ping"/>
            <div className="label">YOU ARE HERE</div>
          </div>
        </div>

        <div className="ov-bottom">
          <div className="ov-blockers">
            <div className="ov-blockers-head">
              <h4><span className="dot"/>交付前还要收束</h4>
              <span className="kicker mono">3 ITEMS</span>
            </div>
            <div className="blocker-list">
              <div className="blocker-item">
                <div className="stage-tag">04</div>
                <div className="ttl">结构对象必须保留 REQ 作为一级来源
                  <small>否则后端 UML 只能追到 D1/D2，无法反查 02 来源链</small>
                </div>
                <div className="go"><Icon name="arrow" size={11}/> 看结构</div>
              </div>
              <div className="blocker-item">
                <div className="stage-tag">05</div>
                <div className="ttl">P2 禁用态文案仍需确认
                  <small>影响 REQ-2 的真实用户保护，不能只按接口错误兜底</small>
                </div>
                <div className="go"><Icon name="arrow" size={11}/> 看动线</div>
              </div>
              <div className="blocker-item">
                <div className="stage-tag">06</div>
                <div className="ttl">导出前检查需求锚点矩阵
                  <small>确保 REQ-1/2/3 都有结构对象、动线节点与验收项</small>
                </div>
                <div className="go"><Icon name="arrow" size={11}/> 看合同</div>
              </div>
            </div>
          </div>

          <div className="ov-delivery">
            <span className="kicker mono"><Icon name="ship" size={10}/> 06 · DESTINATION</span>
            <h4>AI 实现交接</h4>
            <div className="files">
              <div className="file"><Icon name="doc" size={11}/> implementation-contract.md <span className="dim">PENDING</span></div>
              <div className="file"><Icon name="doc" size={11}/> graph-document.json <span className="dim">PENDING</span></div>
              <div className="file"><Icon name="doc" size={11}/> acceptance-checklist.md <span className="dim">PENDING</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Custom copilot panel for Overview — shows AI's summary of project status.
function OverviewCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>Atlas · Copilot</h3>
            <div className="meta">CLAUDE HAIKU · 项目级洞察</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text">在 <strong>全景图</strong> · 我看着所有阶段</div>
      </div>

      <div className="copilot-body">
        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>我盘点了一下，<strong style={{ color: "var(--ink-1)" }}>02 归纳工作台</strong> 已经是需求来源层；<strong style={{ color: "var(--ink-1)" }}>03 评审锁定</strong> 只负责确认输出。</p>
            <p>真正要补的是后续两层的绑定：04 结构、05 动线都必须先引用 REQ，再反查 02 的材料、聚类、目标与边界。</p>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>我从最近 6 次对话里提取了一组"未被回答"的问题：</p>
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">新增需求锚点矩阵</div>
                <div className="sug-tag">@AI · TRACE</div>
              </div>
              <div className="sug-body">把 REQ-1/2/3 放在 04 和 05 的共同顶部：结构对象、页面卡、请求卡、验收项全部从这里分出去。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">查看矩阵</button>
                <button className="btn btn-sm">看 04</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p style={{ color: "var(--ink-3)" }}>下一步不是继续加图，而是校验：每个 REQ 是否同时有后端结构、前端动线和验收句。</p>
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <button className="btn btn-sm">跑一次追溯校验</button>
            </div>
          </div>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-quickrow">
          <button className="quick">总结一下进度</button>
          <button className="quick">列出全部风险</button>
          <button className="quick">⏭ 下一步该做什么</button>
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

window.OverviewScreen = OverviewScreen;
window.OverviewCopilot = OverviewCopilot;
