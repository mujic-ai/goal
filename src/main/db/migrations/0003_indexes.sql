create index ix_projects_updated on projects(updated_at desc) where deleted_at is null;

create unique index ux_briefs_project on briefs(project_id);

create index ix_anchors_project on anchors(project_id, kind, ord) where deleted_at is null;

create index ix_nodes_project_col on nodes(project_id, col, pos_y) where deleted_at is null;
create unique index ux_nodes_project_id on nodes(project_id, id);

create index ix_edges_project on edges(project_id) where deleted_at is null;
create index ix_edges_pair on edges(from_node, to_node) where deleted_at is null;

create index ix_acc_draft on acceptance_items(draft_id);
create index ix_acc_req on acceptance_items(req_id);

create unique index ux_requirements_project_id on requirements(project_id, id);

create unique index ux_structure_nodes_project_id on structure_nodes(project_id, id);
create index ix_structure_edges_project on structure_edges(project_id) where deleted_at is null;

create unique index ux_page_nodes_project_id on page_nodes(project_id, id);
create index ix_flow_edges_project on flow_edges(project_id) where deleted_at is null;

create unique index ux_doc_project_kind on deliverable_docs(project_id, kind);

create index ix_copilot_proj_stage on copilot_messages(project_id, stage, created_at);

