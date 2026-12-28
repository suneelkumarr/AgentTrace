# AgentTrace Demo Data

This folder contains a small, synthetic dataset for trying AgentTrace without importing a real coding-agent session.

The demo includes:

- Three canonical projects: `demo-web`, `demo-api`, and `demo-ml`
- Completed sessions with LLM, tool, file, command, error, and exception events
- Repeated test commands for the Intelligence view
- A fake command-line token (`DEMO_ONLY_NOT_A_SECRET`) so users can verify that AgentTrace stores it as `[REDACTED]`
- The bundled Claude Code, Codex, and OpenCode sample transcripts, imported by the seed script

## Seed the demo

Build the core first, then run:

```bash
bash scripts/seed-demo.sh /tmp/agenttrace-core demo.db
/tmp/agenttrace-core serve --db demo.db --port 8080
```

In another terminal, start the dashboard:

```bash
cd apps/dashboard
npm install
npm run dev
```

Open <http://127.0.0.1:5173>.

The seed script is safe to run more than once against the same database: duplicate events are ignored by event ID.
