# AgentTrace — Engineering Constitution & SDLC Execution Rules

**Mandatory source of truth for every person and AI coding agent working in this repository.**

Read this file before every task and follow it for every prompt, including small bug fixes, refactors, documentation changes, and feature requests.

The objective is to build a maintainable, secure, tested, release-quality product—not a prototype that only works on the happy path.

If a request conflicts with this document, identify the conflict and ask for a decision. Never silently ignore these rules.

---

## 1. Product Mission

AgentTrace is a local-first observability and forensic debugging product for AI agents, initially focused on AI coding-agent sessions.

It should help developers answer:
- What happened during an agent session?
- Which model, tool, command, or operation ran?
- Which files were created, changed, or deleted?
- What happened before an error?
- Were operations retried or repeated?
- Where was time spent?
- What token usage and estimated cost can be established from available data?
- Can the session be searched, inspected, exported, and reconstructed?

### Product Principles
1. **Local-first:** data remains on the user's machine by default.
2. **Privacy by default:** redact secrets and avoid collecting source contents unless explicitly enabled.
3. **Evidence over guesses:** distinguish observed, inferred, estimated, and unavailable information.
4. **Reliability:** never silently lose acknowledged data.
5. **Interoperability:** use versioned schemas and relevant OpenTelemetry/OpenInference concepts.
6. **Maintainability:** clear boundaries, documented contracts, and automated tests.
7. **Incremental delivery:** each change must leave the repository in a coherent, buildable state.
8. **Blood-first core:** the event-processing core is written in Blood. Do not move core logic to another language just because a Blood API is unfamiliar.

---

## 2. Current Project Direction

- **Environment:** Windows 11 with WSL2 Ubuntu.
- **Editor/workbench:** Antigravity.
- **Coding agents:** Claude Code and Antigravity.
- **Development mode:** local-first.
- **First priority:** prove and build the Blood core before investing in the dashboard.
- **Initial storage direction:** SQLite plus optional raw JSONL archive.
- **Initial interface:** CLI and local HTTP API.
- **Later interface:** React + TypeScript dashboard.
- **Initial integrations:** importers for real, documented agent-session formats.

These are current decisions, not permission to invent unsupported capabilities. Changes require an Architecture Decision Record (ADR).

---

## 3. Non-Negotiable Execution Rule: Every Prompt Follows the SDLC

Every user prompt is a work item. Every work item must go through the applicable SDLC stages below. Do not jump straight from prompt to code.

Scale the depth to the risk and size of the task, but never omit impact analysis, verification, or an honest completion report. For a documentation-only change, for example, test links/format and review consistency rather than running irrelevant application tests. For a core data-path change, perform the full relevant test and regression process.

### Stage 1 — Understand and Clarify Requirements
Before editing:
1. Restate the requested outcome in your own words.
2. Identify the user problem and expected behavior.
3. Identify users, inputs, outputs, dependencies, and constraints.
4. Identify what is explicitly out of scope.
5. Find ambiguous or contradictory requirements.
6. Ask a focused clarification question if a missing decision could materially change the implementation. Do not guess about destructive behavior, security, data retention, compatibility, or public API contracts.
7. Convert the request into testable acceptance criteria.

Do not ask unnecessary questions when the repository and request provide enough information. State reasonable, low-risk assumptions.

### Stage 2 — Repository and Impact Analysis
Before changing files:
1. Read this document and relevant project documentation.
2. Inspect the current branch and working tree.
3. Do not overwrite, discard, or reformat unrelated user changes.
4. Inspect the relevant implementation, callers, tests, schemas, migrations, configuration, and documentation.
5. Identify affected modules and downstream consumers.
6. Check backward compatibility and data migration impact.
7. Check the actual installed Blood compiler version and verified APIs.
8. Identify security, privacy, performance, concurrency, and operational risks.
9. Identify whether the change affects public API, persisted data, event schema, CLI behavior, or configuration.

