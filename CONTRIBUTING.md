# Contributing to AgentTrace

Thank you for your interest in contributing to AgentTrace!

## Start here

1. Read the [Developer Guide](docs/developer-guide.md) for the architecture, event flow, repository map, and where common changes belong.
2. Run the [seeded demo](examples/demo/README.md) so you can see populated dashboard data without using a real transcript.
3. Fork the repository and create a feature branch.
4. Make focused changes with clear, concise commits.
5. Add or update tests for the behavior you changed.
6. Run the relevant verification suites before opening a pull request.

## Verification

Blood core:

```bash
cd crates/agenttrace-core
blood pkg fetch
blood check
blood lint
blood test
```

Dashboard:

```bash
cd apps/dashboard
npm install
npm run typecheck
npm test
npm run build
```

Full local verification on Windows with WSL2:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts\verify-all.ps1
```

## Contribution rules

- Never commit real transcripts, prompts, API keys, tokens, cookies, private source code, or local databases.
- Importer fixtures must be sanitized.
- Redaction changes need both secret cases and safe-value cases.
- API changes must update the REST API docs, dashboard API client/types, and API contract checker together.
- Benchmark claims must include date, environment, commit, workload, and clean/dirty working-tree status.

See `AGENTS.md` for the mandatory [Engineering Constitution & SDLC Execution Rules](AGENTS.md), and `docs/contributing/` for detailed guidelines including the [Agentic Engineering Workflow](docs/contributing/agentic-workflow.md) and [GitHub & Open-Source Growth Strategy](docs/contributing/github-strategy.md).
