# Meeting room booking

A web interface where an employee can see, create, edit and delete meeting room bookings on a selected date.
It has 2 offices and 3 rooms, and a mock API in the browser (MSW) replaces the server.

Demo: https://room-booking-gules-chi.vercel.app/ (the interface is in Russian)

## How to run

Use Node.js 24, as in CI. Version 22.13 or a later 22.x also works.

| Command | Result |
|---|---|
| `npm ci` | Installs the dependencies |
| `npm run dev` | Starts the dev server, usually at http://localhost:5173 |
| `npm test` | Runs the unit tests and the smoke test of the API client |
| `npm run test:e2e` | Starts a server on port 5190 and runs the E2E test |
| `npm run typecheck` | Checks the types |
| `npm run lint` | Runs ESLint |
| `npm run build` | Makes the production build in `dist` |
| `npm run build:demo` | Makes the demo build with the DEV bar. Vercel publishes this build. |
| `npm run preview` | Shows the last build at http://localhost:4173 |

On your computer, the E2E test uses the installed Microsoft Edge. In CI, it uses the Chromium of Playwright.

## How to check the interesting cases

The demo has a dark DEV bar at the bottom. Click it to open the panel. In the panel you can:

- return a 409, a 500 or a network failure for a save or a delete;
- return a 500 or a network failure for the next load;
- set a response delay of 3 seconds;
- set the current office time (UTC+4);
- reset the data.

The 500 and the network failure occur one time. A change in another tab also loads the list, so it can use up the failure for the next load.

**409 conflict**

1. In "Ответ на сохранение или удаление", select "409, время заняли".
2. Click the arrow for the next day. Then click the free time 12:00 on the scale.
3. Type a title and click "Забронировать".
4. The form keeps the input and shows an error. A booking of another user, 12:00–12:30, shows in the schedule.
5. In "Начало", select 12:30. Click "Забронировать" again. The app saves the booking.

**Draft**

1. In the same list, select "Нет сети".
2. Fill in the form and click "Забронировать". An error shows, and the app saves a draft.
3. Reload the page. The form opens with your data and the note "Черновик восстановлен".
4. Click "Забронировать" again. The app saves the booking.

The default build (`npm run build`) has no DEV bar, and CI checks this. The mock API operates in both builds.
The bookings are in `localStorage`, so each visitor has separate data.

## What is done

- A day schedule of one room. The user selects the office, the room and the date (in a calendar).
- Create, edit and delete. A delete needs a confirmation.
- Rules: working hours, a 30-minute step, a duration from 30 minutes to 2 hours, no overlaps, no past time.
- The form disables unavailable times. A booking that started is view-only.
- "Today" and "now" use the time of the office, not of the browser.
- Loading, empty and error states. The error state has the button "Повторить".
- A clear text for each API error and for a network failure. The form keeps the input.
- A draft of the form after a network failure.
- Synchronization between tabs: after a change in one tab, the list refreshes in the other tabs. An open form does not change.
- A layout for widths from 375 px, and keyboard operation.
- Unit tests of the rules, an API smoke test and one E2E test of the conflict. CI runs them on each PR.

All requirements: [SPEC.md](docs/SPEC.md).

## What is not done, and known limitations

- Not checked: Firefox, Safari, a real phone, a screen reader.
- There is no real server, database or authorization. They are out of scope.
- If the network fails after the server saved a booking, a second submit can get a 409 from the user's own booking.
- If a booking starts while its form is open, the buttons stay active. The server rejects the change, and the UI shows the reason.
- The title length counts UTF-16 units: one emoji counts as 2 characters or more.
- A title of invisible characters is valid and looks empty.
- The mock does not check the format of dates and times that a person changed by hand in `localStorage`.

Reasons: [DECISIONS.md](docs/DECISIONS.md), section "Known limitation" and decisions D36, D71, D74 and D77.

## Priorities

1. First: the booking rules with tests, and the mock API.
2. Then: the schedule, the form, conflicts and errors, the DEV bar.
3. After that: the E2E test, the new header filters, the draft, the synchronization between tabs.
4. Next: checks in other browsers, on a phone and with a screen reader.

Plan by task: [TASKS.md](docs/TASKS.md).

## How the code is organised

- [`src/domain`](src/domain): the rules, the office time and the available intervals. Pure functions without React and MSW.
- [`src/api`](src/api): the contract types and the API client. The UI calls the server only through it.
- [`src/mocks`](src/mocks): the mock server, the booking storage and the error scenarios.
- [`src/components`](src/components): the schedule, the form, the calendar and the delete dialog.
- [`src/dev`](src/dev): the DEV bar.
- [`e2e`](e2e): the conflict scenario in Playwright.

The rules are in one place because the form and the mock server both use them. Thus they cannot differ: the form shows an error at once, and the server checks the same rules again.

## Time and process

The limit was 4 hours: 2026-12-23 from 15:03 to 19:03 (UTC+4).

The work was done with Claude Code: an orchestrator and subagents (developer, lead, architect, two QA, designer).
The user made the main decisions and approved each merge.
The QA findings and the design findings went to the user, who selected what to fix.
Decision log: [DECISIONS.md](docs/DECISIONS.md).
