# 02 · 数据模型 + SQLite Schema

> 与 [00-prd.md §7](./00-prd.md) 数据对象层级配套；接口契约见 [01-architecture.md §4](./01-architecture.md)。
> 数据库通过 **better-sqlite3** + **kysely** 访问，迁移文件版本化。
>
> **原型对应文件**：本文档定义的实体来自原型各 jsx 文件中的常量数组（用作 seed）：
> - `OKR_TREE` ← `express-yourself-html/src/screens/frame.jsx`
> - `BS_COLUMNS` / `BS_NODE_DATA` / `BS_LINKS` / `BS_OUTPUTS` / `OUTPUT_TREE` / `GENERATED_REQUIREMENTS` ← `express-yourself-html/src/screens/brainstorm.jsx`
> - `RD_SOURCE_GROUPS` / `RD_ATTACHMENTS` / `RD_ACCEPTANCE` ← `express-yourself-html/src/screens/requirement-detail.jsx`
> - `DEMAND_DECISIONS` / `METHOD_TABS` / `SHARED_SOURCES` ← `express-yourself-html/src/screens/decide.jsx`
> - `REQUIREMENT_ANCHORS` / `NODES` / `EDGES` ← `express-yourself-html/src/screens/architect.jsx`
> - `FLOW_NODES` / `FLOW_EDGES` / `BUILDER_PAGES` / `REQUIREMENT_BINDINGS` / `STATE_ROWS` / `FLOW_CATALOG` ← `express-yourself-html/src/screens/storyboard.jsx`
> - `STAGES` 字典 ← `express-yourself-html/src/shell.jsx`
>
> Seed 实现详见 §8。

---

## 1. 设计原则

1. **单源可追溯**：每个下游对象都通过 `sources` 关联表反查到上游对象（M/S/G/O/KR/NG/R/D）。
2. **图友好**：节点表与边表分离，所有图形（02 桑基 / 04 结构 / 05 动线 / 00 星座）共用 (node, edge) 模型。
3. **阶段隔离**：每张业务表都带 `stage` 列（与 6 阶段一致），方便按阶段查询/校验。
4. **软删除**：`deleted_at` 列；列表查询默认 `where deleted_at is null`。
5. **乐观锁**：`updated_at` + `version` 列，写入时 `where version = ?` 防覆盖。
6. **可序列化导出**：所有节点表的 `extra` JSON 列承载阶段特有字段（避免频繁迁移）。

---

## 2. 实体清单（与原型对象一一对应）

| 表名 | 对应原型对象 | 出现阶段 |
|---|---|---|
| `projects` | Project | 全部 |
| `stages` | Stage（6 个固定）| 全部 |
| `briefs` | 01 Frame Brief | 01 |
| `anchors` | 01 案由锚点（BigGoal/Boundary/Unknown） | 01 / 01b |
| `nodes` | M / S / C / G / O / KR / NG / R | 02 / 02b |
| `edges` | 02 桑基连线 | 02 |
| `requirements` | REQ-N（锁定后的需求合同） | 03+ |
| `req_sources` | REQ ↔ 上游来源映射 | 03+ |
| `decisions` | D-N（D1/D2 等） | 02c / 03 / 04 |
| `attachments` | 外部附件 | 02c |
| `acceptance_items` | 验收口径条目 | 02c / 06 |
| `structure_nodes` | 04 结构对象 | 04 |
| `structure_edges` | 04 连线 | 04 |
| `structure_req_bindings` | 结构对象 ↔ REQ | 04 |
| `page_nodes` | 05 动线节点 | 05 |
| `flow_edges` | 05 连线 | 05 |
| `page_req_bindings` | 动线节点 ↔ REQ | 05 |
| `deliverable_docs` | 06 三份交付文档 | 06 |
| `preflight_results` | 06 校验记录 | 06 |
| `copilot_messages` | LUI 对话历史 | 全部 |
| `config_entries` | 设置项 | 全局 |
| `seed_meta` | 标记示例项目是否已创建 | 全局 |

---

## 3. 表 Schema（SQLite 方言）

