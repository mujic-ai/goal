/* global React, Icon */

const RD_SOURCE_GROUPS = [
  {
    title: "目标来源",
    items: [
      { id: "O1", kind: "anchor", title: "降低 24h 内取消订单占比", body: "本轮目标关注用户主动取消，不把商家履约失败混入同一口径。" },
    ],
  },
  {
    title: "场景与问题",
    items: [
      { id: "S2", kind: "scenario", title: "商家拒单", body: "商家拒单触发取消，却被算进用户取消率，导致复盘失真。" },
      { id: "P2", kind: "problem", title: "指标口径被污染", body: "惩罚用户会误伤；运营看不到真实主动取消改善。" },
    ],
  },
  {
    title: "疑问与约束",
    items: [
      { id: "C1", kind: "constraint", title: "未备餐前不得收费", body: "硬约束，未进入履约消耗前不能对用户做费用惩罚。" },
      { id: "Q4", kind: "question", title: "商家拒单是否绕过惩罚？", body: "需要明确 actor=merchant 时是否完全脱离用户取消规则。" },
    ],
  },
  {
    title: "已形成决策",
    items: [
      { id: "D2", kind: "decision", title: "先拆归因口径", body: "商家拒单 / 未备餐前取消先从用户主动取消里剥离，再决定是否进入惩罚策略。" },
    ],
  },
];

const RD_ATTACHMENTS = [
  { name: "merchant-reject-samples.xlsx", type: "样本", meta: "327 条 · 近 14 天", state: "已关联" },
  { name: "cancel_reason_mapping.csv", type: "口径", meta: "数据口径 v0.3", state: "待确认" },
  { name: "客服工单片段 · 5 条", type: "外链", meta: "km.sankuai.com / comment", state: "已关联" },
];

const RD_ACCEPTANCE = [
  "取消原因枚举新增 merchant_reject / user_cancel / system_timeout 三类。",
  "商家拒单不进入用户主动取消率与用户惩罚判断。",
  "历史报表保留旧口径，同时展示新旧差异。",
  "接口返回 actor、reason、is_user_responsible 三个字段。",
];

function RDSourceCard({ item }) {
  return (
    <div className={`rd-source-card ${item.kind}`}>
      <div className="rd-source-top">
        <span>{item.id}</span>
        <b>{item.kind}</b>
      </div>
      <h5>{item.title}</h5>
      <p>{item.body}</p>
    </div>
  );
}

function RDTextArea({ label, value, rows = 4 }) {
  return (
    <label className="rd-field">
      <span>{label}</span>
      <textarea rows={rows} defaultValue={value}/>
    </label>
  );
}

