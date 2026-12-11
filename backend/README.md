# PADI API

The Go backend for My PADI uses the standard `net/http` package and PostgreSQL for persistent data. Requires Go 1.22 or later.

## Run locally

To start the frontend and backend together, run `npm run dev` from the
repository root. The launcher reads `backend/.env` as data and passes its
settings only to Go. A My PADI backend already running on the selected port is
reused; restart it to load changed backend environment settings.
`PADI_HTTP_ADDR` chooses the backend address;
`PADI_FRONTEND_PORT` chooses Expo's port. `npm run migrate` loads the same
backend environment and applies migrations explicitly before startup.

The direct Go command below reads settings from the current process
environment; it does not load `.env` on its own.

From the repository root:

```sh
cd backend
go run ./cmd/api
```

The default HTTP address is `:8080`. Set `PADI_HTTP_ADDR` to choose another address:

```sh
PADI_HTTP_ADDR=127.0.0.1:9090 go run ./cmd/api
```

Set `DATABASE_URL` to enable and verify the PostgreSQL connection at startup. `PADI_DATABASE_URL` is accepted as a legacy alias:

```sh
DATABASE_URL='postgres://padi:password@localhost:5432/padi?sslmode=disable' go run ./cmd/api
```

Run schema migrations explicitly before enabling AI models; API startup never applies schema changes:

```sh
cd backend
DATABASE_URL='postgres://localhost:5432/padi?sslmode=disable' go run ./cmd/migrate
```

## Multi-model AI foundation

For the focused real-account check of all four providers, use the
[free-provider verification workflow](../docs/provider-verification.md).
`go run ./cmd/verifyproviders --env-file .env --catalog-only` checks catalogues
without generating responses. Full verification requires the account keys,
confirmed free access, approved models, and the PostgreSQL usage ledger.

The Go backend provides a provider-neutral generation interface, configurable model registry and routing roles, bounded timeouts/retries, fallback, circuit breaking, and usage/cost telemetry. The active text plan is Z.ai → Groq → OpenRouter → Agnes. A legacy Gemini adapter remains in the codebase but is not part of this route. PADI's agreed provider responsibilities and the difference between planned and implemented capabilities are documented in [the AI provider responsibilities agreement](../docs/ai-provider-responsibilities.md). Runtime model IDs and credentials remain environment-configured; no model registry is enabled by default.

Configure approved free model IDs and API-key environment variable names without putting credentials in the JSON:

```sh
export ZAI_API_KEY='your-secret'
export GROQ_API_KEY='your-secret'
export OPENROUTER_API_KEY='your-secret'
export AGNES_API_KEY='your-secret'
export PADI_AI_APPROVED_FREE_MODELS='zai:glm-4.7-flash,groq:openai/gpt-oss-20b,openrouter:nvidia/nemotron-3.5-lightning:free,agnes:agnes-3.0-flash'
export PADI_AI_MODELS='[{"id":"zai-primary","provider":"zai","model":"glm-4.7-flash","api_key_env":"ZAI_API_KEY"},{"id":"groq-fast","provider":"groq","model":"openai/gpt-oss-20b","api_key_env":"GROQ_API_KEY"},{"id":"openrouter-backup","provider":"openrouter","model":"nvidia/nemotron-3.5-lightning:free","api_key_env":"OPENROUTER_API_KEY"},{"id":"agnes-fallback","provider":"agnes","model":"agnes-3.0-flash","api_key_env":"AGNES_API_KEY"}]'
export PADI_AI_PRIMARY_MODEL='zai-primary'
export PADI_AI_FAST_MODEL='groq-fast'
export PADI_AI_BACKUP_MODEL='openrouter-backup'
export PADI_AI_REASONING_MODEL='agnes-fallback'
```

Use `provider` values `zai`, `groq`, `openrouter`, and `agnes` for the current text route; the legacy `gemini` adapter remains supported by code but is intentionally not configured here. Providers use their standard API endpoint when `endpoint` is omitted. Z.ai currently accepts only `glm-4.7-flash` with `ZAI_API_KEY`, using `https://api.z.ai/api/paas/v4/chat/completions`. Every configured model must exactly match an operator-approved `provider:model-id` entry in `PADI_AI_APPROVED_FREE_MODELS`; this allowlist is not a live price feed, so verify pricing, quotas, and terms regularly. Configure `PADI_AI_PRIMARY_MODEL`, `PADI_AI_FAST_MODEL`, `PADI_AI_BACKUP_MODEL`, and `PADI_AI_REASONING_MODEL` as shown: all text tasks try primary → fast → backup → final fallback. In this plan those roles mean Z.ai → Groq → OpenRouter → Agnes; task labels and complexity do not change provider priority. The final fallback currently uses the legacy `REASONING_MODEL` setting name. Provider errors can retry the same model within its configured retry limit; HTTP 429 skips retries and advances immediately. Cancellation and local usage-ledger failures remain terminal. The router applies shared PADI system instructions to all providers. Callers should assign task labels through trusted Go logic, not accept model output as authorization. Requests can opt into JSON with `structured_output: true`; the router rejects non-JSON responses, but callers must still validate task-specific fields. The selected model must support JSON mode. Optional fields include `timeout_ms`, `retries` (0–2), and input/output cost per million tokens. Secrets are loaded only from the named environment variables and are not logged.