> 所有 `id` 用 ULID（26 字符可排序字符串），主键 `text primary key`。
> 时间统一 ISO8601 字符串（UTC）。

### 3.1 项目与阶段

```sql
create table projects (
  id            text primary key,
  name          text not null,
  goal          text,                    -- 大目标（冗余自 frame, 用于全景图）
  current_stage text not null default 'frame',
  is_seed       integer not null default 0,
  created_at    text not null,
  updated_at    text not null,
  deleted_at    text
);

create index ix_projects_updated on projects(updated_at desc) where deleted_at is null;

create table stages (
  -- 静态字典：6 行 + 1 行 overview，初始化时 seed
  id          text primary key,    -- 'frame' | 'brainstorm' | ...
  no          text not null,       -- '01' .. '06'
  short_name  text not null,
  zh_name     text not null,
  en_name     text not null,
  ord         integer not null
);
```

### 3.2 01 Frame

```sql
create table briefs (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  body        text not null,                   -- 全文
  highlights  text not null default '[]',      -- JSON: [{type:'pick'|'keep', start, end}]
  word_count  integer not null default 0,
  saved_at    text not null,
  version     integer not null default 1
);
create unique index ux_briefs_project on briefs(project_id);

create table anchors (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null,             -- 'big_goal' | 'boundary' | 'unknown'
  idx         text not null,             -- 'G0' | 'B1' | 'Q' ...
  title       text not null,
  body        text,
  fresh       integer not null default 0,
  ord         integer not null,
  created_at  text not null,
  updated_at  text not null,
  deleted_at  text
);
create index ix_anchors_project on anchors(project_id, kind, ord) where deleted_at is null;
```

### 3.3 02 Brainstorm

```sql
create table nodes (
  id          text primary key,           -- 业务前缀 ID: 'M0' / 'S1' / ...
  project_id  text not null references projects(id) on delete cascade,
  col         text not null,              -- 'material' | 'scene' | 'cluster' | 'goal' | 'krng' | 'demand'
  kind        text not null,              -- 细分: 'material' | 'scene' | 'constraint' | 'cluster' | 'goal' | 'kr' | 'ng' | 'demand'
  state       text,                       -- 'ready' | 'draft' | 'candidate' | 'explore' | 'blocked' (按 kind 取值)
  title       text not null,
  body        text,
  pos_y       integer not null default 0, -- 02 内部 Y 坐标（X 由 col 决定）
  height      integer not null default 70,
  extra       text not null default '{}', -- JSON 扩展（KR 的 metric/suffix/ai 等）
  created_at  text not null,
  updated_at  text not null,
  version     integer not null default 1,
  deleted_at  text
);
create index ix_nodes_project_col on nodes(project_id, col, pos_y) where deleted_at is null;

create table edges (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  from_node   text not null references nodes(id) on delete cascade,
  to_node     text not null references nodes(id) on delete cascade,
  weight      integer not null default 5,
  tone        text,                       -- 'material' | 'cluster' | 'goal' | 'kr' | 'ng' | 'demand' | 'shared' | 'constraint'
  created_at  text not null,
  updated_at  text not null,
  deleted_at  text
);
create index ix_edges_project on edges(project_id) where deleted_at is null;
create index ix_edges_pair on edges(from_node, to_node) where deleted_at is null;
```

### 3.4 02b 派生视图

派生视图（OKR 树、需求草案）**不再单独建表**，由 `nodes` + `edges` 实时聚合（见 §6 查询）。
"锁定输出" 时把当前快照写入下方 `requirements` + `decisions` 表。

### 3.5 02c 写需求

