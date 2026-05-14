# Atlas SQLite Migrations

Migration files are append-only and run in lexical order.

- `0001_init.sql`: all v1 tables from `docs/02-data-model.md §3`.
- `0002_seed_stages.sql`: fixed stage dictionary.
- `0003_indexes.sql`: indexes and uniqueness constraints.

