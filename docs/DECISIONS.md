# Decisions and delivery

This file has the reasons and the history. The requirements are in [SPEC.md](SPEC.md).
`BR` = business rule in `SPEC.md`, `D` = decision, `Q` = question, `T` = numbered rule in the task.

## Sources

| Source | Use |
|---|---|
| `task.md` | The task. It is not in the repository. |
| Decision log | If a decision differs from the task, the decision wins. |
| `CLAUDE.md` | Process and test rules |

The task permits UI and icon libraries. No decision selects one.

## Differences from the task

| Task | Specification | Decision |
|---|---|---|
| Time limit of 4 to 6 hours | 4 hours, until 19:03 | D1 |
| One meeting room | 2 offices with 3 rooms in total | D11 |
| Bookings do not overlap | Bookings in the same room do not overlap | D32 |
| The contract has no office or room | `GET /api/offices`, and `roomId` in a booking | D24 |

## Delivery

| Item | Requirement | Source |
|---|---|---|
| Time limit | Work stops at 19:03 (UTC+4) on 2026-12-23. After that: only README, commit, push and deploy. | D1 |
| Plan | Agree on the plan with the User before you write code. | `CLAUDE.md`, D29 |
| Repository | One PR per task to `main`. The lead reviews it, the User approves the merge. | D57 |
| README | How to start, what is done, what is not done, time spent. If work remains, also the priorities. | Task |
| Demo | Vercel, with the mock API. The User connects Vercel after the first task. | Task, D59, D60 |

## Known limitation

| Limitation | Result | Reason |
|---|---|---|
| A network failure can occur after the server saved the booking. The app does not handle this. | A second submit can get a 409 from the user's own booking. The list refresh (D44) can show this booking. | The case is very rare (D36). |
| The title length counts UTF-16 units, not visible characters. | One emoji counts as 2 characters or more. | D71 |
| Invisible characters count as title characters. | A booking can have a title that looks empty. | D71 |
| The mock does not check the format of dates and times in the storage. | A row that a person changed by hand can have a corrupt time and stays in the data. | D71 |

## Decision log

User = Ilya Shumchenko. Claude = the orchestrator. Times are UTC+4.
The rows show each decision as it was made. A later row can replace or narrow an earlier row.
D22 to D49 answer the questions Q1 to Q28.

