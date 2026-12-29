# Dashboard and statistics module (member 4)

## Run it alone

Terminal 1, local MongoDB running on port 27017:

```powershell
cd backend; npm install; node dev/startStatisticsDev.js
```

Terminal 2. For a phone, use the PC's Wi-Fi address (`ipconfig`) instead of `localhost`:

```powershell
cd mobile; npm install; Copy-Item .env.example .env; npx expo start
```

Without `mobile/.env`, the screens show demo data. Tests: `cd backend; node --test test/statistics.test.js`

The dev API recreates the `spendly_dashboard_dev` database at each start. Tests use a temporary one.

## API

Both routes need `Authorization: Bearer <JWT>`. `month` is optional (`YYYY-MM`, current month by default).

| Route | `data` |
|---|---|
| `GET /api/statistics/monthly?month=2026-12` | `totalMinor`, `transactionCount`, `budget` (or `null`), `trend` (6 months) |
| `GET /api/statistics/categories?month=2026-12` | `totalMinor`, `categories[]` with `name`, `color`, `totalMinor`, `percentage` |

Amounts are integers in centimes. Months start and end in UTC, like the transactions module.

## MongoDB concepts to explain orally

- **`$match` first**: keeps only the user's transactions for the period. In first position it can use the
  `{ userId, date }` index instead of reading the whole collection.
- **`new ObjectId(userId)`**: the JWT contains a string. `find()` in Mongoose converts it, `aggregate()` does not;
  without the conversion nothing matches.
- **`$gte` start, `$lt` next month**: includes the last millisecond of the month and works for 28 to 31 days.
- **`$group` + `$sum`**: one result per month (`$dateToString`) or per category (`$categoryId`).
  `$sum: '$amountMinor'` adds amounts, `$sum: 1` counts documents.
- **`$lookup` after `$group`**: joins `categories` once per category, not once per transaction.
  Its inner `$match` on `userId` prevents showing another user's category.
- **`$unwind`**: `$lookup` returns an array; this turns it into an object.
  `preserveNullAndEmptyArrays` keeps the amount even if the category no longer exists.
- **General budget**: the document whose `categoryId` is `null` for that user and month.

## React Native concepts

- `useMonthData` reloads on focus (`useFocusEffect`), so a new expense appears when coming back.
  It ignores an old answer that arrives after a newer request.
- `DataScreen` handles loading, errors with "Try again", and pull to refresh for both screens.
- `statisticsService` reads the JWT from AsyncStorage and sends it in the `Authorization` header.

## At integration

1. In `backend/src/app.js`, before the 404 handler:
   `app.use('/api/statistics', authMiddleware, statisticsRoutes);`
   The middleware must set `req.user.userId`.
2. In `mobile/App.js`, show `<DashboardTabs />` after login.
3. Agree on the AsyncStorage key of the JWT (this module reads `token`).
4. Delete `backend/dev/`, and the `/dev/token` part of `mobile/src/services/statisticsService.js`.
   The tests use `backend/dev/statisticsDevApp.js`: point them to the real app first.
5. After the MVP: cache `/monthly` in Redis (`spendly:stats:<userId>:<month>`, 300 s). The key must be deleted
   when a transaction **or a budget** changes, and for the 5 following months too, because of `trend`.
