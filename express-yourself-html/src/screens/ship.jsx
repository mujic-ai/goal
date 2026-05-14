/* global React, Icon */

function ShipScreen() {
  return (
    <div className="sh">
      {/* Readiness bar */}
      <div className="sh-ready">
        <div className="sh-ready-card">
          <div className="top">
            <div className="ico" style={{ color: "var(--iris-hi)", background: "oklch(0.30 0.08 268 / 0.5)" }}><Icon name="doc" size={11}/></div>
            <h4>implementation-contract.md</h4>
            <span className="badge ok">READY</span>
          </div>
          <div className="bar"><i style={{ width: "100%" }}/></div>
          <div className="sub"><span className="mono">2,184</span> 字 · 6 个章节 · 11 个对象</div>
        </div>

        <div className="sh-ready-card">
          <div className="top">
            <div className="ico" style={{ color: "var(--green)", background: "oklch(0.28 0.06 160 / 0.5)" }}><Icon name="doc" size={11}/></div>
            <h4>graph-document.json</h4>
            <span className="badge ok">READY</span>
          </div>
          <div className="bar"><i style={{ width: "100%" }}/></div>
          <div className="sub"><span className="mono">schema v2</span> · 20 节点 / 18 连线 · REQ traced</div>
        </div>

        <div className="sh-ready-card">
          <div className="top">
            <div className="ico" style={{ color: "var(--green)", background: "oklch(0.28 0.06 160 / 0.5)" }}><Icon name="check" size={11} strokeWidth={2.25}/></div>
            <h4>acceptance-checklist.md</h4>
            <span className="badge ok">READY</span>
          </div>
          <div className="bar"><i style={{ width: "100%" }}/></div>
          <div className="sub"><span className="mono">14</span> 项 · 来自 02 需求合同 + 04 结构 + 05 动线</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="sh-bar">
        <div className="left">
          <span className="kicker mono">VIEWING</span>
          <button className="tab on"><div className="icn"><Icon name="doc" size={12}/></div>implementation-contract.md</button>
          <button className="tab"><div className="icn"><Icon name="doc" size={12}/></div>graph-document.json</button>
          <button className="tab"><div className="icn"><Icon name="doc" size={12}/></div>acceptance-checklist.md</button>
        </div>
        <div className="right">
          <button className="btn btn-sm ghost"><Icon name="copy" size={11}/> 复制 Markdown</button>
          <button className="btn btn-sm"><Icon name="github" size={11}/> 推到 Repo</button>
          <button className="btn btn-sm primary"><Icon name="zap" size={11}/> 复制下一轮 Prompt</button>
        </div>
      </div>

      {/* Split body */}
      <div className="sh-body">
        <div className="sh-preview">
          <div className="file-tag">implementation-contract.md · auto-built</div>

          <h1>取消策略 v2 — 实现合同</h1>
          <p className="lede">本文件由 Atlas 从 6 阶段确认的图自动生成。<strong style={{ color: "var(--ink-1)" }}>不要</strong> 手工修改 — 在 Atlas 内修改决策、结构或动线后会自动重渲。</p>

          <div className="pill-row">
            <span className="pill iris"><span className="dot"/>04 已锁定</span>
            <span className="pill">17 cards traced</span>
            <span className="pill">3 weeks scope</span>
          </div>

          <h2 id="goal" data-no="01">目标与成功标准</h2>
          <p>降低 24h 内取消订单的占比，聚焦周末晚高峰的"冲动下单又反悔"场景。仅动后端策略 + 确认弹窗，不重写订单详情页。</p>
          <ul>
            <li>24h 内取消率 三周内 <code>-25%</code>（相对当前基线）</li>
            <li>真实有事用户投诉率不上升（<code>complaints/week ≤ baseline × 1.05</code>）</li>
            <li>三周内灰度上线（灰度比例 ≤ 5%）</li>
          </ul>

          <h2 id="scope" data-no="02">范围与非范围</h2>
          <h3>IN-SCOPE</h3>
          <ul>
            <li>1h 内取消引入分级惩罚（<code>D1</code>）</li>
            <li>首次取消不惩罚（<code>D2</code>）</li>
            <li>VIP 保留无门槛取消（<code>C2</code>）</li>
            <li>灰度先放给非 VIP / 非新用户（<code>D4</code>）</li>
          </ul>
          <h3>OUT-OF-SCOPE</h3>
          <ul>
            <li>订单详情页不重写（前端冻结发版，<code>C3</code>）</li>
            <li>退款流程不动</li>
            <li>所有取消场景全覆盖（先做晚高峰）</li>
          </ul>

          <h2 id="requirements" data-no="03">需求锚点矩阵</h2>
          <p>02 产出的需求合同是后续设计的共同父约束；04 的结构对象与 05 的动线节点都必须先绑定到这里。</p>
          <table>
            <thead><tr><th>需求合同</th><th>来源</th><th>后端结构</th><th>前端动线</th></tr></thead>
            <tbody>
              <tr><td><code>REQ-1</code></td><td>O1 / S1 / S4 / P1</td><td><code>CancellationService</code>、<code>cancel-preview</code>、<code>cancel</code></td><td>P1 → R1 → P2 → R2</td></tr>
              <tr><td><code>REQ-2</code></td><td>S2 / S3 / C1 / Q4</td><td><code>FeeRule</code> 的首次免罚与 VIP 例外</td><td>C1 → P2B / E1</td></tr>
              <tr><td><code>REQ-3</code></td><td>NG1 / C3 / D4</td><td><code>cancellation_events</code>、<code>OrderCancelled</code></td><td>P3 成功态 + 审计结果</td></tr>
            </tbody>
          </table>

          <h2 id="data" data-no="04">数据模型</h2>
          <pre><code>{`orders
  + cancel_at  datetime?    (新增)
  + cancel_fee decimal(8,2) (新增)
  + status     enum         (扩展 'cancelled_with_fee')

cancellation_events    -- 新表
  id          bigint        PK
  order_id    fk            idx
  reason      varchar(64)
  fee_charged decimal(8,2)
  actor       enum          -- user / merchant / system
  at          datetime`}</code></pre>

          <div className="live-edit">
            <h2 id="api" data-no="05">服务与接口</h2>
            <p><code>CancellationService</code> 编排：校验 → 计费 → 落库 → 抛事件。具体接口：</p>
            <table>
              <thead><tr><th>接口</th><th>来源</th><th>请求</th><th>返回</th></tr></thead>
              <tbody>
                <tr><td><code>POST /orders/:id/cancel</code></td><td>D1</td><td><code>reason?</code></td><td><code>{`{ fee_cents, summary }`}</code></td></tr>
                <tr><td><code>POST /orders/:id/cancel-preview</code></td><td>D3</td><td>—</td><td><code>{`{ fee_cents, remain_free }`}</code></td></tr>
              </tbody>
            </table>
          </div>

          <h2 id="rules" data-no="06">规则</h2>
          <p><strong style={{ color: "var(--ink-1)" }}>FeeRule</strong>（D1 + D2 + C2 合成）：</p>
          <ul>
            <li><code>when</code> 用户角色 ≠ VIP <strong>且</strong> 本月已取消次数 ≥ 1</li>
            <li><code>and</code> 取消时间在下单后 1h 内</li>
            <li><code>then</code> 按梯度收费：(0-15min) ¥0 / (15-30min) ¥2 / (30-60min) ¥5</li>
            <li><code>except</code> 商家未备餐 → 一律 ¥0（合规 C1）</li>
          </ul>

          <h2 id="flow" data-no="07">前端动线（5 frames）</h2>
          <p>详见 <code>storyboard.json</code>。验收时按这 5 个 frame 走一遍，并检查每个 frame 是否仍绑定到对应 <code>REQ</code>。</p>
        </div>

        {/* Right: outline + validation + export */}
        <div className="sh-outline">
          <div>
            <div className="ttl">OUTLINE · 7 章</div>
            <div className="sh-outline-list">
              <div className="sh-out-item active">
                <span className="no">01</span>
                <span className="name">目标与成功标准</span>
                <span className="badge">3</span>
              </div>
              <div className="sh-out-item">
                <span className="no">02</span>
                <span className="name">范围与非范围</span>
                <span className="badge">7</span>
              </div>
              <div className="sh-out-item">
                <span className="no">03</span>
                <span className="name">需求锚点矩阵</span>
                <span className="badge">3</span>
              </div>
              <div className="sh-out-item">
                <span className="no">04</span>
                <span className="name">数据模型</span>
                <span className="badge">2</span>
              </div>
              <div className="sh-out-item">
                <span className="no">05</span>
                <span className="name">服务与接口</span>
                <span className="badge">2</span>
              </div>
              <div className="sh-out-item">
                <span className="no">06</span>
                <span className="name">规则 FeeRule</span>
                <span className="badge">1</span>
              </div>
              <div className="sh-out-item">
                <span className="no">07</span>
                <span className="name">前端动线</span>
                <span className="badge">5</span>
              </div>
            </div>
          </div>

          <div>
            <div className="ttl">PREFLIGHT · 校验</div>
            <div className="sh-validation">
              <div className="sh-val-item">
                <Icon name="check" size={13} cls="check" strokeWidth={2.5}/>
                <span>每个需求合同都有前后端引用</span>
                <span className="jump">3 / 3</span>
              </div>
              <div className="sh-val-item">
                <Icon name="check" size={13} cls="check" strokeWidth={2.5}/>
                <span>每个结构对象绑定需求合同</span>
                <span className="jump">8 / 8</span>
              </div>
              <div className="sh-val-item">
                <Icon name="check" size={13} cls="check" strokeWidth={2.5}/>
                <span>所有 API 都被动线引用</span>
                <span className="jump">2 / 2</span>
              </div>
              <div className="sh-val-item">
                <Icon name="check" size={13} cls="check" strokeWidth={2.5}/>
                <span>动线请求签名与 04 一致</span>
                <span className="jump">2 / 2</span>
              </div>
              <div className="sh-val-item">
                <Icon name="check" size={13} cls="check" strokeWidth={2.5}/>
                <span>无悬挂规则</span>
                <span className="jump">3 / 3</span>
              </div>
              <div className="sh-val-item">
                <Icon name="check" size={13} cls="check" strokeWidth={2.5}/>
                <span>验收清单覆盖所有 frame</span>
                <span className="jump">5 / 5</span>
              </div>
              <div className="sh-val-item">
                <Icon name="check" size={13} cls="check" strokeWidth={2.5}/>
                <span>所有矛盾已消解</span>
                <span className="jump">2 / 2</span>
              </div>
            </div>
          </div>

          <div className="sh-export">
            <h4>把三个文件递给 AI</h4>
            <p>需求合同、结构对象、动线节点都已连到同一份实现合同，可以直接导出给下一轮 AI。</p>
            <div className="btn-row">
              <button className="btn btn-sm primary"><Icon name="download" size={11}/> 下载包</button>
              <button className="btn btn-sm"><Icon name="copy" size={11}/> 拷 Prompt</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ShipCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>Atlas · Copilot</h3>
            <div className="meta">CLAUDE HAIKU · 看着文档</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text">在 <strong>交付</strong> · 3 docs · 追溯校验已通过</div>
      </div>

      <div className="copilot-body">
        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>合同已经从 02 的来源链 + 3 个需求合同 + 8 个结构对象 + 5 frames 自动拼好。</p>
            <p>04 和 05 现在都先回追到同一个 REQ，再落到 D1/D2/C2 等决策；AI 实现时不会只看到孤立的 UML 或页面流。</p>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">追溯校验通过</div>
                <div className="sug-tag">PREFLIGHT</div>
              </div>
              <div className="sug-body">
                REQ-1/2/3 都有后端结构、前端动线和验收项；R1 预览请求也已对齐 04 的接口签名。
              </div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">导出合同</button>
                <button className="btn btn-sm">查看矩阵</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">建议的下一轮 Prompt</div>
                <div className="sug-tag">PROMPT</div>
              </div>
              <div className="sug-body" style={{ fontFamily: "var(--font-mono)", fontSize: 11, lineHeight: 1.55, whiteSpace: "pre-wrap", color: "var(--ink-2)" }}>
                {`你是 Acme 后端工程师。先读 implementation-contract.md
+ graph-document.json，然后：
1) 在 orders 表加 cancel_at / cancel_fee...
2) 新建 CancellationService + FeeRule，跑完文档第 5 章
   的所有 5 条规则单测...`}
              </div>
              <div className="sug-actions">
                <button className="btn btn-sm primary"><Icon name="copy" size={11}/> 复制 Prompt</button>
              </div>
            </div>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body" style={{ color: "var(--ink-3)" }}>
            <p>导出后这个项目会进入"等 AI 干活"状态。你随时回来看 AI 生成的 PR，能直接对照 acceptance-checklist 验收。</p>
          </div>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-quickrow">
          <button className="quick">↻ 重生成合同</button>
          <button className="quick">复制 Prompt</button>
          <button className="quick">⬇ 下载包</button>
        </div>
        <div className="copilot-input">
          <Icon name="sparkle" size={14} cls="dim"/>
          <input placeholder="改一改某个章节…"/>
          <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
        </div>
      </div>
    </aside>
  );
}

window.ShipScreen = ShipScreen;
window.ShipCopilot = ShipCopilot;