```sql
create table requirement_drafts (
  -- 02c PRD 草案；锁定后才进入 requirements 表
  id            text primary key,
  project_id    text not null references projects(id) on delete cascade,
  source_node   text not null references nodes(id),  -- 来自 02 哪个 demand 节点
  name          text not null,
  priority      text not null default 'P1',          -- P0/P1/P2
  one_liner     text,
  background    text,
  what_to_do    text,
  boundary      text,
  prd_score     integer not null default 0,           -- 0-100
  status        text not null default 'draft',        -- draft | review-ready
  created_at    text not null,
  updated_at    text not null,
  version       integer not null default 1
);

create table acceptance_items (
  id            text primary key,
  draft_id      text references requirement_drafts(id) on delete cascade,
  req_id        text references requirements(id) on delete cascade,
  text          text not null,
  checked       integer not null default 0,
  ord           integer not null
);
create index ix_acc_draft on acceptance_items(draft_id);
create index ix_acc_req on acceptance_items(req_id);
```

### 3.6 03 Decide

```sql
create table requirements (
  id          text primary key,           -- 'REQ-1' / 'REQ-2' ...
  project_id  text not null references projects(id) on delete cascade,
  draft_id    text references requirement_drafts(id),
  title       text not null,
  conclusion  text,
  demand      text,
  priority    text not null,              -- P0/P1/P2 (or "P1 / 待 Q1")
  state       text not null default 'ready', -- ready | blocked | later
  importance  integer not null default 50,   -- 0-100，决定矩阵 Y
  urgency     integer not null default 50,   -- 0-100，决定矩阵 X
  axis_method text not null default 'imp_urg', -- 当前评审方法
  locked_at   text,
  created_at  text not null,
  updated_at  text not null,
  version     integer not null default 1,
  deleted_at  text
);

create table req_sources (
  req_id      text not null references requirements(id) on delete cascade,
  source_id   text not null,             -- 任意来源 ID（M/S/C/O/K/N/Q/D 等）
  source_kind text not null,             -- 'material' | 'scene' | ...
  is_shared   integer not null default 0,
  primary key (req_id, source_id)
);

create table decisions (
  id          text primary key,           -- 'D1' / 'D2' / 'D3' / 'D4'
  project_id  text not null references projects(id) on delete cascade,
  title       text not null,
  body        text,
  created_at  text not null,
  updated_at  text not null
);
```

### 3.7 04 Architect

```sql
create table structure_nodes (
  id          text primary key,           -- 'tbl-orders' / 'svc-cancel' ...
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null,              -- 'table' | 'service' | 'api' | 'event' | 'rule'
  title       text not null,
  description text,
  fields      text not null default '[]', -- JSON: [["id","bigint"], ...]
  pos_x       integer not null default 0,
  pos_y       integer not null default 0,
  created_at  text not null,
  updated_at  text not null,
  version     integer not null default 1,
  deleted_at  text
);

create table structure_edges (
  id            text primary key,
  project_id    text not null references projects(id) on delete cascade,
  from_node     text not null references structure_nodes(id) on delete cascade,
  to_node       text not null references structure_nodes(id) on delete cascade,
  label         text,                     -- 'reads/writes' | 'calls' | 'exposes' | ...
  side_from     text,                     -- 'l'|'r'|'t'|'b'
  side_to       text,                     -- 同上
  created_at    text not null,
  updated_at    text not null,
  deleted_at    text
);

create table structure_req_bindings (
  structure_node_id text not null references structure_nodes(id) on delete cascade,
  req_id            text not null references requirements(id) on delete cascade,
  decision_ids      text not null default '[]', -- JSON: ['D1','D2']
  primary key (structure_node_id, req_id)
);
```

### 3.8 05 Storyboard

```sql
create table page_nodes (
  id          text primary key,           -- 'P1' / 'A1' / 'R1' / 'C1' / 'S1' / 'E1' ...
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null,              -- 'page' | 'action' | 'request' | 'condition' | 'state' | 'branch'
  title       text not null,
  caption     text,
  meta        text,
  pos_x       integer not null default 0,
  pos_y       integer not null default 0,
  mini_ui     text,                       -- v1: 文字描述; v2: html string
  selected    integer not null default 0,
  created_at  text not null,
  updated_at  text not null,
  version     integer not null default 1,
  deleted_at  text
);

create table flow_edges (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  from_node   text not null references page_nodes(id) on delete cascade,
  to_node     text not null references page_nodes(id) on delete cascade,
  label       text,                       -- 'tap' | 'preview' | '可取消' | '4xx/5xx' ...
  result      text,                       -- 一句话描述跳转结果
  lane        text,                       -- 'action' | 'request' | 'condition' | 'state'
  path_d      text,                       -- 可选: 自定义 SVG path
  created_at  text not null,
  updated_at  text not null,
  deleted_at  text
);

create table page_req_bindings (
  page_node_id text not null references page_nodes(id) on delete cascade,
  req_id       text not null references requirements(id) on delete cascade,
  contract     text,                      -- 'D3 触发' | 'C1 例外' ...
  primary key (page_node_id, req_id)
);
```

