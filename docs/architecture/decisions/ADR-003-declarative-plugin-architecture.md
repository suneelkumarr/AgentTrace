# ADR-003: Declarative Plugin Architecture

## Status

Accepted

## Context

AgentTrace needs an extension path for additional agent-session formats without weakening its local-first privacy model. Loading arbitrary third-party code into the Blood core would create a large trust boundary: a plugin could read local files, access the network, bypass redaction, or persist prompts and secrets. Blood is also pre-alpha, so a stable native or WASM plugin ABI cannot be assumed.

The existing importer boundary is already narrow: provider-specific records are translated into canonical v1 `AgentEvent` values, then validation and redaction run before persistence.

## Decision

AgentTrace plugins are declarative importer manifests, not executable code.

- A plugin manifest is JSON with `schema_version: "1.0"`, a stable ID, name, numeric `major.minor.patch` version, `kind: "importer"`, and `input_format: "jsonl"`.
- Mappings select scalar fields from each JSON object using bounded dotted paths.
- Attribute mappings and constants may add operational metadata only. Sensitive source fields and attribute names, including prompts, reasoning, tool output, tokens, credentials, cookies, authorization data, and environment data, are rejected.
- `source` and `source_format` are reserved and assigned by AgentTrace.
- Session, trace, event, span, and parent-span IDs are scoped by plugin ID and project ID to prevent collisions with built-in providers or other plugins.
- Every transformed event passes through the same canonical validation and redaction pipeline as built-in importers before persistence.
- Manifest size, input line size, attribute count, constant count, and imported line count are bounded.
- External plugins are loaded only from a manifest path explicitly supplied to the local CLI. The HTTP API and MCP server do not accept or execute plugin manifests.
- Built-in canonical, Claude Code, Codex, and OpenCode importers are exposed through the same plugin registry descriptors.

## Alternatives Considered

### Native or scripting plugins

Rejected for the first plugin architecture. Arbitrary code would require sandboxing, capability permissions, signing, resource limits, ABI versioning, and a security review disproportionate to the current product stage.

### External subprocess plugins

Deferred. A subprocess protocol could support complex formats later, but it still needs process isolation, timeouts, output bounds, environment control, and explicit user consent. It should not be introduced implicitly through the importer path.

### Compile-time-only importers

Rejected as the only extension path. It is safe, but every new simple JSONL format would require changing and releasing the Blood core.

## Consequences

- Simple JSONL formats can be imported without modifying AgentTrace.
- Complex stateful formats still require a built-in importer or a future explicitly sandboxed plugin protocol.
- Plugin authors cannot bypass canonical event validation, ID scoping, or redaction.
- Manifest compatibility is versioned independently from the canonical event schema.
- A future executable plugin system requires a new ADR covering sandboxing, permissions, signing, resource limits, and failure behavior.

## Compatibility and Migration

Existing import formats and CLI behavior are unchanged. `agenttrace-core import --plugin <manifest>` is additive and mutually exclusive with `--format`. No storage schema or canonical event contract changes are required.
