# Agentic Engineering Workflow

AgentTrace is developed using an agentic engineering workflow governed by the canonical [Engineering Constitution & SDLC Execution Rules](../../AGENTS.md). All contributors and AI coding agents (Antigravity and Claude Code) must follow `AGENTS.md` on every task.

## Roles & Responsibilities

| Role | Responsibilities |
|---|---|
| **Architect** | Architecture, design decisions, and technical specifications |
| **Implementer** | Blood engine, APIs, and frontend |
| **Tester** | Unit tests, property tests, and integration tests |
| **Reviewer** | Code quality, security, and performance |
| **Documenter** | README, examples, and developer documentation |

## Execution Rules

1. **Explicit Acceptance Criteria:** Every milestone must define explicit acceptance criteria before implementation begins.
2. **Verification Gate:** All AI-generated code must pass automated tests and code/security/performance review before merging.
3. **Local-First Build & Priority:** Build locally first on **Windows + WSL2 Ubuntu** using **Antigravity** and **Claude Code**. Get the **Blood core** (`crates/agenttrace-core/`) working and verified before investing time in the web dashboard (`apps/dashboard/`).