### 3.9 06 Ship

```sql
create table deliverable_docs (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null,              -- 'contract' | 'graph' | 'acceptance'
  filename    text not null,              -- 'implementation-contract.md' ...
  content     text not null,
  meta        text not null default '{}', -- JSON: {wordCount, sections, version, ...}
  generated_at text not null,
  version     integer not null default 1
);
create unique index ux_doc_project_kind on deliverable_docs(project_id, kind);

create table preflight_results (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  rule_id     text not null,              -- 'req-binding' | 'struct-binding' | ...
  passed      integer not null,
  passed_n    integer not null default 0,
  total       integer not null default 0,
  details     text not null default '[]', -- JSON
  ran_at      text not null
);

create table prompt_outputs (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null default 'next-round',
  body        text not null,
  generated_at text not null
);
```

### 3.10 附件、对话、配置

```sql
create table attachments (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  draft_id    text references requirement_drafts(id),
  filename    text not null,
  type        text,                       -- '样本' | '口径' | '外链' ...
  meta        text,
  url         text,                       -- 外链 URL
  rel_path    text,                       -- 本地文件相对路径
  state       text not null default '已关联',
  created_at  text not null
);

create table copilot_messages (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  stage       text not null,              -- 'overview'|'frame'|...
  role        text not null,              -- 'user' | 'ai'
  body        text not null,              -- 文本或 JSON 字符串
  suggestion  text,                       -- JSON: {title, tag, body, acceptLabel?}
  context_ref text,                       -- 例如 'page:P2' / 'node:R1'
  created_at  text not null
);
create index ix_copilot_proj_stage on copilot_messages(project_id, stage, created_at);

create table config_entries (
  key         text primary key,
  value       text not null,              -- JSON
  updated_at  text not null
);

create table seed_meta (
  key         text primary key,
  value       text not null
);
```

---

## 4. ID 命名约定

| 前缀 | 含义 | 例 |
|---|---|---|
| `M` | Material | M0, M1 |
| `S`（02）| Scene | S1, S2 |
| `C`（02）| Constraint | C1 |
| `G` | Cluster | G1, G2 |
| `O` | Objective | O1, O2 |
| `KR`/`K` | Key Result | KR 1.1, K1 |
| `NG`/`N` | Non-Goal | NG 2.x, N1 |
| `Q` | Question | Q1, Q4 |
| `R` | Requirement Draft（02 / 02b / 02c）| R1, R2, R3 |
| `D` | Decision | D1, D2 |
| `REQ-N` | 锁定后的需求合同 | REQ-1, REQ-2 |
| `P` | Page | P1, P2, P2B, P3 |
| `A` | Action | A1, A2 |
| `R`（05）| Request | R1, R2（不同上下文，按表区分） |
| `C`（05）| Condition | C1, C2 |
| `S`（05）| State | S1 |
| `E` | Error / fallback | E1 |

ID 由前端在创建时生成，遵循 "前缀 + 自增数字 / 自增点号" 规则；主键仍是 ULID（数据库唯一性），业务 ID 存在 `id` 同字段。

---

## 5. 关键约束

1. **同一 project 内业务 ID 唯一**：在 `nodes`、`structure_nodes`、`page_nodes`、`requirements` 上设组合唯一索引 `(project_id, id)`。
2. **`stage` 列与 `stages` 字典外键**（用 trigger / app 层校验，SQLite 外键开启）。
3. **删除节点时联动**：边 ON DELETE CASCADE；req_sources / bindings 同样 CASCADE。
4. **写入 transaction**：所有"推进到下一阶段"的复合写入必须在单个 sqlite transaction 中。
5. **`version` 乐观锁**：UPDATE 必带 `where version = :prevVersion`；冲突时返回 409 → 渲染端拉最新覆盖。

