# Hoos Free?

Text it your schedule. It finds the time.

A phone-first group scheduler for UVA students, built on the Sites Vinext starter with a Cloudflare Worker and shared D1 database.
No accounts are required when the Site audience is public.

See [DESIGN.md](DESIGN.md) for scheduling references and shared interface rules.

## Run locally

Use Node 22.13 or later.
Run `npm run install:ci`, then `npm run build`.
Apply each SQL file in `drizzle/` in journal order to the local D1 database using the command below, substituting its exact filename.
Run each migration once per local database.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_lowly_ezekiel_stane.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_panoramic_firedrake.sql
npm run dev
```

The local preview is at `http://127.0.0.1:5173/`.
Local and hosted D1 databases are separate.
The example button creates a new event with six explicitly labeled sample responses.

## Server-side AI

Configure `OPENAI_API_KEY` as a Sites runtime secret before deploying.
For local AI testing, put the key in an ignored `.dev.vars` file, then restart the preview.
Never commit the key or put it in frontend code.
The server calls the OpenAI Responses API with `gpt-4.1-mini`, strict JSON output, a timeout, and an event request limit.
The server checks the returned dates, slot count, and availability levels before the browser displays the result.
If no key is configured, the app explicitly offers manual grid entry instead of pretending that AI parsing works.
Live semantic evaluations have not passed until `npm run test:ai` has been run with a configured key.

## Behavior

New events offer the same Eastern Time interval on 1–14 dates, with 30-minute availability slots.
The start and end times determine the meeting length.
Previously created events retain their saved meeting length.
Unmentioned slots are Busy, and uncertain availability is If needed.
Users review and correct the grid before explicitly saving.
Speech recognition is progressively enhanced using the browser API; the microphone is hidden when unsupported.
Only full meeting windows where every starred person is Free or If needed qualify.
Qualifying windows rank by most Free, then fewest If needed, with chronological tie-breaking.
The top three windows may overlap because they are the highest-ranked candidates.
Calendar files encode the Eastern event time as a UTC instant, with the correct offset for the event date.
Google Calendar receives an explicit America/New_York time zone.
Skipped or repeated clock-change slots are disabled and explained in the grid.
The server rejects manual availability in those slots and corrects AI output to Busy with a warning.
Suggestions always preserve the requested elapsed duration.

Event links are bearer access links to names and availability.
Separate hashed capability tokens authorize organizer stars and response edits.
Tokens remain private to the organizer link or the participant's browser and are never returned by public event reads.
Concurrent saves with one response token update one database record.
The prototype caps each event at 100 participants.
A selected time opens calendar and chat options; it does not lock the group or send messages.

## Verification

```sh
npm test
npm run typecheck
npm run build
npm run test:e2e
npm run test:ai
```

The HTTP and AI checks expect a running preview at `http://localhost:5173`.
Set `HOOS_TEST_URL` to test another origin.
HTTP tests create local test events and verify persistence, duplicate saves, unauthorized organizer actions, invalid requests, and independent guest reads through the public API.
AI tests compare live parsed grids against seven literal schedule scenarios, including exceptions, tentative language, partial slots, and explicit dates.
Browser QA also covers mobile layout, empty input, three-state cycling, double submission, refresh, slot inspection, and an actual ICS download.
Real microphone capture and opening downloaded files in native calendar applications require device testing.

## Publishing

The Site identity and D1 binding are in `.openai/hosting.json`.
Use the Sites source workflow to push the exact source, build an artifact, save a version, and deploy only after preview review.
Sites applies the committed schema migrations to hosted D1 on deployment.
A public audience is needed for account-free group chat access.
The app remains unpublished while its local preview is under review.
