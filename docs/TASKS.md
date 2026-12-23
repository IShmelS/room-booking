# Tasks

One task is one PR. Requirements are in [SPEC.md](SPEC.md). This file says what to build in each task and when it is done.
Each PR also needs: typecheck, lint and build pass in CI, and the lead approves it.

| Task | Needs | Parallel with | After it |
|---|---|---|---|
| T1 Frame, CI, MSW | | | The User connects Vercel |
| T2 Business rules | T1 | | |
| T3 Mock API | T2 | T4 | QA-1 |
| T4 Day view | T2 | T3 | |
| T5 Booking form | T3, T4 | T6 | |
| T6 Dev/QA panel | T3, T4 | T5 | QA-2, after T5 and T6 |
| T7 Draft | T5 | | |
| T8 E2E | T5, T6 | | |
| T9 Sync between tabs | T5 | | Only if time remains |
| T10 README | all | | Permitted after 19:03 |
| T11 Header filters | T5, T6 | T7 | |

## T1 Frame, CI, MSW

Files: project configuration, `.github/workflows/`, `src/api/`, `src/mocks/`, `src/main.tsx`, `src/App.tsx`.

- The project has all approved dependencies, so later tasks do not change `package.json` at the same time.
- `src/api/` has the types of the contract and one function for each endpoint. The UI does not import from `src/mocks/`.
- MSW answers `GET /api/offices` and `GET /api/bookings` with seed data in `vite dev` and in the production build (`vite build`, then `vite preview`).
- The page shows the offices and rooms from the API.
- `vercel.json` makes Vercel run the demo build (`vite build --mode demo`).
- CI runs typecheck, lint, unit tests and build on each PR and on `main`.
- One smoke test: the API client gets the offices from MSW.

## T2 Business rules

Files: `src/domain/`.

- Pure functions, without React and without MSW, that the form and the mock server both use: validation (BR-1 to BR-15), overlap, office time, unavailable times, default interval.
- "Now" is a parameter. No function reads the clock itself.
- Unit tests come first. They contain each case of sections 2.1 and 2.2 of the specification.

## T3 Mock API

Files: `src/mocks/`.

- All endpoints, statuses and codes of section 3 work. The checks use `src/domain/`.
- Data stays after a reload (`localStorage`). A data reset brings back the seed bookings.
- The mock has controls for the panel: 409, 500, network failure, delay, data reset, set "now". A simulated 409 adds a competing booking.
- 422 comes before 409. PATCH accepts only the changed fields.
- Then QA-1 checks the business rules and the API.

## T4 Day view

Files: `src/App.tsx`, `src/components/` for the header and the day scale.

- The view agrees with the approved design: office, room and date selection, day scale, "now" line.
- First screen: today in office time, the first office, its first room.
- Past, ongoing, free and future times look different, and not only by color.
- Loading, empty and error states work. "Повторить" repeats the request.
- The view works at 375 px and with the keyboard.
- Changes to the approved design:
  - A booking that the user can edit shows the mark "Изменить". The start hint also says that a click on a booking edits it. While the form is open, the mark does not show.
  - Each free 30-minute row shows its start time.
  - The page heading is "Бронирование переговорных".
  - Headings use the system font stack. No font is downloaded.
  - The page has a tab icon and a meta description.

## T5 Booking form

Files: `src/components/` for the form and the delete dialog, `src/App.tsx`.

- Create, edit and delete work as in section 4 of the specification.
- Occupied and past times are disabled options. The default interval obeys section 2.2.
- After 409, 422, 404, 500 and a network failure, the form stays open with all input and shows a clear Russian text. After 404, 409 and a network failure the list also refreshes.
- While the form is open, the header and the other bookings are locked.
- A second click during a submit sends no second request.
- Changes to the approved design:
  - An end time that overlaps another booking has the mark "(пересекается)". The mark "(занято)" is only for a start time. The selected option has no mark, because the closed field is too narrow; the field error explains it.
  - The hint about the locked header is under the form heading.
- Delete needs a confirmation. After a failed delete the booking stays and the dialog shows the error.
- The title is optional (BR-13). The title field has the label "Название (необязательно)" and no `required`. The error for 1 character is "Введите от 2 до 100 символов или оставьте поле пустым." The form of a booking without a title shows an empty field. `bookingTitle` gives the text in the scale, the delete dialog and the toasts.

## T6 Dev/QA panel

Files: `src/dev/`, `src/main.tsx`, the CI workflow.

- The panel starts each scenario of section 5 of the specification.
- A set "now" changes the UI and the mock server together.
- The demo build contains the panel. The default production build does not; CI checks this.
- Then, with T5 merged, QA-2 tries to break the app through the interface.

## T7 Draft

Files: the form component, a new file for the draft storage.

- The first network failure creates the draft. Each later change of a value rewrites it.
- After a reload the form opens with the draft and the note "Черновик восстановлен".
- A successful save, "Закрыть" or a successful delete removes the draft.
- The network error text and the note about the restored draft say that "Закрыть" deletes the draft.

## T8 E2E

Files: `e2e/`, the Playwright configuration, the CI workflow.

- The scenario of section 7 of the specification passes locally and in CI.

## T9 Sync between tabs

- A change in one tab refreshes the list in the other tab. An open form there does not change.

## T10 README

- How to start, what is done, what is not done, the priorities, the time spent, the link to the demo.

## T11 Header filters

Files: `src/components/` for the header, the date picker and the shared control styles, `src/styles.css`.

- With a mouse, the controls are 36 px high. On a touch screen and below 768 px, they are 44 px high. The controls of a row have the same height.
- All native selects of the header and the form have one style, with their own arrow. In a browser with `appearance: base-select`, the opened list has the style of the calendar. Other browsers show the native list.
- The rooms look like one control. The selected room has a dark background and bold text, and no yellow border.
- The selected interval is a frame around the rows of the scale. The rows do not move when the form opens. In a conflict the frame is red, and the text of the other booking stays readable.
- The arrow of a select is about 12 px from the edge, and no text goes under it.
- The main button of the form takes a whole row. "Закрыть" and "Удалить" share the next row in two equal halves.
- The action buttons have SVG icons of one style. The icons do not change the names of the buttons.
- The previous day, the date and the next day are one group. "Сегодня" shows when today is selected.
- The date is a button that opens a month calendar. The user cannot type a date.
- The header permits past dates. The form disables the dates before today.
- The calendar works with the keyboard and a screen reader, fits at 375 px and stays above the dev panel bar.
- "Today" is the office date. The time zone of the browser does not change a date.