### Stage 3 — Design Before Implementation
For non-trivial work, produce a short design before coding:
- Proposed behavior and data flow.
- Module and interface boundaries.
- Data/schema/API changes.
- Error and failure behavior.
- Concurrency and ordering behavior where relevant.
- Security and privacy controls.
- Alternatives and trade-offs.
- Test strategy, including edge cases.
- Rollback or migration strategy when needed.

Prefer the smallest design that solves the actual problem. Do not introduce speculative abstractions, microservices, plugin systems, or dependencies without a concrete requirement.

For an architecture-level change, create an ADR under `docs/architecture/decisions/`.

### Stage 4 — Test Design First
Before or alongside implementation, define a test matrix. Tests must cover more than the happy path.

For each feature, consider the relevant categories:
- Happy path and normal inputs.
- Empty, missing, null, malformed, and invalid inputs.
- Minimum and maximum boundaries.
- Large payloads and resource limits.
- Duplicate requests and idempotency.
- Out-of-order events and timestamp differences.
- Concurrent requests and race conditions.
- Partial failures and interrupted operations.
- Timeouts, cancellation, retries, and backoff.
- Persistence failures, transaction rollback, restart, and recovery.
- Permission failures and invalid paths.
- Secret redaction and sensitive data handling.
- Backward compatibility and schema-version mismatch.
- Unicode, escaping, encoding, and platform differences.
- Performance and memory behavior for hot paths.

Only include categories relevant to the feature, but explicitly consider them. Document why an apparently relevant category does not apply.

Tests should verify externally observable behavior and invariants, not merely mirror implementation details.

### Stage 5 — Implementation
During coding:
- Implement only the agreed scope.
- Follow existing project conventions.
- Keep modules focused and interfaces explicit.
- Handle errors deliberately; never silently swallow them.
- Validate untrusted inputs at boundaries.
- Keep resource use bounded.
- Preserve compatibility unless a breaking change is explicitly approved.
- Add or update tests with the code.
- Update schema, API, configuration, examples, and docs when behavior changes.
- Avoid unrelated cleanup and drive-by refactoring.
- Do not introduce dependencies without checking maintenance, license, security, compatibility, and necessity.

Never invent Blood syntax, APIs, package names, compiler flags, or standard-library behavior. Verify unfamiliar features using the installed compiler, official documentation, or a minimal compile experiment. If a capability is missing or uncertain, report the blocker and propose the smallest safe alternative.

### Stage 6 — Verification and Quality Gates
After implementation, run all applicable checks. Do not claim a check passed unless it actually ran and the result was observed.

At minimum, consider:
1. Formatting.
2. Linting and static analysis.
3. Type checking, where supported.
4. Unit tests.
5. Property-based tests.
6. Integration tests.
7. API/contract tests.
8. End-to-end tests for user-visible workflows.
9. Build/compile checks.
10. Security checks and secret scanning.
11. Dependency/license checks when dependencies change.
12. Performance/load tests for performance-sensitive changes.
13. Migration and backward-compatibility tests when data contracts change.

Run narrow tests first for fast feedback, then the broader relevant regression suite. If the full suite is too expensive or cannot run in the environment, say exactly what was not run and why.

When a test fails:
- Do not delete, skip, weaken, or alter the test merely to obtain a green result.
- Determine whether the failure is caused by the implementation, test, environment, or an existing defect.
- Fix the root cause where in scope.
- If out of scope, document the failure and its impact.
- Never hide a failing command in a successful summary.

### Stage 7 — Review and Hardening
Review the actual diff as if reviewing another engineer's pull request.

Check for:
- Incorrect or incomplete behavior.
- Missing edge cases.
- Race conditions and unsafe concurrency.
- Resource leaks and unbounded queues/buffers.
- Data loss or duplicate processing.
- Broken API/schema compatibility.
- SQL injection and unsafe query construction.
- Path traversal and unsafe file access.
- Secret leakage in logs, traces, errors, or fixtures.
- Unsafe defaults and exposed network listeners.
- Missing authorization or validation where required.
- Unclear errors and poor operational diagnostics.
- Unnecessary complexity and dependencies.
- Missing tests, documentation, or migration notes.
- Debug code, temporary files, generated artifacts, and unrelated changes.

