# ADR-002: Identity Scoping and Trace Granularity

**Status:** Accepted
**Date:** 2026-12-28

## Context

AgentTrace stores projects, sessions, traces, spans, and events in SQLite tables keyed by globally unique IDs. Provider transcripts use provider-local identifiers: the same session or message ID can legitimately appear in different providers, and the same provider session ID can appear under different projects. Without scoping, imports can be deduplicated incorrectly or overwrite each other's session, trace, and span rows.

Provider transcripts are also message/part streams rather than explicit operation traces. They do not consistently provide separate trace IDs, span start/end pairs, or stable operation IDs for every tool call.

## Decision

### Provider identity

Provider importers construct AgentTrace IDs as follows:

| Field | Format |
|---|---|
| `session_id` | `<provider>:<project_id>:<provider_session_id>` |
| `trace_id` | `<provider>:<project_id>:<provider_session_id>` |
| `event_id` | `<provider>:<project_id>:<provider_session_id>:<provider_event_id>` |
| `span_id` | `<provider>:<project_id>:<provider_session_id>:<provider_event_id>` |
| `parent_span_id` | `<provider>:<project_id>:<provider_session_id>:<provider_parent_event_id>` |

The project segment uses the importer's resolved project ID, including its local default when the transcript does not provide one.

### Canonical identity

Canonical JSONL and SDK producers own their IDs. AgentTrace does not rewrite canonical `event_id`, `session_id`, `trace_id`, `span_id`, or `parent_span_id` values, because rewriting would break external correlation, idempotent re-ingestion, and references held by the producer.

Canonical producers must therefore namespace their IDs, preferably with a stable source or project prefix. If two canonical producers emit the same IDs for different work, AgentTrace will treat them as the same entities; this is a documented producer contract rather than something ingestion silently repairs.

### Trace and span granularity

For provider imports in v0.1:

- One provider session maps to one trace.
- One provider message/part maps to one span.
- Provider parent links become span parent links.

Canonical events are not constrained this way: a canonical producer may emit multiple traces per session and multiple events per span.

This keeps provider import deterministic and preserves the transcript tree without inventing operation boundaries that the source does not state.

## Consequences

- The same provider-local session/event IDs can be imported for different providers and projects without collision.
- Re-importing the same provider transcript remains idempotent because the scoped IDs are deterministic.
- Existing databases may contain older provider IDs without the project segment. Those rows are not migrated automatically; re-importing into the same database can create a second, newly scoped copy. Users upgrading should either start from a fresh database or delete and re-import affected provider sessions.
- Provider trace detail is session-level, and the waterfall is a message/part tree rather than a true operation-duration tree.
- Canonical ID collisions remain possible when producers do not follow the namespacing contract.

## Revisit when

Revisit this decision if any of the following becomes true:

- A provider transcript format supplies stable trace/operation IDs and reliable start/end pairing.
- Tool-use/tool-result pairing can be inferred deterministically across supported provider versions.
- AgentTrace needs composite database keys or first-class provider/project identity columns.
- Canonical producers cannot be relied on to namespace IDs, requiring an explicit ingestion namespace option.
