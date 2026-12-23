# Krikbuzz

**A real-time cricket match centre designed for live scores, interactive fan experiences, and match insights.**

## Project status

This repository is being published in 15 focused, file-scoped commits. Task 1 establishes the project identity, repository hygiene, and environment-variable template. Application code and runtime configuration will be added in subsequent tasks; this first commit is not a runnable release.

## Planned capabilities

- Live cricket scores with a resilient simulator and optional score-provider integration
- Realtime match updates and reconnect support
- Match predictions, scorecards, fan chat, and leaderboards
- AI-assisted commentary and match Q&A with deterministic fallbacks
- A responsive web application with progressive web app support

## Planned technology

| Area | Technology |
| --- | --- |
| Web | Next.js, TypeScript, Tailwind CSS |
| API | Node.js, TypeScript, Express, WebSockets |
| Data | MongoDB and Redis, with an in-memory development mode |
| Delivery | Docker Compose and Nginx |

## Environment setup

When the application files are available, copy `.env.example` to `.env` and replace placeholder values with unique local secrets. Never commit `.env` or real credentials. Optional integrations can remain unset for local development.

## Repository layout

The planned source layout is:

```text
api/    API, realtime services, and tests
web/    Next.js application and browser assets
```

These directories will be populated in the upcoming task commits.
