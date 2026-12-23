# Meeting room booking: specification

Status: **Approved** by the User on 2026-12-23. Reasons, history and delivery: [DECISIONS.md](DECISIONS.md).
Approved design: [mockups/final.html](mockups/final.html). If the design and this specification differ, the specification wins.

## 1. Scope

A web interface to see, create, edit and delete meeting room bookings on a selected date.
There are 2 offices: one with 2 rooms, one with 1 room. The API is a mock in the browser.

- Do last, only if time remains: the list refresh in other tabs (section 4.1).
- Out of scope: real backend, authorization, database, integrations, complex visual design.
- Not handled: a network failure after the server saved the booking.

## 2. Business rules

The form and the mock server apply these rules. A booking is in one room on one date.
All dates and times are in the time zone of the office, not of the browser. "Now" is the current office time, to the minute.

| ID | Rule |
|---|---|
| BR-1 | Start and end are in the working hours of the office. |
| BR-2 | Start is before end. |
| BR-3 | Minimum duration is 30 minutes. |
| BR-4 | Maximum duration is 2 hours. |
| BR-5 | Start and end are on a 30-minute step. |
| BR-6 | Bookings in the same room on the same date do not overlap: `newStart < existingEnd && existingStart < newEnd` is a conflict. |
| BR-7 | On an edit, a booking does not conflict with itself. |
| BR-8 | A new start must not be before now. |
| BR-9 | On a past date, the user can see bookings but cannot create one. |
| BR-10 | A booking with a start equal to now or before now is view-only: no edit, no delete. |
| BR-11 | An edit can change the date, and the room in the same office. The other rules apply to the new date and room. |
| BR-12 | Weekends are valid. Future dates have no limit. |
| BR-13 | Title is optional. An absent title, an empty title and a title of spaces only mean no title, and no title is saved. A given title has 2 to 100 characters after trim, and the trimmed title is saved. For a booking with no title, the UI shows `Сотрудник #1 HH:mm`, where HH:mm is the start. In a PATCH, an empty title removes the title. |
| BR-14 | Equal titles are valid. No title text is forbidden. |
| BR-15 | An edit cannot change the office. |

### 2.1 Border cases

Working hours are 09:00-18:00. If a case gives no other data, the date is in the future and the room has no other booking.

| Rule | Valid | Not valid |
|---|---|---|
| BR-1 | 09:00-09:30; 17:30-18:00 | 08:30-09:30; 17:30-18:30 |
| BR-2 | | 10:00-10:00; 11:00-10:00 |
| BR-3 | 10:00-10:30 | |
| BR-4 | 10:00-12:00 | 10:00-12:30 |
| BR-5 | | 10:15-11:00 |
| BR-6, existing 10:00-11:00 | 09:00-10:00; 11:00-12:00; 10:00-11:00 in another room | 10:00-11:00; 10:30-11:30; 09:30-11:30 |
| BR-6, existing 10:30-11:00 | | 10:00-12:00 |
| BR-6, existing 10:00-12:00 | | 10:30-11:00 |
| BR-7, edit of 10:00-11:00 | 10:30-11:30; change of the title only | 10:30-11:30 if another booking is 11:00-12:00 |
| BR-8, today | Start 10:00, now 10:00 | Start 10:00, now 10:01; start 17:30, now 17:31 (no slot remains today) |
| BR-9 | | Yesterday, 10:00-11:00 |
| BR-10, booking today 10:00-11:00 | Edit or delete, now 09:59 | Edit or delete, now 10:00, 10:30 or 11:00 |
| BR-11 | Move to a free room of the same office | Move to a past date; move to a room where the time is occupied |
| BR-12 | Saturday or Sunday in the future | |
| BR-13 | `" AB "`, saved as `"AB"`; 100 characters; absent, empty or spaces only, saved with no title | `" A "`; 101 characters |
| BR-15 | | Move to a room of the other office |

- Time zone, office in UTC+4: at 23:00 UTC on 23 December, today is 24 December and 23 December is a past date.
- BR-8 with BR-10: at 10:00 the user can create a booking 10:00-11:00. It is view-only at once.

### 2.2 Default interval in the form

- A new booking has a duration of 1 hour, or 30 minutes if 1 hour does not fit.
- If the start changes, the duration stays. If it does not fit, it becomes the longest duration that fits.
- A duration fits if the interval obeys BR-1, BR-4, BR-6 and BR-7.

| Action | Condition | Result |
|---|---|---|
| New booking, start 10:00 | Free from 10:00 to 11:00 or later | 10:00-11:00 |
| New booking, start 10:30 | Free from 10:00 to 11:00 | 10:30-11:00 |
| New booking, start 10:00 | Free from 10:00 to 10:30 | 10:00-10:30 |
| New booking, start 17:30 | End of the working hours | 17:30-18:00 |
| Start of 10:00-11:00 changes to 14:00 | Free | 14:00-15:00 |
| Start of 10:00-12:00 changes to 14:00 | Next booking at 15:30 | 14:00-15:30 |
| Start of 10:00-12:00 changes to 17:00 | End of the working hours | 17:00-18:00 |
| Edit of 10:00-11:00, start changes to 10:30 | No other booking | 10:30-11:30 |

## 3. Data and API