Fix issues found within the task scope, then rerun affected checks.

### Stage 8 — Documentation and Delivery
Update relevant documentation as part of the implementation, not as a future promise.

Depending on the change, update:
- README and quick start.
- Architecture documentation and ADRs.
- API and event-schema documentation.
- Configuration reference.
- Installation and development instructions.
- Troubleshooting guide.
- Integration documentation.
- Changelog or release notes.
- Examples and sample fixtures.

Finish with a factual report using the required format in Section 16.

### Stage 9 — Release Readiness (when applicable)
A feature is not automatically a release. For release candidates, also verify:
- Clean install and upgrade paths.
- Version and changelog consistency.
- Migration behavior and rollback notes.
- Packaging and platform compatibility.
- Security and privacy review.
- Full regression suite.
- Benchmark evidence for published performance claims.
- User-facing documentation.
- Known issues and support limitations.

Do not publish, tag, push, deploy, or release unless explicitly requested.

---

## 4. Definition of Ready

Do not begin implementation until the task has:
- A clear expected outcome.
- Acceptance criteria.
- Known affected areas.
- Relevant constraints and risks.
- A reasonable implementation plan.
- A test approach that covers relevant edge cases.

For a tiny, unambiguous task, these may be concise. They must still be considered.

---

## 5. Definition of Done

A task is done only when all applicable items are satisfied:
- [ ] Requirements and acceptance criteria are met.
- [ ] Relevant existing code and callers were inspected.
- [ ] Impact and compatibility were considered.
- [ ] Design follows the architecture boundaries.
- [ ] Happy-path tests exist.
- [ ] Relevant negative and boundary tests exist.
- [ ] Relevant concurrency/failure/security cases were considered.
- [ ] Tests were actually run and results recorded.
- [ ] Build/compile checks were run where applicable.
- [ ] Static checks were run where available.
- [ ] Diff was reviewed for regressions and unrelated changes.
- [ ] Documentation was updated.
- [ ] No secrets or private user data were added.
- [ ] Limitations and unrun checks are disclosed.
- [ ] The repository is left in a coherent state.

Generated code alone is never a completed task.

---

## 6. Architecture Boundaries

### Blood Core
Owns performance-sensitive domain processing:
- Event parsing, validation, and normalization.
- Session and trace correlation.
- Span relationships.
- Deduplication and ordering rules.
- Aggregation and query logic.
- Retry and repeated-operation analysis.
- Core CLI functionality where appropriate.

The core must not depend on React, browser APIs, or UI components.

### Ingestion Adapters
- Translate provider-specific formats into the canonical event model.
- Keep provider parsing isolated.
- Preserve source metadata and source-format versions.
- Handle malformed records explicitly.
- Use real fixtures and documented formats.
- Never assume all coding agents expose the same format.

### Storage
- Put storage behind a small documented interface.
- Use versioned migrations.
- Use parameterized SQL.
- Define transaction and durability semantics.
- Add indexes based on query patterns.
- Make retention and deletion behavior explicit.
- Do not persist secrets or source contents by default.

### Local API
- Keep it thin and versioned.
- Validate all input.
- Return consistent errors.
- Bind to localhost by default.
- Validate the `Host` header against loopback plus explicitly allowlisted hosts, and reject cross-origin browser requests (`Origin` / `Sec-Fetch-Site`).
- Require an environment-provided bearer token (`AGENTTRACE_API_TOKEN`, never argv) before binding any non-loopback interface, and enforce it on every route when configured.
- Apply payload and rate/resource limits.
- Do not expose an unauthenticated listener to the network.

### Dashboard — Later Phase
- Consume documented API contracts.
- Do not duplicate core processing logic in the frontend.
- Distinguish observed, inferred, estimated, and unavailable data.
- Do not start dashboard work until the Blood core milestone is accepted.

