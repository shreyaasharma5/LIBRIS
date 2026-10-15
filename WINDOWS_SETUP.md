# LIBRIS — Windows setup and login troubleshooting

This project has two application roots: `Backend` (Express/MongoDB) and `Frontend` (React/Vite). This portable archive excludes `node_modules`, Git internals, macOS metadata, local `.env` files, and an orphan root lockfile. Windows will install its own dependencies.

## Requirements
- Windows 10/11
- Node.js 22 LTS (includes npm)
- A MongoDB Atlas connection string or reachable local MongoDB
- Optional Gemini API key
- Google OAuth Web client ID for Google sign-in

## 1. Configure backend
Open a VS Code terminal at the `LIBRIS` folder and run in PowerShell:

```powershell
cd Backend
Copy-Item .env.example .env
```

Edit `Backend/.env` and set these values:

- `PORT=5001`
- `MONGO_URI`: your valid MongoDB URI; use the correct database user's password and URL-encode special characters in it.
- `JWT_SECRET`: generate a private secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste the output. Do not leave `replace_with_a_long_random_secret`.
- `GOOGLE_CLIENT_ID`: the Web OAuth client ID configured for this app.
- `GEMINI_API_KEY`: optional; only needed for Gemini-enhanced search.

Allow your current public IP in MongoDB Atlas Network Access. A successful DB connection is necessary but does not itself mean an email/password account exists.

## 2. Configure frontend
Open a second terminal at the `LIBRIS` folder:

```powershell
cd Frontend
Copy-Item .env.example .env
```

Confirm `Frontend/.env` contains exactly:

```dotenv
VITE_API_URL=http://localhost:5001
```

The frontend must use port `5001`, not `5000`, because that is the backend port in this setup.

## 3. Install and run
Terminal A:

```powershell
cd Backend
npm install
npm run dev
```

Expected output includes `DB IS CONNECTED` and `LIBRIS API is running at http://localhost:5001`.

Terminal B:

```powershell
cd Frontend
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## 4. Test the API before logging in
Open `http://localhost:5001/api/health`. It should return JSON with `status: "ok"`.

Then try logging in with an email that was previously registered in this same MongoDB database using a password. An arbitrary email will not log in unless an account exists. If an account was created only through Google, use Google sign-in or create/link a password-based account through a supported flow.

## Google sign-in
The Google OAuth Web client must authorize `http://localhost:5173` as a JavaScript origin. The backend `GOOGLE_CLIENT_ID` must match the client ID used by the frontend. If you change the Vite port, update the origin in Google Cloud.

## Security
Never share or commit `.env` files. If credentials were included in a ZIP or shared publicly, rotate the MongoDB database-user password and Gemini API key. Keep `.env` files local; the archive intentionally contains only `.env.example` templates.

## Data safety
Do not run seed, repair, or migration scripts against a shared database unless you intentionally want to modify its data.
