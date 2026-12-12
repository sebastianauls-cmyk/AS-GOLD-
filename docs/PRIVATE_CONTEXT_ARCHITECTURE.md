# Private context architecture — proposed decision, 2026-12-12

Use owner-controlled PostgreSQL as the authoritative store. Adopt temporal knowledge graph principles without adding a mandatory external memory vendor. Optional pgvector retrieval is supplementary, never the sole path for historical recall.

## Boundaries
- Keep original files in their current Drive folders; retain stable source IDs, revision IDs and source locators. Read-only ingestion by explicit authorization.
- No personal data, credentials, embeddings or real case fixtures in Git. Synthetic fixtures only.
- Private personal analysis is separate from case evidence, shared workspaces, public research and exports. Explicit owner authorization and database RLS; deny guests and unrelated users.
- Existing synthetic/anonymized production test boundary remains intact. No real-data rollout before separate privacy and security acceptance.
- For strict local mode all extraction, embedding and inference run on owner-controlled hardware; no external model calls, telemetry or silent fallback. Existing cloud mode is not equivalent to local mode.

## Design
- Versioned sources and append-only observations (subject to authorized erasure), entity IDs, reviewed aliases, typed relationships, project IDs, event time vs recording time, provenance and verification status.
- Ingestion is idempotent and reports inaccessible sources, pagination gaps, stale indexes and deletions. No assumption of unrestricted ChatGPT history access; explicit export/import or authorized source integration.
- Retrieval unions exact entity/alias matches, authorized chronological history, full-text matches, relationship traversal and optional semantic ranking. Broad personal review must account for every authorized project and time bucket; never silently truncate.
- Distinguish source-backed facts, statements, hypotheses and superseded claims; preserve conflicts and chronology. Never merge identities solely by name.
- Independent coverage audit compares retrieved source inventory and mandatory historical topics against the generated answer; failed checks trigger bounded repair or explicit incompleteness.
- Backups encrypted, restoration and deletion propagation tested.

## Release gate
Synthetic regression tests must cover old vs recent events, renamed entities, multiple roles, small practical contributions, financial attribution, conflicting sources, corrections, duplicate imports, denied cross-owner and cross-project access, guest denial, missing source pages, stale index, revoked access, local-mode network denial, backup restoration, and actual end-to-end ingestion/retrieval/answer coverage. No known failing reproducible test at release. No claim of universal correctness.

## Alternatives evaluated
- https://supabase.com/docs/guides/ai/hybrid-search
- https://github.com/pgvector/pgvector
- https://github.com/getzep/graphiti
- https://github.com/mem0ai/mem0/blob/main/docs/open-source/overview.mdx

Decision is an architecture proposal, not proof of implementation or production readiness. Existing privateContextHistory projection and synthetic tests are a foundation only.
