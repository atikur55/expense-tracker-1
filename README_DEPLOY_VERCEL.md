# Expense Tracker - Vercel Deployment

This project now uses:
- Static frontend (`index.html`, `style.css`, `script.js`)
- JavaScript serverless API (`api/expenses.js`)
- Vercel KV for persistent expense data

## 1. Push code to GitHub

```bash
git add .
git commit -m "Convert app to JavaScript + Vercel API"
git push
```

## 2. Create Vercel Project

1. Go to Vercel dashboard
2. Click **Add New... > Project**
3. Import your GitHub repository
4. Click **Deploy**

## 3. Add Vercel KV storage

1. In Vercel project, open **Storage**
2. Create **KV** database
3. Connect KV to this project
4. Redeploy project

When KV is connected, Vercel automatically adds required env vars:
- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`

## 4. Verify API

Open in browser:
- `/api/expenses`

Expected response:
```json
{"success":true,"expenses":[]}
```

## Notes

- `api.php` and `index.php` are no longer required for Vercel deployment.
- Keep `index.html` as the main frontend entry.
