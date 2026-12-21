# KablanPro Web

Contractor cash-flow app for the browser. Sign in with Google, then manage projects, expenses, invoices, workers, clients, and analytics.

The web app uses the same Firebase project and Firestore schema as the Android app (`contractorcashflow-3befd`). Dates are epoch milliseconds, enums are uppercase, and receipt files live at `users/{uid}/receipts/{expenseId}.{ext}`.

## Run

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
```

Default language is Hebrew (RTL). Default currency is ILS. Every signed-in user has full access to projects, workers, expenses, invoices, OCR, export, and analytics.

Do not deploy Firebase Hosting unless asked. Do not change Firestore or Storage rules from this repo.
