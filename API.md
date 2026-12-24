# API

The app calls these endpoints. Today the files in `src/mocks` answer them with demo data. To switch to the real backend, set `VITE_API_URL` in `.env.local`.

# Accounts

| Request | Body | Success | Errors |
|---|---|---|---|
| `GET /auth/session` | | `200 { user }`, or `{ user: null }` when signed out | |
| `POST /auth/sign-up` | `name, email, password` | `201 { user }`, signed in | `409 email_taken`, `422 invalid_input` |
| `POST /auth/sign-in` | `email, password` | `200 { user }` | `401 invalid_credentials` |
| `POST /auth/sign-out` | | `204` | |
| `POST /auth/forgot-password` | `email` | `202 {}`, always the same | |
| `POST /auth/reset-password` | `token, password` | `204`, all sessions ended | `400 invalid_token`, `422 invalid_input` |
| `PATCH /me` | `name` | `200 { user }` | `401 signed_out`, `422 invalid_input` |
| `POST /me/email` | `email, password` | `200 { user }` | `401 signed_out`, `403 wrong_password`, `409 email_taken`, `422 invalid_input` |
| `POST /me/password` | `current, next` | `204` | `401 signed_out`, `403 wrong_password`, `422 invalid_input` |
| `POST /me/delete` | `password` | `204`, signed out | `401 signed_out`, `403 wrong_password` |

`user` is `{ "id": "...", "name": "Ama Mensah", "email": "ama@example.com" }`.

Errors look like `{ "error": { "code": "email_taken", "message": "That email already has an account." } }`. The message is shown to the user as written.

## Notes for the backend

- **Session:** the app sends cookies (`credentials: 'include'`) and never handles a token. Use an `HttpOnly`, `Secure`, `SameSite` cookie. If the API is on another origin, CORS must name the app's origin and allow credentials, and state-changing requests need CSRF protection. For bearer tokens instead, change `src/api/client.ts` only.
- **Reset email:** link to `/reset-password?token=...`. Tokens should work once and expire (the demo uses 30 minutes).
- **`demoToken`:** the demo returns this from `forgot-password` because it can't send email. **Never return it from the real API.**
- **Changing email:** the demo switches at once. For real accounts, confirm the new address with a link before switching, and tell the old address. The app will need a "check your inbox" message for that.
- **Changing password:** end every other session, keep this one, and cancel any open reset link.
- **Deleting an account:** delete its trackers, logs, points and badges too, and end every session.
- **`demo_account`:** a demo-only error that protects the demo button. The real API doesn't need it.
- **Rate limits:** needed on sign-in, sign-up, forgot-password and every request that checks a password. The demo has none.
- **Passwords:** 8 characters minimum, matching the form.

# Trackers, logs and rewards

All of these need a signed-in user, and answer `401 signed_out` without one. A user can only ever see or change their own trackers.

| Request | Body | Success | Errors |
|---|---|---|---|
| `GET /trackers` | | `200 { trackers }` | |
| `GET /me/rewards` | | `200 rewards` | |
| `GET /me/recap?week=` | | `200 recap`. `week` is a Monday, `YYYY-MM-DD` | `404 not_found` |
| `GET /crew` | | `200 { crew }`, or `crew: null` without one | |
| `POST /crew/gift` | `to`, a member id | `200 { crew }` | `404`, `409 not_needed`, `409 no_spare_day`, `409 already_given` |
| `DELETE /crew/gift` | | `200 { crew }` | `409 already_launched` |
| `POST /crew/nudges` | `to`, a member id | `200 { crew }`, also if already nudged today | `404`, `409 not_needed` |
| `PUT /me/promise` | `days`, 1 to 7, or `null` to stop | `200 rewards` | `422 invalid_input` |
| `POST /trackers` | tracker input | `201 { tracker }` | `422 invalid_input` |
| `PATCH /trackers/:id` | tracker input | `200 { tracker }`, history kept | `404`, `422 invalid_input` |
| `DELETE /trackers/:id` | | `204`. Its logs go too, but the points earned stay | `404` |
| `POST /packs/:pack` | | `201 { trackers }`, the full list. Pack is `money`, `goals`, `health` or `crazy` | `404 not_found` |
| `POST /trackers/:id/logs` | `id, value, timeZone` | `201 { tracker, rewards, earned }` | `404`, `409 already_logged`, `422 invalid_input` |
| `DELETE /trackers/:id/logs/:logId` | | `200 { tracker, rewards }`, points taken back | `404` |

Exact types are in `src/api/trackers.ts` and `src/lib/trackers.ts`.

```json
{
  "id": "t1", "name": "Revenue", "type": "money", "currency": "GHS",
  "direction": "up", "isPrivate": true, "color": "#4dff6a", "icon": "money",
  "target": 1000000, "step": 20000,
  "current": 620000, "progress": 0.62, "streak": 3,
  "todayLogs": [{ "id": "uuid", "value": 20000, "at": "2026-12-24T09:12:00Z" }],
  "history": [0, 20000, 0, 40000]
}
```

**Tracker input** is `type, name, direction, isPrivate, color, icon`, plus:

