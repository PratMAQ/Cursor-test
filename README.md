# Sumo Logic Screenshot Bot

A deterministic Slack bot that watches incident messages and threads for
allowlisted Sumo Logic links. For each link, it opens the search in an
authenticated Chromium session, forces the requested time range (three hours by
default), takes a screenshot of the rendered Sumo UI, and uploads the PNG to the
same Slack thread.

There is no AI model, log interpretation, or generated chart in this service.
The posted image is captured directly from Sumo Logic.

## What it does

1. Receives public/private channel message events through Slack Socket Mode.
2. Detects Sumo links in normal text, Slack-formatted links, attachments, and
   Block Kit content.
3. Rejects HTTP links and hosts not explicitly allowlisted.
4. Adds `startTime=-3h&endTime=now` to both normal and hash-routed Sumo URLs.
5. Opens the URL using a saved Sumo browser session.
6. Captures the visible Sumo page or a configured results element.
7. Uploads the PNG to the parent thread using Slack's external upload flow.
8. Deduplicates Slack event retries and limits concurrent browser captures.

## What is required from your team

### Slack

- Approval to create/install an internal Slack app.
- A bot token (`xoxb-...`) with:
  - `channels:history`
  - `groups:history` (needed for private incident channels)
  - `chat:write`
  - `files:write`
- An app-level token (`xapp-...`) with `connections:write` for Socket Mode.
- Event subscriptions:
  - `message.channels`
  - `message.groups`
- The bot invited to every channel it should monitor. For private channels,
  invitation is mandatory.
- Optional list of allowed channel IDs so it cannot operate elsewhere.

`manifest.yaml` contains the app configuration. Create an app at
<https://api.slack.com/apps> using **From an app manifest**, install it, then
create the app-level Socket Mode token under **Basic Information**.

### Sumo Logic

- A dedicated, least-privilege Sumo user that can view all searches linked by
  the target alerts. Do not use an employee's personal session in production.
- Permission/security approval to render logs into the relevant Slack channels.
  The screenshot has the same sensitive data that the Sumo user can see.
- The exact Sumo UI hostname(s), for example
  `service.sumologic.com` or your deployment-specific hostname.
- One representative Sumo error link so the loading and screenshot selectors
  can be validated against your tenant's UI.
- A renewable authenticated browser session. A Sumo API access ID/key is not
  sufficient for this requirement because it cannot render the native Sumo UI.
  SSO/MFA session expiry determines how often the saved session must be renewed.
- Network access from the host to your Sumo UI, Slack Socket Mode, and Slack
  file-upload endpoints.

If your security policy prohibits automated browser sessions, the literal Sumo
search screenshot requirement is blocked. Sumo's report API can export
dashboards as PNG, but it does not export arbitrary shared log-search pages.

### Hosting

- An always-on Linux container host (Kubernetes, ECS, VM, or similar).
- A secret manager for the Slack tokens and Sumo browser-state JSON.
- Chromium-compatible CPU/memory. A practical starting allocation is 1 CPU and
  1.5 GB memory; tune after measuring simultaneous searches.
- An owner/on-call route for expired Sumo sessions and failed captures.

## Local setup

Prerequisites: Node.js 22+, npm, and a graphical session for the one-time Sumo
login.

```bash
npm ci
npx playwright install chromium
cp .env.example .env
```

Export the values from `.env` in your shell or provide them through your secret
manager. The app intentionally does not load `.env` itself.

### Capture the Sumo session

On a trusted machine with a graphical browser:

```bash
export SUMO_LOGIN_URL='https://service.sumologic.com'
export SUMO_STORAGE_STATE_PATH='./secrets/sumo-storage-state.json'
npm run sumo:login
```

Complete SSO/MFA, open any log search to verify access, then press Enter in the
terminal. Treat the resulting JSON as a password: never commit it, attach it to
a ticket, or paste it into Slack. Store it as a mounted secret in production.

### Run

```bash
npm run check
npm start
```

For development:

```bash
npm run dev
```

Post a representative Sumo link in a channel the app has joined. The bot should
upload a PNG reply in that message's thread.

## Production container

```bash
docker build -t sumo-screenshot-bot .
docker run --rm \
  --env-file .env \
  -v "$PWD/secrets/sumo-storage-state.json:/run/secrets/sumo-state.json:ro" \
  -e SUMO_STORAGE_STATE_PATH=/run/secrets/sumo-state.json \
  sumo-screenshot-bot
```

For Kubernetes, store both Slack tokens as `Secret` values and mount the browser
state as a read-only secret file. Run one replica initially: duplicate
suppression is in memory. If horizontal scaling is needed, replace the in-memory
dedupe map with Redis or another shared idempotency store.

## Tenant-specific selectors

Sumo's UI can differ by deployment and release. By default, the bot waits for
common message/result elements and captures the browser viewport. Validate one
real link and configure:

- `SUMO_RESULTS_SELECTOR`: element that proves the query has finished rendering.
- `SUMO_SCREENSHOT_SELECTOR`: element to capture instead of the full viewport.

Use stable `data-testid`/`data-test` attributes where available. This is the
only tenant-specific code-free calibration normally required.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `SLACK_BOT_TOKEN` | Yes | Installed app bot token |
| `SLACK_APP_TOKEN` | Yes | Socket Mode app-level token |
| `SUMO_ALLOWED_HOSTS` | Yes | Exact comma-separated Sumo UI hosts |
| `SUMO_STORAGE_STATE_PATH` | Yes | Mounted authenticated browser-state file |
| `SUMO_SEARCH_START` | No | Start range; default `-3h` |
| `SUMO_SEARCH_END` | No | End range; default `now` |
| `SUMO_PAGE_TIMEOUT_MS` | No | Search/render timeout; default `120000` |
| `SUMO_RESULTS_SELECTOR` | No | Tenant-specific query-ready selector |
| `SUMO_SCREENSHOT_SELECTOR` | No | Tenant-specific screenshot target |
| `SLACK_ALLOWED_CHANNELS` | No | Comma-separated channel IDs |
| `MAX_CONCURRENT_CAPTURES` | No | Chromium concurrency; default `2` |

## Operational notes

- The bot deliberately does not summarize or extract errors.
- Failed captures post a short thread warning without exposing credentials.
- Refresh the Sumo storage state before its SSO session expires.
- Add log redaction in Sumo itself; the bot captures exactly what Sumo renders.
- Start in a test channel and use a non-sensitive query before production rollout.
- Monitor capture success rate, query duration, session-expiry failures, and
  screenshot upload failures.
