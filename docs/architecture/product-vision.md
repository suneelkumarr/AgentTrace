# Product Vision & Differentiation

## Positioning

**AgentTrace is the local-first forensic debugger for AI coding agents.**

Generic AI observability is already crowded (Arize Phoenix, Langfuse, LangSmith) alongside vendor-neutral standards (OpenTelemetry, OpenInference). Rather than competing as another general-purpose cloud LLM observability platform, AgentTrace specializes in deep, local, forensic debugging of coding-agent sessions.

## Core Forensic Questions

AgentTrace is designed to answer:

- What exactly did the coding agent execute?
- What files did it change?
- Which tool call caused a failure?
- Did it repeat an operation unnecessarily?
- What happened before a failed execution?
- Can I reconstruct the entire session?
- Can I inspect everything without sending private source code to a cloud service?

## Product Principles

1. **Local-first and privacy-conscious** — All trace ingestion, storage, and inspection run locally by default so private source code never has to leave the developer's machine.
2. **Fast event ingestion** — Low-overhead local HTTP/IPC ingestion backed by the Blood core engine.
3. **Full execution history and replay** — Complete session reconstruction, file-change tracking, and pre-failure context.
4. **Open standards and extensible SDKs** — OpenTelemetry and JSONL compatibility with lightweight Python and Node.js SDKs.
5. **Agent-specific debugging** — Purpose-built detection for coding-agent failure modes, repeated operations, and tool-call errors.