function RequirementDetailScreen() {
  return (
    <div className="rd">
      <div className="rd-strip">
        <div className="rd-strip-left">
          <span className="kicker mono">OPENED FROM 02B · R1 OUTPUT</span>
          <span className="rd-status ready"><Icon name="check" size={11} strokeWidth={2.25}/> 来源完整</span>
          <span className="rd-status"><Icon name="doc" size={11}/> PRD 草案</span>
          <span className="rd-status warn"><Icon name="warn" size={11}/> 1 个疑问待确认</span>
        </div>
        <div className="rd-strip-right">
          <button className="btn btn-sm ghost"><Icon name="history" size={11}/> 版本 3</button>
          <button className="btn btn-sm"><Icon name="link" size={11}/> 复制引用</button>
          <button className="btn btn-sm primary"><Icon name="arrow" size={11}/> 送入 03 评审</button>
        </div>
      </div>

      <div className="rd-layout">
        <aside className="rd-left">
          <div className="rd-panel-head">
            <div>
              <div className="tag">TRACE</div>
              <h4>来源信息</h4>
            </div>
            <span className="mono">5 + D2</span>
          </div>

          <div className="rd-source-list">
            {RD_SOURCE_GROUPS.map((group) => (
              <section key={group.title} className="rd-source-group">
                <div className="rd-group-title">{group.title}</div>
                {group.items.map((item) => <RDSourceCard key={item.id} item={item}/>)}
              </section>
            ))}
          </div>
        </aside>

        <main className="rd-editor">
          <div className="rd-editor-head">
            <div>
              <div className="tag">REQUIREMENT DETAIL</div>
              <h3>R1 · 取消归因细分</h3>
              <p>由 D2 决策生成。这里不是只看线索，而是把需求写成可评审、可交付、可追踪的 PRD 草案。</p>
            </div>
            <div className="rd-score">
              <span>PRD</span>
              <strong>72%</strong>
              <small>可进入评审</small>
            </div>
          </div>

          <div className="rd-title-row">
            <label>
              <span>需求名称</span>
              <input defaultValue="取消归因细分与统计口径拆分"/>
            </label>
            <label>
              <span>优先级</span>
              <select defaultValue="P0">
                <option>P0</option>
                <option>P1</option>
                <option>P2</option>
              </select>
            </label>
          </div>

          <RDTextArea
            label="一句话描述"
            rows={3}
            value={"为了避免商家拒单污染用户主动取消率，系统需要在取消链路中记录 actor 与 reason，并把商家原因从用户惩罚与核心指标中剥离。"}
          />

          <div className="rd-editor-grid">
            <RDTextArea
              label="背景与问题"
              rows={6}
              value={"当前取消事件只沉淀为统一 cancellation，商家拒单、系统超时、用户主动取消被混在同一个统计口径里。运营在复盘 24h 取消率时无法判断是真实用户行为变化，还是履约侧拒单带来的假波动。"}
            />
            <RDTextArea
              label="具体要做什么"
              rows={6}
              value={"1. 取消事件新增 actor、reason、is_user_responsible 字段。\n2. 取消流程根据触发方自动落入用户主动取消、商家拒单、系统超时三类。\n3. 指标面板默认看新口径，并保留旧口径对照。\n4. 用户惩罚判断只读取 is_user_responsible=true 的事件。"}
            />
          </div>

          <RDTextArea
            label="边界与非目标"
            rows={4}
            value={"本需求不处理取消费用展示、不新增商家申诉流程、不改变现有订单关闭时序。未备餐前不得收费仍由 D2 的约束链路继续挂载。"}
          />

          <div className="rd-prd-preview">
            <div>
              <span className="tag">PRD OUTLINE</span>
              <strong>背景 / 目标 / 规则 / 数据 / 验收</strong>
            </div>
            <button className="btn btn-sm"><Icon name="page" size={11}/> 生成评审版</button>
          </div>
        </main>

        <aside className="rd-right">
          <section className="rd-side-card decision">
            <div className="rd-card-title"><Icon name="decision" size={12}/> 决策摘要</div>
            <h5>D2 · 先拆归因口径</h5>
            <p>先解决“是不是用户责任”的判断，再决定惩罚与提示策略。需求只承接这个已收束结论。</p>
          </section>

          <section className="rd-side-card">
            <div className="rd-card-title"><Icon name="download" size={12}/> 外部附件</div>
            <div className="rd-attachment-list">
              {RD_ATTACHMENTS.map((file) => (
                <div key={file.name} className="rd-attachment">
                  <div className="rd-file-ico"><Icon name="doc" size={12}/></div>
                  <div>
                    <strong>{file.name}</strong>
                    <span>{file.type} · {file.meta}</span>
                  </div>
                  <em>{file.state}</em>
                </div>
              ))}
            </div>
            <button className="rd-attach-btn"><Icon name="plus" size={11}/> Attach 外部附件</button>
          </section>

          <section className="rd-side-card">
            <div className="rd-card-title"><Icon name="check" size={12}/> 验收口径</div>
            <div className="rd-check-list">
              {RD_ACCEPTANCE.map((item, index) => (
                <label key={item} className="rd-check">
                  <input type="checkbox" defaultChecked={index < 2}/>
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function RequirementDetailCopilot() {
  return (
    <aside className="copilot">
      <div className="copilot-head">
        <div className="who">
          <div className="avatar"/>
          <div>
            <h3>需求编辑助手</h3>
            <div className="meta">从 02b 的 R1 打开</div>
          </div>
        </div>
        <button className="btn btn-icon ghost" style={{ height: 28, width: 28 }}>
          <Icon name="dots" size={14}/>
        </button>
      </div>

      <div className="copilot-context">
        <div className="pulse"/>
        <div className="ctx-text"><strong>R1 · 取消归因细分</strong> · 正在写 PRD</div>
      </div>

      <div className="copilot-body">
        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <p>这一屏补上了双击需求后的承接页：左侧保留来源链，中间写具体需求，右侧放附件与验收口径。</p>
          </div>
        </div>

        <div className="msg-ai">
          <div className="ai-dot"/>
          <div className="ai-body">
            <div className="ai-suggestion">
              <div className="sug-head">
                <div className="sug-title">还缺一个字段确认</div>
                <div className="sug-tag">Q4</div>
              </div>
              <div className="sug-body">如果商家拒单由客服代操作，actor 应算 merchant 还是 support？这个会影响 is_user_responsible 的判定。</div>
              <div className="sug-actions">
                <button className="btn btn-sm primary">加到待确认</button>
                <button className="btn btn-sm">忽略</button>
              </div>
            </div>
          </div>
        </div>

        <div className="dc-queue-item">
          <div className="top">
            <span className="tag">下一步</span>
            <span className="imp hi">03</span>
          </div>
          <h5>送入评审锁定前需要满足</h5>
          <p style={{ margin: 0, fontSize: 11, color: "var(--ink-4)", lineHeight: 1.5 }}>
            来源完整、决策明确、PRD 正文可评审、附件已关联、验收口径可测试。
          </p>
        </div>
      </div>

      <div className="copilot-foot">
        <div className="copilot-quickrow">
          <button className="quick">补验收</button>
          <button className="quick">生成 PRD</button>
          <button className="quick">关联附件</button>
        </div>
        <div className="copilot-input">
          <Icon name="sparkle" size={14} cls="dim"/>
          <input placeholder="描述需求细节，Atlas 会写进对应段落..."/>
          <button className="send"><Icon name="send" size={12} strokeWidth={2.25}/></button>
        </div>
      </div>
    </aside>
  );
}

window.RequirementDetailScreen = RequirementDetailScreen;
window.RequirementDetailCopilot = RequirementDetailCopilot;