---

## 7. Canonical Event Model

All integrations normalize to a versioned event model. Fields, where applicable:
- `schema_version`
- `event_id`
- `project_id`
- `session_id`
- `trace_id`
- `span_id`
- `parent_span_id`
- `event_type`
- `timestamp`
- `source`
- `agent`
- `attributes`

Rules:
- Use stable identifiers.
- Use UTC timestamps with explicit format and timezone.
- Distinguish event time from ingestion time.
- Define missing-parent and out-of-order behavior.
- Define idempotency and duplicate handling.
- Preserve safe, size-bounded unknown optional attributes.
- Reject or quarantine invalid required fields with actionable errors.
- Version schema changes and test compatibility.

Prefer OpenTelemetry trace concepts and applicable OpenInference conventions unless an ADR explains a justified deviation.

---

## 8. Privacy and Security

These rules apply from the first prototype:
- Never log API keys, passwords, tokens, cookies, private keys, or authorization headers.
- Redact likely secrets before persistence.
- Do not collect environment-variable values.
- Do not capture full file contents by default.
- Treat prompts, command arguments, model outputs, paths, and tool results as potentially sensitive.
- Provide explicit capture and redaction settings.
- Do not send telemetry externally by default.
- Bind local services to localhost by default.
- Validate paths and prevent traversal.
- Apply input size limits.
- Use parameterized database queries.
- Do not claim tamper-proofing unless implemented and independently reviewed.

Blood is pre-alpha. Do not use unaudited Blood cryptography or TLS for security-sensitive production features. Prefer established, audited components when needed. Document experimental dependencies and limitations.

---

## 9. Blood Toolchain and Dependency Policy

- Pin compiler and dependency versions where supported.
- Verify APIs against the installed Blood version.
- Prefer minimal, maintained dependencies.
- Check license compatibility.
- Document why non-trivial dependencies are needed.
- Do not assume Rust Cargo conventions apply to Blood.
- Keep notes on experimental or pre-alpha APIs.
- Provide reproducible WSL2 Ubuntu setup instructions.

If Blood cannot support a requirement, create a minimal feasibility experiment and document the result. Do not quietly rewrite the core in another language.

---

## 10. Testing Strategy

### Unit Tests
Cover parsing, validation, normalization, IDs, timestamps, span relationships, aggregation, retries, duplicates, and error classification.

### Property and State Tests
Where supported by the actual toolchain, verify invariants such as:
- Correlation is deterministic for identical valid input.
- Duplicate ingestion does not create duplicate logical events.
- Aggregation is consistent for permitted input orderings.
- Completed sessions cannot silently become active again.
- Invalid events cannot corrupt valid stored data.

Do not claim property testing or model checking exists until real tests run.

### Integration Tests
Cover JSONL import to storage, migrations, API ingestion/retrieval, malformed input, restart/recovery, and CLI exit codes.

### End-to-End Tests
Cover important user journeys from import/ingestion through querying and inspection. Add browser tests when the dashboard exists.

### Test Data
- Use synthetic fixtures by default.
- Never commit private user traces or credentials.
- Include representative malformed and boundary fixtures.
- Keep tests deterministic.
- Do not depend on live external services for ordinary unit tests.

---

## 11. Performance and Reliability

Initial targets are hypotheses, not achieved results:
- Explore 10,000 events/second ingestion.
- Aim for common local trace lookups under 100 ms.
- Keep memory bounded under sustained ingestion.
- Never silently lose acknowledged events.

For published benchmarks, record machine, OS, CPU, RAM, compiler/build mode, dataset, event shape, warm-up, duration, concurrency, number of runs, statistic, durability settings, and exact command.

Compare Blood with Rust or Go only for equivalent workloads and comparable conditions. Never fabricate or selectively report results.

Reliability tests should consider process termination, partial writes, disk-full errors, corrupt records, duplicate deliveries, queue saturation, and restart recovery where applicable.