```ts
type Room = { id: string; name: string };

type Office = {
  id: string;
  name: string;
  rooms: Room[];
  timeZone: string;                             // UTC+4 for both offices in the mock
  workingHours: { start: string; end: string }; // HH:mm, 09:00 and 18:00 for both offices in the mock
};

type Booking = {
  id: string;
  roomId: string;
  date: string;  // YYYY-MM-DD
  start: string; // HH:mm
  end: string;   // HH:mm
  title?: string;
};

type CreateBookingBody = Omit<Booking, 'id'>;
type UpdateBookingBody = Partial<CreateBookingBody>; // only the changed fields

type ApiError = {
  code: 'VALIDATION' | 'CONFLICT' | 'NOT_FOUND' | 'READ_ONLY' | 'INTERNAL';
  message: string; // the UI does not show it
};
```

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/offices` | | 200, `Office[]` | 500 |
| `GET /api/bookings?date=YYYY-MM-DD` | | 200, `Booking[]` of all rooms | 500 |
| `POST /api/bookings` | `CreateBookingBody` | 201 | 422, 409, 500 |
| `PATCH /api/bookings/:id` | `UpdateBookingBody` | 200 | 404, 422, 409, 500 |
| `DELETE /api/bookings/:id` | | 204 | 404, 422, 500 |

| Status | `code` | Condition |
|---|---|---|
| 422 | `VALIDATION` | Violation of a rule other than BR-6 and BR-10, or unknown `roomId` |
| 422 | `READ_ONLY` | Violation of BR-10 |
| 409 | `CONFLICT` | Violation of BR-6. The server checks this after the 422 rules. |
| 404 | `NOT_FOUND` | The booking does not exist |
| 500 | `INTERNAL` | Server error |

- The API layer is separate from the UI. A real API can replace the mock without UI changes.
- The mock uses MSW, also in the production build, and keeps data in `localStorage`. Each visitor has separate data. It starts with seed bookings.
- The default response delay is 400 ms.
- For PATCH, the server applies the rules to the booking with the changes included.

## 4. UI

### 4.1 Behaviour

| Item | Behaviour |
|---|---|
| Language | Russian |
| View | A vertical day scale of one room. The user selects the office, the room and the date. |
| First screen | Today, the first office, its first room. A draft has priority. |
| Unavailable times | Occupied and past times are disabled options in the form. |
| Selected time that becomes unavailable | It stays selected. The error shows only on submit. |
| Open form | The office, room and date controls in the header and the other bookings are locked until the form closes. The day scale shows the date and room of the form. A click on a free slot sets start and end only. |
| Successful create or edit | The form closes and a success toast shows. The view shows the saved date and room. |
| "Закрыть" | The form closes. The view shows the office, room and date from before the form opened. After a restored draft, it stays on those of the draft. |
| Delete | Needs a confirmation. A successful delete from the edit form closes the form. |
| Other tabs | After a change, BroadcastChannel refreshes the list in other tabs. An open form and its draft do not react. |

Draft of the form, in `sessionStorage`:

1. The first network failure on submit creates the draft. After that, each change of a form value rewrites it.
2. After a reload in the same tab, the form opens at once with the draft and the note "Черновик восстановлен".
3. A successful save, "Закрыть" or a successful delete from the edit form removes the draft.

### 4.2 States and errors

The UI shows its own clear Russian text for each `code` and for a network failure. A conflict is expected behaviour, not a defect.

| State or event | Behaviour |
|---|---|
| Offices or list: loading | A loading state |
| Offices or list: request failed | An error and a "Повторить" button |
| List: no bookings | An empty state |
| Form: input violates a rule | An error in the form |
| Form: request in progress | A submit state |
| Create or edit: any failure | The form stays open, keeps all input and shows an error. |
| Edit: 404 | Also, the list refreshes. |
| Create or edit: 409 | Also, the list refreshes. The UI does not suggest another slot. |
| Create or edit: network failure | Also, the list refreshes. The form stays, even if the refresh fails. |
| Delete: success, or 404 | 404 is a success. A toast shows. |
| Delete: other failure | The booking stays in the list. The confirmation dialog stays open and shows the error. An edit form below it keeps its input. |

### 4.3 Acceptance criteria

- Responsive: the UI operates at widths from 375 px.
- Accessibility: keyboard operation, visible focus, field labels, WCAG AA contrast.

## 5. Dev/QA panel

- Scenarios: 409, 500, network failure, delay, data reset, a set "now" time.
- A simulated 409 also adds a competing booking to the data.
- The set "now" applies to the UI and to the mock server.
- The panel is in the dev server and in the demo build (`vite build --mode demo`), which goes to Vercel. The default production build must not contain it.
- The panel is sticky at the bottom of the window and looks clearly like a developer tool.
- A data reset restores the seed bookings, closes an open form, removes the draft, clears the set "now" and the scenario, shows the first screen and a toast.

## 6. Stack

Vite, React, TypeScript, MSW, TanStack Query, CSS Modules, React Hook Form, zod, day.js, Vitest, Playwright, ESLint.

## 7. E2E scenario

1. Fill in the form for a new booking and submit. The mock returns a simulated 409.
2. Check that the form keeps the input and that the list shows the competing booking.
3. Select another time and submit. The submit succeeds.