| Type | Also send |
|---|---|
| money | `target`, `step` |
| number | `target`, `step`, `unit` (may be empty) |
| streak | `target`, in days |
| countdown | `date`, as `YYYY-MM-DD` |
| yesno, rating | nothing |

Names are up to 40 characters, and `type` can't change after creation. `icon` and `color` must be from the lists in `src/api/trackers.ts`. Check everything again on the server.

- **Money** is whole pesewas: `620000` is GHS 6,200.
- **`history`** is one total per day, oldest first, **ending today**, at least 196 days (28 weeks). Fill quiet days with `0`.
- **`current`** by type: money and number, this calendar month's total; rating, this month's average; streak and yesno, the current streak; countdown, days left.
- **`progress`** is 0 to 1. For `"direction": "down"`, `target` is a limit: progress stays 1 until it is passed, then falls.
- **`step`** is what one tap records.
- **Once a day:** yesno, streak, countdown and rating take one log a day.
- **Log ids come from the app.** If the same `id` arrives twice, return the same result without counting it again.
- **Days follow the user's `timeZone`**, so 11:30pm counts for that evening.
- **`rewards`** is `{ points, level, pointsPerLevel, altitude, streaks, badges, promise }`. `altitude` is 0 to 1, the average progress, and sets how high the rocket flies. The demo gives 10 points a log and a level every 100.
- **`earned`** is `{ points, levelUp, goalReached, overLimit, promiseKept, crewLaunched, badges }`, where `badges` lists the names just unlocked. It tells the app when to celebrate, so send `true` only on the log that caused it.
- **`streaks`** is `{ trackerId, current, best, began, covered, passLeft }` for every tracker without a limit. A streak counts days with a log. **One missed day in each Monday-to-Sunday week is covered**: it doesn't break the streak or add to it. A second miss in the same week ends it. `streaksOf` in `src/lib/trackers.ts` is the exact rule. If today has no log yet, count up to yesterday: the day isn't over.
- **`badges`** lists all of them, earned or not: `{ id, name, text, earnedAt, now, target }`. `earnedAt` is `null` until earned. The rules are in `src/mocks/badges.ts`. A badge stays once earned, unless the log that earned it is undone.

## Weekly recap

Types are in `src/api/recap.ts`, and the demo rules and wording are in `src/mocks/recap.ts`.

- **Weeks run Monday to Sunday** in the user's timezone. This request needs their timezone too: save it from their latest log, or agree a parameter.
- **Without `week`**, send last week if anything was logged in it, otherwise this week so far.
- **A square** is one tracker logged on one day, however many times.
- **`squares` and `trackers[].days`** use `null` for days that haven't happened yet.
- **`previous` and `next`** are Mondays, or `null` when there is nothing to show.
- **`canShare`** must be `false` if any private tracker went into a card, totals included. The share picture is drawn in the browser from non-private trackers only.
- **`big`** is drawn in pixels: digits, capitals and full stops only.

## Weekly promise

- **`promise`** in `rewards` is `{ days, week, done, weeks, nudgedBy }`. Any log on any tracker makes that day count.
- **Changing it** counts from this week's Monday. Keep the old value for earlier weeks, so past recaps don't change.
- **`weeks`** is how many were kept in a row. A current week that isn't kept yet doesn't reset it.
- **`earned.promiseKept`** is `true` only on the log that met the promise.

## Crew

Types are in `src/api/crew.ts`. The launch rule is `toFlight` in `src/mocks/crew.ts`, and the crewmates there are invented.

- **A flight** is one Monday-to-Sunday week. `needed` is everyone's weekly promises added up.
- **`fuel`** counts each person's logged days, **up to their own promise**. Extra days are shown, and one a week can be given to a crewmate.
- **It launches** on the first day every promise is filled, by people's own days plus given ones. Someone without a promise adds nothing, and the rocket doesn't wait for them.
- **Gifts ("I've got you"):** someone past their own promise can give one extra day a week to a crewmate who is still short. Nobody can receive more than one a week. Store who gave, to whom and on which day.
- **A gift counts** only while the giver is past their promise and the receiver is short. If the receiver catches up, or the giver undoes the log, it stops counting, and the giver can give again. Send only the ones that count in `flight.gifts`. Once the rocket is up, nothing can be given or taken back, and the gifts in it stay even if the receiver logs later.
- **A gift fills the rocket only.** It never changes anyone's own weekly promise, streaks or logged days.
- **Nudges:** once a day from one person to another, and only to someone who still needs days and hasn't logged today. `crew.nudged` lists who you nudged today. The person nudged gets your first name in `rewards.promise.nudgedBy`, which is empty once they log. A push notification or email can come later.
- **Privacy:** send only each member's name, colour, promise and which days they logged anything. Never send crewmates' trackers, amounts or notes, not even their names or counts. Logging a private tracker still lights the day.
- **Days:** use each member's own timezone for their squares.
- **`earned.crewLaunched`** is `true` only on the log that filled the rocket.
- **Live squares:** the app asks again every 5 seconds while the screen is open. A push channel can replace that later.
- **`previous`** is last week's flight, with whoever had a promise then. `launches` counts launches in a row, and this week counts once it is up.
