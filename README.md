# My PADI

**Built with Nigeria in mind. Designed to connect with the world.**

My PADI is a conversation-first, multilingual AI companion in development. It
aims to help people learn, communicate, think, create, stay organised, and enjoy
meaningful conversations through text. Users type messages and PADI replies in writing.

## PADI design

The welcome screen uses PADI’s gold knot, forest-green background, serif
wordmark and Ada portrait. Country selection and password sign-in use cream
panels. Text chat uses a paper-coloured thread and a forest-green menu that
opens as a drawer on phones. The visual reference is the [original PADI site](https://my-padi-frontend.vercel.app/).

## Technology direction

- **Go:** Main backend, APIs, provider routing, business logic, and application
  services.
- **React Native + TypeScript (Expo):** Android/iOS application and installable
  web app.
- **Python:** Specialist AI services when needed.
- **PostgreSQL:** Persistent application data and source of truth.
- **Z.ai, Groq, OpenRouter, and Agnes:** Ordered text-generation providers
  behind PADI's consistent identity. Gemini is not in the active text route.

The provider responsibilities, routing policy, free-model safeguards, and
implementation status are documented in the
[AI provider and technology responsibility agreement](./docs/ai-provider-responsibilities.md).

The [Python specialist-service roadmap](./docs/python-roadmap.md) defines the
specialist engines and their boundaries with Go.

## Current status

The web app is installable as a PWA, and Android/iOS builds use the same Expo
project. Real chat uses authenticated messages to the Go API, which routes
requests through the configured AI providers and usage limits. Sign-in uses a
user-selected country dialing code, phone number, and a password of at least
6 characters. The phone number identifies the account. Registration and
sign-in use passwords without phone verification.

**Forgot password?** on the sign-in screen works for an existing account,
including one created before passwords were introduced. Enter the registered
number, the date of birth used at registration, and a new password. When
the number and birth date match, PADI saves the new password and signs
out the account’s previous sessions.

Live chat requires PostgreSQL migrations and approved provider credentials.
Text requests follow the configured priority Z.ai → Groq → OpenRouter →
Agnes, falling through after provider failures regardless of task complexity.
The checked-in environment template documents this order but leaves the model
registry and credentials disabled until operators verify and configure them.
Earlier live-provider checks used a different routing plan and do not verify
this new order. See the [provider verification results](./docs/provider-verification.md).
PADI-side usage caps can be temporarily disabled in development while keeping
the PostgreSQL ledger; provider limits still apply. See the
[usage-cap bypass instructions](./backend/README.md#temporary-development-usage-cap-bypass).

Reminders remain local and are not
scheduled as background notifications. Chat transcripts are
still stored on the phone, not PostgreSQL. Personal memory now stores explicitly
approved facts against accounts in PostgreSQL, with opt-in use in relevant AI
replies and review, correction, pause, and deletion controls. See the
[personal-memory verification](./docs/personal-memory-verification.md).
PADI's current-turn personality guidance and account-scoped humour/tone
preferences are implemented; mood labels are not persisted, and learning from
response feedback is opt-in. Users can also configure account-synced morning,
afternoon, and evening check-ins. Native apps can register for account-backed
remote push delivery through the Go API, PostgreSQL, and Expo Push Service;
local notifications remain the fallback when remote setup is unavailable.
Quiet hours, saved timezones, delivery deduplication, and notification-tap
routing are implemented. Expo ticket acceptance is recorded, but does not
confirm delivery to a device. See the [push notification setup and status](./docs/push-notifications.md).
Reminders, event alerts, and conversation follow-ups are not part of this
check-in-only push implementation. Targeted regression tests exercise feedback
adaptation across three chat turns, distress overriding learned humour, account
boundaries, and the shared instructions serialized for all eight Go AI provider
adapters. Check-in tests cover reload and timezone resynchronization, quiet-hour
boundaries, permission denial, and duplicate replacement.

These are controlled unit/HTTP fixtures, not live PostgreSQL or live AI-provider
tests. A fresh client mount reloading server preferences does not prove that a
device delivers notifications after an actual app restart or timezone change;
physical-device verification remains needed. Automatic memory extraction and the other Python intelligence engines remain planned.

## Text chat

PADI accepts typed messages and returns written replies on web, Android, and iOS.
The Go API loads PADI’s personality from
`services/padi_personality` and applies it to each text provider.

## Run frontend and backend

Use Node.js 20.19.4 or a newer compatible version, npm, and Go 1.22 or later.
From the repository root:

```sh
npm ci --prefix frontend
npm run migrate
npm run dev
```

`npm run migrate` loads `backend/.env` and applies the existing migrations to
its configured database. PostgreSQL must be running. `npm run dev` loads the
environment files and starts both servers. If the My PADI backend is already
running and database-ready when required, the launcher reuses it. Restart that
backend to apply backend `.env` changes. Ctrl+C stops the processes started by
the launcher.

The launcher also reuses Expo when the configured port already serves this
checkout, and verifies that a reused API accepts that browser origin. Open the
printed frontend URL. If Expo offers to move from `8081` to `8082`, cancel and
use the existing `http://localhost:8081` instance: the API may only allow the
configured port. To deliberately change ports, set `PADI_FRONTEND_PORT` in
`backend/.env` and restart the backend through `npm run dev` so its CORS origins
match. Another project's server is never reused or stopped automatically.

| Service | Local address | Configuration |
| --- | --- | --- |
| Go API | `http://127.0.0.1:8080` | `PADI_HTTP_ADDR='0.0.0.0:8080'` in `backend/.env` |
| Expo web/mobile development | `http://localhost:8081` | `PADI_FRONTEND_PORT='8081'` in `backend/.env` |
| Frontend API connection | `http://127.0.0.1:8080` | `EXPO_PUBLIC_API_URL` in `frontend/.env` |

Keep database settings and provider keys in `backend/.env`.
The frontend environment contains its public API address. On a physical phone
in native development, a loopback API URL uses Expo's LAN host while keeping
the backend port. Connect the phone to the computer's network. Explicit remote
API addresses and production builds keep the configured address.

Set `DATABASE_URL` in `backend/.env` to your PostgreSQL service, including Neon
if that is your chosen host. Apply migrations to that database before starting
the API. Phone/password sign-in requires the database but no SMS provider.

See the [backend README](./backend/README.md) for Go setup and tests. The
development goal is **one feature at a time: implement, test, and verify before
claiming it works.**

## Install PADI

The web build supports installation from a compatible browser. Deploy it over
HTTPS, open the site, then choose **Install app** in the browser menu. On iPhone
or iPad, open the site in Safari and choose **Add to Home Screen**. The web app
shell is available offline after the first successful load; chat and other
server-backed features still require a network connection.

Android and iOS apps are built from the same Expo project. See the
[mobile build guide](./frontend/BUILD_GUIDE.md) for installable Android APK and
iOS device build instructions. iOS device builds require Apple signing; App
Store distribution also requires the relevant developer account.