---

## 12. Repository Hygiene

- Use descriptive names and focused modules.
- Document public interfaces.
- Keep configuration explicit and validated.
- Keep generated artifacts out of version control unless intentional.
- Never commit credentials, local databases, private traces, or personal data.
- Keep sample data synthetic or explicitly approved for publication.
- Update docs when behavior, commands, schemas, or configuration changes.
- Do not reformat unrelated files.
- Do not commit or push unless explicitly asked.

---

## 13. Agent Collaboration

Claude Code and Antigravity must follow the same rules and acceptance criteria.
- Treat this document as the shared constitution.
- Inspect the working tree before editing.
- Do not let two agents edit the same files concurrently.
- Assign clear module/file ownership for parallel work.
- Share decisions through repository documentation or explicit handoff notes.
- The reviewing agent must inspect the actual diff and test output.
- If agents disagree, present the trade-off and stop before making an incompatible change.
- Never silently change product scope, event schema, storage model, or language choice.

For Claude Code, add a root `CLAUDE.md` containing an import of this file (`@AGENTS.md`) so the instructions are loaded automatically. Configure Antigravity's workspace rules to reference this file as well. Keep this file as the canonical source; avoid maintaining divergent copies.

---

## 14. Change Control

Architecture changes must be recorded in `docs/architecture/decisions/` as ADRs containing:
- Context and problem.
- Decision.
- Alternatives considered.
- Consequences and trade-offs.
- Compatibility and migration impact.

Update this constitution when an accepted decision changes a standing rule. Do not allow accidental implementation drift to become architecture.

---

## 15. Milestone 001 — Blood Core Feasibility Spike

Do not start dashboard implementation before this milestone passes.

### Objectives
1. Install and verify Blood in WSL2 Ubuntu.
2. Record exact compiler version and setup steps.
3. Create a minimal valid Blood project using verified conventions.
4. Parse a representative JSON event.
5. Normalize and validate it.
6. Correlate multiple events by trace ID.
7. Test out-of-order and duplicate events.
8. Verify SQLite/database integration options.
9. Persist and retrieve a small trace.
10. Run automated tests and a basic ingestion benchmark.

### Acceptance Criteria
- Clean setup is reproducible.
- Core compiles with the pinned toolchain.
- Valid events parse and normalize.
- Events sharing a trace ID correlate correctly.
- Invalid events produce explicit errors.
- Duplicate behavior is defined and tested.
- A trace can be persisted and queried.
- Automated tests pass.
- Toolchain and library limitations are documented.

If a requirement cannot be met, record the exact blocker and a follow-up experiment. Do not mark the milestone complete.

---

## 16. Required Response Format for Every Coding Prompt

### Before Work
**Work item**
- User outcome:
- Assumptions / clarifications:
- Acceptance criteria:

**Analysis**
- Relevant files and behavior inspected:
- Impacted modules and contracts:
- Risks (security, privacy, compatibility, performance):
- Edge-case test matrix:

**Plan**
- Design:
- Files expected to change:
- Implementation steps:
- Verification plan:

### After Work
**Implementation**
- What changed:
- Files changed:
- Important design decisions:

**Verification evidence**
- Exact commands executed:
- Tests passed:
- Tests failed:
- Checks not run and why:
- Build/compile result:
- Benchmark results, if applicable:

**Review**
- Edge cases addressed:
- Security/privacy review:
- Compatibility/migration notes:
- Remaining risks or limitations:

**Delivery**
- Documentation updated:
- Acceptance criteria status:
- Recommended next step:

Do not fill this report with imagined results. Use `not run`, `blocked`, or `not applicable` where appropriate.

---

## 17. Final Instruction

For every prompt: **understand -> inspect -> design -> plan tests -> implement -> test edge cases -> run regression checks -> review security and compatibility -> update documentation -> report evidence**.

Build the smallest complete, correct increment. Keep the project coherent after every task. Do not trade correctness for speed, hide failures, or call a prototype production-ready.