| ID | Decision | Proposed by | Accepted by | When |
|---|---|---|---|---|
| D1 | The time limit is 4 hours, until 19:03, not the 4 to 6 hours of the task. After that: only README, commit, push and deploy. | User | User | 2026-12-23 15:03 |
| D2 | The mock API is MSW in the browser, with data in `localStorage`. Each visitor has separate data. | Claude | User | 2026-12-23 15:38 |
| D3 | Stack: Vite, React, TypeScript, MSW, TanStack Query, CSS Modules, Vitest; plus day.js, React Hook Form, zod. | Claude; User for the last three | User | 2026-12-23 15:38 |
| D4 | A designer subagent draws several mockups. The User picks the view format from them. The format is still open (Q10). | User | User | 2026-12-23 15:38 |
| D5 | "Today" and "past" use office local time, UTC+4, not browser time. Reason: an employee, for example QA after time tests, must still be able to book. | User | User | 2026-12-23 15:38 |
| D6 | The time step is 30 minutes. | Claude | User | 2026-12-23 15:38 |
| D7 | Past and ongoing bookings are view-only: no edit, no delete. | Claude | User | 2026-12-23 15:38 |
| D8 | A 10:00 slot is available at 10:00 and becomes unavailable at 10:01. | Claude | User | 2026-12-23 15:38 |
| D9 | An edit can move a booking to another date. | Claude | User | 2026-12-23 15:38 |
| D10 | No date limits: weekends are allowed and future dates have no limit. T6 still applies to past dates. | Claude | User | 2026-12-23 15:38 |
| D11 | Office settings come from the backend, mocked for now. Start with 2 offices: one with 2 rooms, one with 1 room. This replaces Claude's proposal of one room. | User | User | 2026-12-23 15:38 |
| D12 | Title is required, trimmed, 2 to 100 characters. This changes `title?` in the task contract. D69 replaces this. | User | User | 2026-12-23 15:38 |
| D13 | There is no conflict by title: equal titles are allowed. There is no list of forbidden titles. | User | User | 2026-12-23 15:38 |
| D14 | After a 409: the form stays open with all input, a clear message shows, the list refreshes, no other slot is suggested. The mock can simulate the conflict. | Claude; User for the simulation | User | 2026-12-23 15:38 |
| D15 | BroadcastChannel can synchronize the store between tabs. | User | User | 2026-12-23 15:38 |
| D16 | After a network failure during submit: keep the form as a draft and show an error. | User | User | 2026-12-23 15:38 |
| D17 | A dev/QA panel starts mock scenarios. It shows only in a dev build and must not be in a production build. There is no production build for now. This replaces Claude's proposal of a `?mock=error` URL parameter. | User | User | 2026-12-23 15:38 |
| D18 | The API error body is `{ code, message }`. Status 422 for a rule violation, 409 for an overlap, 404 for a missing booking. | Claude | User | 2026-12-23 15:38 |
| D19 | Delete needs a confirmation. The UI language is Russian. | Claude | User | 2026-12-23 15:38 |
| D20 | One E2E scenario: create, get 409, input is kept, submit succeeds. It uses Playwright. | Claude | User | 2026-12-23 15:38 |
| D21 | Simple git flow: the project is a draft and commits go directly to `master`. This replaces Claude's proposal of `main` with a PR per step. | User | User | 2026-12-23 15:38 |
| D22 | Unavailable times (occupied and past) are disabled options in the form. | Claude | User | 2026-12-23 15:52 |
| D23 | Vercel gets a dev build with the dev/QA panel. This makes D17 concrete: the demo is a dev build. A production build must still not contain the panel. | Claude | User | 2026-12-23 15:52 |
| D24 | Office settings from the backend are name, rooms, time zone and working hours. In the mock, both offices have UTC+4 and 09:00-18:00. Contract: `GET /api/offices`, and `roomId` in a booking. This narrows D5 and D11. | Claude | User | 2026-12-23 15:52 |
| D25 | An edit can move a booking to another room of the same office. The office cannot change. This extends D9. | Claude | User | 2026-12-23 15:52 |
| D26 | BroadcastChannel synchronization only refreshes the list in other tabs. An open form does not react. A 404 on edit shows a message and keeps the input. A 404 on delete is a success. Synchronization is in scope but is done last, only if time remains. This narrows D15. | Claude | User | 2026-12-23 15:52 |
| D27 | The draft is kept in `sessionStorage`. This makes D16 concrete. It replaces Claude's proposal to keep the draft only while the form is open. | User | User | 2026-12-23 15:52 |
| D28 | Panel scenarios are 409, 500, network failure, delay, data reset, and a set "now" time. Seed bookings and a default delay of 400 ms are on. This makes D17 concrete. | Claude | User | 2026-12-23 15:52 |
| D29 | `CLAUDE.md` is changed: commits go directly to `master`, no PRs. The plan is still agreed with the User first. This agrees with D21. | Claude | User | 2026-12-23 15:52 |
| D30 | The Vercel connection is postponed (Q9). | User | User | 2026-12-23 15:52 |
| D31 | The view format is variant A of the mockups: the vertical day scale of one room. Claude proposed variant B. A UI/UX review with escalation follows, and then the designer makes the final mockup. This closes the open format in D4. | User | User | 2026-12-23 15:52 |
| D32 | The overlap rule applies only to bookings in the same room. This narrows T5. | Claude | User | 2026-12-23 15:52 |
| D33 | The first screen shows today, the first office and its first room. The view shows one room. | Claude | User | 2026-12-23 15:52 |
| D34 | At its exact start minute, a booking is ongoing. Thus it is view-only. This makes D7 concrete. | Claude | User | 2026-12-23 15:52 |
| D35 | After a 422 or 500, the form stays with its input and shows an error. After a failed delete, the booking stays in the list and an error shows. A failed list or offices request shows a "Повторить" button. | Claude | User | 2026-12-23 15:52 |
| D36 | The case "network failure, but the server saved the booking" is very rare and is not handled. | User | User | 2026-12-23 15:52 |
| D37 | After an edit moves a booking to another date, the view shows the new date. After a 409 on another date, the list of that date refreshes and the error shows in the form. This makes D14 concrete. | Claude | User | 2026-12-23 15:52 |
| D38 | The UI shows its own human-readable Russian text for each `code`: `VALIDATION`, `CONFLICT`, `NOT_FOUND`, `READ_ONLY`, `INTERNAL`. This makes D18 concrete. | Claude | User | 2026-12-23 15:52 |
| D39 | Success is 201 for create, 200 for read and edit, 204 for delete. PATCH takes only the changed fields. The server checks 422 before 409. | Claude | User | 2026-12-23 15:52 |
| D40 | The linter is ESLint. This approves the dependency and extends D3. | Claude | User | 2026-12-23 15:52 |
| D41 | Acceptance: widths from 375 px, keyboard operation, visible focus, field labels, WCAG AA contrast. | Claude | User | 2026-12-23 15:52 |
| D42 | A simulated 409 also adds a competing booking to the data. It shows in the list, so the user selects another time. The E2E scenario uses this. This narrows D14 and D20. | Claude | User | 2026-12-23 15:52 |
| D43 | If the selected time passes while the form is open, the error shows only on submit. | Claude | User | 2026-12-23 15:52 |
| D44 | The list refreshes after a network failure on submit (Q23). This extends D16. | Claude | User | 2026-12-23 15:56 |
| D45 | After a reload in the same tab, the form opens at once with the draft and the note "Черновик восстановлен". A successful save or the "Закрыть" button deletes the draft (Q24). This makes D27 concrete. | Claude | User | 2026-12-23 15:56 |
| D46 | An unknown `roomId` gets 422 `VALIDATION` (Q25). | Claude | User | 2026-12-23 15:56 |
| D47 | After an edit moves a booking to another room, the view shows the new room (Q26). This extends D37. | Claude | User | 2026-12-23 15:56 |
| D48 | While the form is open, the office, room and date controls in the header and the other bookings are locked until "Закрыть". The day scale shows the date and room of the form. A click on a free slot sets start and end only (Q27). The shown date and the form date are thus the same. This makes the D37 part "409 on another date" unnecessary. | Claude | User | 2026-12-23 15:56 |
| D49 | The default duration of a new booking is 1 hour, or 30 minutes if 1 hour does not fit. If the start changes, the duration stays, or becomes the longest one that fits (Q28). | Claude | User | 2026-12-23 15:56 |
| D50 | The design in `docs/mockups/final.html` is approved. | User | User | 2026-12-23 16:06 |
| D51 | Small and medium decisions go to a subagent. Only major decisions go to the User. | User | User | 2026-12-23 16:06 |
| D52 | After a successful create or edit, the form closes, the draft is deleted, a success toast shows, and the view shows the saved date and room. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:08 |
| D53 | After "Закрыть", the view shows the office, room and date from before the form opened. After a restored draft, it stays on the office, room and date of the draft. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:08 |
| D54 | A successful delete from the edit form closes the form and deletes the draft. A delete in another tab does not touch the draft; the next submit gets the 404 behaviour. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:08 |
| D55 | The first network failure on submit creates the draft. After that, each change of a form value rewrites it, until a successful save, "Закрыть" or a successful delete removes it. This differs from the mockup, which writes the draft only on the failure. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:08 |
| D56 | The specification is approved. | User | User | 2026-12-23 16:19 |
| D57 | The branch is `main`. One task is one PR. The lead reviews each PR, the User approves the merge. This replaces D21 and D29. | User | User | 2026-12-23 16:19 |
| D58 | Team: developer (Sonnet), lead (Opus), architect (Fable, only on escalation), QA-1 for logic and API (Opus), QA-2 for the UI (Opus). Two fix rounds per task at most; if major bugs remain, the reviewer fixes them. The User selects which QA findings to fix. | User | User | 2026-12-23 16:19 |
| D59 | MSW answers in the production build. This changes D17 and D23, which had no production build. | User | User | 2026-12-23 16:19 |
| D60 | The User connects Vercel after the first task (frame, CI, MSW). This closes Q9 and D30. | User | User | 2026-12-23 16:19 |
| D61 | Vercel runs `vite build --mode demo`. The panel loads with a dynamic import behind `import.meta.env.MODE !== 'production'`. MSW starts in every build. CI checks that the default build does not contain the panel. This replaces "dev build" in D23. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:21 |
| D62 | The list refreshes after a 404 on edit. It does not refresh after a `READ_ONLY` error. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:21 |
| D63 | The error of a failed delete shows in the confirmation dialog, which stays open. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:21 |
| D64 | A data reset also closes an open form, removes the draft, clears the set "now" and the scenario, and shows the first screen and a toast. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:21 |
| D65 | A successful delete, including a 404, shows a toast. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:21 |
| D66 | The task list in `docs/TASKS.md` and the added dependencies (`@hookform/resolvers`, the usual Vite and ESLint plugins for React and TypeScript) are approved. | Claude | User | 2026-12-23 16:22 |
| D67 | Nine changes to the approved design after a second design review. They are in T4, T5 and T7 of `docs/TASKS.md`. `docs/mockups/final.html` contains them. | Claude | User | 2026-12-23 16:30 |
| D68 | The UI texts are those of `docs/mockups/final.html`, after a review by an analyst subagent (Sonnet) with the humanizer skill. | User | User | 2026-12-23 16:31 |
| D69 | The title is optional again, as in the task. A booking without a title shows as "Сотрудник #1" and the time. This replaces D12. D72 replaces the display text. | User | User | 2026-12-23 16:53 |
| D70 | The title is not in the data. The UI builds the text from the current start, so that it stays correct after an edit. The number is always 1. An empty title in a PATCH removes the title. D72 replaces the display text. | Architect subagent | Architect subagent, under D51 | 2026-12-23 16:55 |
| D71 | Of the QA-1 findings, the team fixes the lost booking with two tabs, the corrupt scenario settings and the seed date. Emoji length, invisible characters and corrupt times in the storage stay as known limitations. | Claude | User | 2026-12-23 16:53 |
| D72 | A booking without a title shows as "Без названия". This replaces the display text of D69 and D70; the title is still not in the data. | User | User | 2026-12-23 17:08 |
| D73 | The dev/QA panel is sticky at the bottom of the window and looks clearly like a developer tool, not like a part of the app. A designer subagent reviews the interface with the frontend-design skill. | User | User | 2026-12-23 17:11 |
| D74 | Of the QA-2 findings, the team fixes: an invalid typed date, a booking that another user moved, long words in a conflict text, the early end of the second toast, the focus at the end of the day. Not fixed: a lost first click after a typed date in the header and on the scale, dates after 31.12.9999, active buttons for a booking that started. | Claude | User | 2026-12-23 17:21 |
| D75 | A designer subagent redesigns the filters in the header: styled select, smaller buttons, larger arrows, a more convenient date picker. This changes the approved design. | User | User | 2026-12-23 17:21 |
| D76 | The opened dropdown gets styles, the selected room shows with the background only, and the action buttons get SVG icons. This changes the approved design. | User | User | 2026-12-23 17:30 |
| D77 | Of the designer findings, the team fixes: the toast above the open dev panel, a scroll inside the form on a low window, a scroll to the saved booking, the texts for a booking without a title, toasts of 6 seconds. Not fixed: the length of the 409 text, and two messages on an empty day and a past date. | Claude | User | 2026-12-23 17:30 |
| D78 | The selected interval is a frame around the rows of the scale, not a box beside them, so the rows do not move. The arrow of a select has more space from the edge. This changes the approved design. | User | User | 2026-12-23 17:33 |
| D79 | The user selects a date only in a month calendar and does not type it. Thus an invalid date and a lost click after a typed date are not possible, and the last date is 31.12.9999. This makes D75 concrete and closes two items that D74 did not fix. | Designer subagent | Designer subagent, under D51 and D75 | 2026-12-23 17:30 |
| D80 | In the form, the main button takes a whole row. "Закрыть" and "Удалить" share the next row in two equal halves. Without "Удалить", "Закрыть" takes the whole row. | User | User | 2026-12-23 17:45 |
| D81 | The work ends: no new features and no code changes. The README gets the time, the tokens, the cost at API prices and the differences from the task. The chat goes to `docs/ai-chat.md`. | User | User | 2026-12-23 18:15 |