The registry is loaded and validated at startup. The generation service is exposed to mobile chat only through the authenticated `/v1/chat` endpoint; the provider adapters are contract-tested with local HTTP test servers, but live provider quality, outage behavior against each vendor, and provider/model assignments still require evaluation with configured credentials.

When `PADI_AI_MODELS` is configured, API startup requires `DATABASE_URL` and the persistent PostgreSQL usage ledger; otherwise it exits with an error. PADI applies per-provider caps of 20 requests/day, 300 requests/month, 25,000 reserved token units/day, and 250,000/month. Reserved units are the UTF-8 prompt byte count plus the output-token ceiling; actual provider input/output token usage is recorded separately. These are conservative PADI-side caps, not vendor free-tier guarantees. The protected chat API returns quota exhaustion explicitly and the app displays the error. Real PostgreSQL integration tests passed against a disposable database, including migrations, rollback, all four caps, and concurrent requests. See [the quota verification results](../docs/postgresql-quota-verification.md).

Keep database credentials out of source control. For local UI/API work without PostgreSQL, the server can still start without `DATABASE_URL`; `/health` remains available, while `/readyz` returns HTTP 503 until the database is configured and reachable. If a database URL is configured but the connection fails, startup exits with an error.

## Phone authentication and real chat

### Account-owned personal memory

Apply migrations before restarting the API. Migration 9 adds account-owned
memory facts and opt-in settings. Memory defaults to off; new facts require
explicit approval. The app's Memory screen connects review, creation,
correction, pause, deletion, and the master switch to authenticated APIs.
Relevant active facts may be added to AI requests only when enabled.

Memory changes advance a revision and prevent older recalled replies from
re-entering follow-up context. Existing transcripts remain local. See the
[memory API, limits, and verification results](../docs/personal-memory-verification.md).
Saving facts through conversation remains a future feature.

### Temporary development usage-cap bypass

To test extended conversations without PADI's daily/monthly request and token
caps, set these values in `backend/.env` and restart the backend:

```sh
PADI_ENV='development'
PADI_DEV_BYPASS_AI_USAGE_LIMITS='true'
```

The API and provider verifier continue reserving and recording usage in
PostgreSQL. Existing counters are preserved; no provider allowance is reset.
Provider rate limits, approved free-model checks, authentication, and request
timeouts still apply. Provider throttling has a distinct `provider_rate_limited`
API error, separate from PADI's `usage_limit_reached` error.

The switch defaults to false and is rejected outside `development`. Set it to
`false` and restart to restore PADI's normal caps against the preserved usage.
The proposed three-hour work/rest schedule is not implemented.

### Phone and password sign-in

The app has no OTP, SMS, or phone-verification integration. Users select a
country dialing code, enter a local phone number, and create or sign in with a
password. Registration also collects a full name and date of birth. The client
combines the dialing code and local number into E.164 before calling the API.
Passwords require at least 6 characters and can use up to 72 UTF-8 bytes.
The backend stores bcrypt hashes. On iOS/Android,
sessions are stored with Expo SecureStore. Browser preview uses per-tab
`sessionStorage`.

Apply migrations before starting the API:

```sh
cd backend
DATABASE_URL='postgres://localhost:5432/padi?sslmode=disable' go run ./cmd/migrate
```

```sh
export DATABASE_URL='postgres://localhost:5432/padi?sslmode=disable'
export PADI_CORS_ORIGINS='http://localhost:8081'
```

Configure the mobile app's public API address in `frontend/.env`. A physical
phone must use a backend host reachable over the network; `localhost` on the
phone means the phone itself. Set `PADI_CORS_ORIGINS` to the exact web-app
origins needed. Keep database credentials and AI provider keys out of the
frontend.

Endpoints:

- `POST /v1/auth/register` with `full_name`, `date_of_birth` (`YYYY-MM-DD`), `phone_number` (E.164), and `password`; returns a bearer session.
- `POST /v1/auth/login` with `phone_number` and `password`; invalid credentials use a generic response.
- `POST /v1/auth/password` with `current_password` and `password`, authenticated by the current bearer session.
- `POST /v1/auth/reset-password` accepts `phone_number`, `date_of_birth` and the new `password`. When both account details match, it updates the password, revokes the account’s sessions and returns 204.
- `POST /v1/auth/logout` with `Authorization: Bearer <token>`.
- `POST /v1/chat` with the bearer token and recent user/assistant `messages`; returns `reply`.

Authentication attempts are limited to 10 per phone number and 30 per source IP
per 15 minutes. Sessions are revocable and expire after 30 days. Existing
accounts created before passwords can use the same recovery form to set their
first password. The source IP is taken from
the direct connection; do not trust arbitrary forwarded-IP headers. If
deploying behind a proxy, configure the proxy and rate-limit boundary
deliberately.

The chat endpoint validates roles and payload size, rejects unauthenticated requests, and calls the Go AI router with provider-neutral PADI instructions, approved-model checks, fallback, and PostgreSQL usage limits. Follow-up context uses successful authenticated exchanges belonging to the same account and memory revision. Relevant explicitly approved, active memories may be included when account memory is enabled. Local greetings, simulated messages, unrelated data, and other device preferences are excluded. Conversation history remains on the phone; approved memory facts are stored separately in PostgreSQL. Submitted context is forwarded to the configured AI provider, as disclosed in the app.

## Health endpoint

```sh
curl --fail-with-body --include http://localhost:8080/health
```

A successful `GET /health` returns HTTP 200 with `Content-Type: application/json`:

```json
{"status":"ok","service":"padi-api"}
```

This endpoint confirms that the HTTP process is running. It does not check PostgreSQL, AI services, or any other external dependency.

## Readiness endpoint

```sh
curl --fail-with-body --include http://localhost:8080/readyz
```

`GET /readyz` returns HTTP 200 with `{"status":"ready","service":"padi-api"}` when PostgreSQL is reachable. It returns HTTP 503 with `{"status":"not_ready","service":"padi-api"}` when PostgreSQL is not configured or cannot be reached. The connection check has a 2-second request timeout. `/ready` remains as a compatibility alias.

Other methods on `/health`, `/readyz`, and `/ready`, including `HEAD`, return HTTP 405 with `Allow: GET`. Unregistered paths return HTTP 404. Error responses use the standard library's plain-text format.

## Format and verify

Run from `backend/`:

```sh
gofmt -w cmd/api internal/ai internal/auth internal/config internal/database internal/httpapi
go test ./...
go vet ./...
```

Tests cover AI model configuration, routing, fallback, circuit breaking, telemetry, provider adapter request/response contracts, password authentication/session logic, protected chat authorization and validation, profile validation, health and readiness responses, unavailable database behavior, unsupported methods, unknown routes, embedded migration ordering, database connection-string validation, and environment-based configuration. PostgreSQL authentication/usage integration tests run only when `PADI_TEST_DATABASE_URL` points to a disposable database.

To opt into the PostgreSQL connection integration test, point `PADI_TEST_DATABASE_URL` only at a disposable test database:

```sh
PADI_TEST_DATABASE_URL='postgres://padi:password@localhost:5432/padi_test?sslmode=disable' go test ./internal/database -run TestPostgresConnectionIntegration
```

The test skips when this dedicated variable is absent; it never uses `DATABASE_URL` or its legacy alias.

## Layout

- `cmd/api/main.go`: server startup, PostgreSQL connection, logging, timeouts, and signal-driven shutdown.
- `cmd/migrate/main.go`: explicit PostgreSQL schema migration command.
- `internal/config/`: reads `PADI_HTTP_ADDR` and optional `DATABASE_URL` (`PADI_DATABASE_URL` legacy alias).
- `internal/ai/`: provider-neutral request/response types, model registry, task routing, resilience controls, telemetry, and provider adapters.
- `internal/auth/`: phone/password accounts, session service, password policy, profile validation.
- `internal/database/`: PostgreSQL connection pool, auth/session and AI usage stores, and explicit migrations. Startup does not apply schema changes; run `go run ./cmd/migrate` explicitly.
- `internal/httpapi/`: health/readiness, phone-authentication, protected chat, CORS allowlist, and handler tests.
- `go.mod`: standalone backend module.

Phone/password authentication, password recovery, revocable PostgreSQL sessions,
and authenticated AI chat endpoints are implemented. Apply the account
migrations before starting the API. The chat API supports written replies in
JSON and server-sent events. Chat history stays local.
