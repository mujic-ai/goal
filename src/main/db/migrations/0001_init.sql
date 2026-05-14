create table projects (
  id            text primary key,
  name          text not null,
  goal          text,
  current_stage text not null default 'frame',
  is_seed       integer not null default 0,
  created_at    text not null,
  updated_at    text not null,
  deleted_at    text
);

create table stages (
  id          text primary key,
  no          text not null,
  short_name  text not null,
  zh_name     text not null,
  en_name     text not null,
  ord         integer not null
);

create table briefs (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  body        text not null,
  highlights  text not null default '[]',
  word_count  integer not null default 0,
  saved_at    text not null,
  version     integer not null default 1
);

create table anchors (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null,
  idx         text not null,
  title       text not null,
  body        text,
  fresh       integer not null default 0,
  ord         integer not null,
  created_at  text not null,
  updated_at  text not null,
  deleted_at  text
);

create table nodes (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  col         text not null,
  kind        text not null,
  state       text,
  title       text not null,
  body        text,
  pos_y       integer not null default 0,
  height      integer not null default 70,
  extra       text not null default '{}',
  created_at  text not null,
  updated_at  text not null,
  version     integer not null default 1,
  deleted_at  text
);

create table edges (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  from_node   text not null references nodes(id) on delete cascade,
  to_node     text not null references nodes(id) on delete cascade,
  weight      integer not null default 5,
  tone        text,
  created_at  text not null,
  updated_at  text not null,
  deleted_at  text
);

create table requirement_drafts (
  id            text primary key,
  project_id    text not null references projects(id) on delete cascade,
  source_node   text not null references nodes(id),
  name          text not null,
  priority      text not null default 'P1',
  one_liner     text,
  background    text,
  what_to_do    text,
  boundary      text,
  prd_score     integer not null default 0,
  status        text not null default 'draft',
  created_at    text not null,
  updated_at    text not null,
  version       integer not null default 1
);

create table requirements (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  draft_id    text references requirement_drafts(id),
  title       text not null,
  conclusion  text,
  demand      text,
  priority    text not null,
  state       text not null default 'ready',
  importance  integer not null default 50,
  urgency     integer not null default 50,
  axis_method text not null default 'imp_urg',
  locked_at   text,
  created_at  text not null,
  updated_at  text not null,
  version     integer not null default 1,
  deleted_at  text
);

create table req_sources (
  req_id      text not null references requirements(id) on delete cascade,
  source_id   text not null,
  source_kind text not null,
  is_shared   integer not null default 0,
  primary key (req_id, source_id)
);

create table decisions (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  title       text not null,
  body        text,
  created_at  text not null,
  updated_at  text not null
);

create table acceptance_items (
  id            text primary key,
  draft_id      text references requirement_drafts(id) on delete cascade,
  req_id        text references requirements(id) on delete cascade,
  text          text not null,
  checked       integer not null default 0,
  ord           integer not null
);

create table structure_nodes (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null,
  title       text not null,
  description text,
  fields      text not null default '[]',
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
  label         text,
  side_from     text,
  side_to       text,
  created_at    text not null,
  updated_at    text not null,
  deleted_at    text
);

create table structure_req_bindings (
  structure_node_id text not null references structure_nodes(id) on delete cascade,
  req_id            text not null references requirements(id) on delete cascade,
  decision_ids      text not null default '[]',
  primary key (structure_node_id, req_id)
);

create table page_nodes (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  kind        text not null,
  title       text not null,
  caption     text,
  meta        text,
  pos_x       integer not null default 0,
  pos_y       integer not null default 0,
  mini_ui     text,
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
  label       text,
  result      text,
  lane        text,
  path_d      text,
  created_at  text not null,
  updated_at  text not null,
  deleted_at  text
);

create table page_req_bindings (
  page_node_id text not null references page_nodes(id) on delete cascade,
  req_id       text not null references requirements(id) on delete cascade,
  contract     text,
  primary key (page_node_id, req_id)
);

create table deliverable_docs (
  id           text primary key,
  project_id   text not null references projects(id) on delete cascade,
  kind         text not null,
  filename     text not null,
  content      text not null,
  meta         text not null default '{}',
  generated_at text not null,
  version      integer not null default 1
);

create table preflight_results (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  rule_id     text not null,
  passed      integer not null,
  passed_n    integer not null default 0,
  total       integer not null default 0,
  details     text not null default '[]',
  ran_at      text not null
);

create table prompt_outputs (
  id           text primary key,
  project_id   text not null references projects(id) on delete cascade,
  kind         text not null default 'next-round',
  body         text not null,
  generated_at text not null
);

create table attachments (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  draft_id    text references requirement_drafts(id),
  filename    text not null,
  type        text,
  meta        text,
  url         text,
  rel_path    text,
  state       text not null default '已关联',
  created_at  text not null
);

create table copilot_messages (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  stage       text not null,
  role        text not null,
  body        text not null,
  suggestion  text,
  context_ref text,
  created_at  text not null
);

create table config_entries (
  key         text primary key,
  value       text not null,
  updated_at  text not null
);

create table seed_meta (
  key         text primary key,
  value       text not null
);

