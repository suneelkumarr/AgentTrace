# ADR-004: HTTP Authentication and Browser Boundary

## Context

AgentTrace is local-first and binds the HTTP API to `127.0.0.1` by default. The API can read traces, ingest events, export reports, and delete sessions. Before this decision it had no authentication, Host validation, Origin validation, or fetch-metadata checks. That left two gaps:

1. A malicious website could attempt simple cross-origin requests to the loopback API, and DNS rebinding could make a public hostname resolve to loopback.
2. Explicit `--host 0.0.0.0` exposed the full read/write/delete API to the network without authentication. Docker also uses `0.0.0.0` inside the core container, although Compose publishes it only on host loopback.

## Decision

- Validate the `Host` header on every HTTP request. By default only `127.0.0.1`, `localhost`, and `[::1]` are allowed, with any port. Operators may add exact hostnames or IP addresses through the comma-separated `AGENTTRACE_ALLOWED_HOSTS` environment variable. Wildcards are not supported.
- If an `Origin` header is present, its hostname must be loopback or an explicitly allowed host. Malformed origins and the opaque `null` origin are rejected.
- Reject `Sec-Fetch-Site: cross-site` for every route except `GET /v1/health`.
- Read an optional API token only from `AGENTTRACE_API_TOKEN`; never accept it as a command-line argument because argv is commonly visible in process listings.
- If a token is configured, require `Authorization: Bearer <token>` on every route, including health. Compare tokens without early exit on the first differing byte.
- Refuse to start with `--host 0.0.0.0` unless a valid token is configured. Tokens must be 32–256 characters and use only letters, digits, `.`, `_`, `-`, or `~`, which also makes the token safe to inject through dashboard reverse proxies.
- Keep loopback mode usable without a token for the bundled dashboard and SDKs, protected by the Host/Origin/fetch-metadata boundary above.
- Docker Compose requires `AGENTTRACE_API_TOKEN`, passes it to the core, and lets nginx inject the Authorization header when proxying dashboard requests. The Vite development proxy does the same from its server-side environment. The browser never receives the token.
- Python and Node SDKs accept an API token and otherwise read `AGENTTRACE_API_TOKEN` from their environment.

## Alternatives considered

- **Require a token even on loopback by default:** stronger against other local processes, but it would break the zero-configuration local dashboard/SDK workflow and require token distribution to every local producer. Operators who want that posture can set `AGENTTRACE_API_TOKEN` while staying on loopback.
- **Allow unauthenticated `0.0.0.0` behind a warning:** rejected because a warning does not close the network exposure.
- **CORS allowlisting alone:** rejected because CORS does not stop simple cross-origin requests from being sent, does not authenticate network clients, and does not stop DNS rebinding.
- **Cookies/sessions:** rejected for this local API because bearer tokens work uniformly for SDKs, scripts, and reverse proxies without introducing CSRF-prone ambient browser credentials.

## Consequences and compatibility

- Existing loopback dashboard and SDK flows continue to work without configuration.
- Existing `--host 0.0.0.0` deployments must set `AGENTTRACE_API_TOKEN` and update clients to send the bearer token. This is an intentional breaking security change.
- Docker Compose now fails fast when `AGENTTRACE_API_TOKEN` is unset instead of starting an unauthenticated core container.
- Remote access by LAN hostname/IP requires both the token and adding that exact host to `AGENTTRACE_ALLOWED_HOSTS`.
- Other local processes can still call the loopback API when no token is configured. This residual risk is documented; setting a token on loopback removes it for processes that do not know the token.
- Rate limiting is not added by this decision. Existing body-size limits, pagination clamps, and localhost defaults remain in place; authenticated network deployments should still be placed behind appropriate network controls.