---

## 6. 关键查询模式

### 6.1 来源链反查（Trace）
> 给定一个 REQ，列出所有上游 M / S / G / O / KR / NG / Q。

```sql
-- 直接来源
select rs.source_id, rs.source_kind
from req_sources rs
where rs.req_id = :req;

-- 递归归并到 02 节点
with rec as (
  select rs.source_id as id, rs.source_kind as kind, 1 as depth
  from req_sources rs where rs.req_id = :req
  union all
  select e.from_node, n.kind, r.depth + 1
  from rec r
  join edges e on e.to_node = r.id and e.deleted_at is null
  join nodes n on n.id = e.from_node and n.deleted_at is null
  where r.depth < 6
)
select distinct id, kind from rec;
```

### 6.2 派生 OKR 树（02b）
```sql
-- O 节点 + 其上游 KR/NG（通过 edge）
select o.*,
  (select json_group_array(json_object('id', k.id, 'title', k.title))
   from edges e join nodes k on k.id = e.from_node
   where e.to_node = o.id and k.kind = 'kr' and e.deleted_at is null) as krs,
  (select json_group_array(json_object('id', n.id, 'title', n.title))
   from edges e join nodes n on n.id = e.from_node
   where e.to_node = o.id and n.kind = 'ng' and e.deleted_at is null) as ngs
from nodes o
where o.project_id = :pid and o.kind = 'goal' and o.deleted_at is null
order by o.id;
```

### 6.3 06 Preflight 7 项（节选）
```sql
-- 1. 每个需求合同都有前后端引用
select r.id,
  exists(select 1 from structure_req_bindings where req_id = r.id) as has_struct,
  exists(select 1 from page_req_bindings where req_id = r.id) as has_page
from requirements r where r.project_id = :pid and r.deleted_at is null;

-- 2. 每个结构对象绑定 REQ
select s.id, exists(select 1 from structure_req_bindings where structure_node_id = s.id) as bound
from structure_nodes s where s.project_id = :pid and s.deleted_at is null;

-- 3. 所有 API 都被动线引用
select s.id from structure_nodes s
where s.project_id = :pid and s.kind = 'api'
  and not exists(
    select 1 from page_nodes p
    where p.kind='request' and p.caption like '%' || s.title || '%'
  );
```

---

## 7. 迁移文件命名

```
src/main/db/migrations/
├── 0001_init.sql
├── 0002_seed_stages.sql
├── 0003_indexes.sql
└── README.md
```

每次发版前 `0xxx_*.sql` 严格只增不改；运行时 `migrations` 表记录已应用版本。

---

## 8. Seed 数据

首次启动若 `seed_meta('seeded')` 不存在：
1. 创建项目 `Reservation v2 — late-cancel policy`，`is_seed = 1`。
2. 按 `_appendix-original-spec.md` 各阶段示例数据写入：
   - 01 Brief 全文 + 4 案由锚点。
   - 02 26 个节点 + 27 条边。
   - 02 派生视图（O1/O2 + KR/NG 自动从 edge 推导）。
   - 03 锁定 R1/R2/R3 → REQ-1/2/3 + D1~D4。
   - 04 8 个结构节点 + 7 条边 + 全部 REQ 绑定。
   - 05 12 个动线节点 + 12 条边 + REQ 绑定。
   - 06 由生成器现场生成 3 份 doc。
3. 写入 `seed_meta('seeded', '2025-...')`。

设置页提供"重置示例项目"按钮。

---

## 9. 备份与导出

- **手动备份**：设置页"导出整个项目"→ zip 包含 SQLite 子集（仅当前 project）+ 附件 + 3 份 deliverable doc。
- **导入**：解压并合并；同 ID 冲突时弹出选择"覆盖 / 重命名 / 跳过"。
- v2：iCloud 同步、自动云备份。
