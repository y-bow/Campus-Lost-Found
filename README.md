# Campus Lost and Found Portal

A full-stack web app for a university campus. Students can report lost and found items, search what others have reported, and claim things they recognise. The person who reported an item can approve or reject claims, and admins can manage everything through a dashboard.

The frontend is plain HTML, CSS and JavaScript modules. The backend is Node.js and Express with MongoDB. Passwords are hashed with bcrypt, sessions use JWTs, and photos are uploaded to Cloudinary.

## What is in the project

```
config/          environment, database and Cloudinary setup
controllers/     request handling for auth, items, claims, duplicates and admin
middleware/      token checks, admin checks, validation, uploads, error handling
models/          User, Item and Claim schemas
routes/          API route definitions
utils/           small shared helpers
seeds/           sample data
public/
  pages/         HTML pages
  css/           stylesheet
  js/            API client, auth, UI helpers and one module per page
app.js           Express app setup
server.js        starts the server
```

## Setup

You need Node.js 18 or newer and a MongoDB database. A local MongoDB install works, or you can use MongoDB Atlas.

1. Install the packages:

   ```
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in the values. At minimum you need `MONGODB_URI` and a long random `JWT_SECRET`.

3. Start the app:

   ```
   npm run dev
   ```

   Use `npm start` for a normal, non-watching start.

4. Open `http://localhost:5000`.

5. Add some sample data (optional but useful):

   ```
   npm run seed
   ```

   This clears the existing users, items and claims first, then creates a fresh set. Log in again afterwards because old tokens will no longer match any user.

### Local seed logins

These credentials are only for a fresh local database. Do not run the seed script against the deployed database because it clears existing users, items and claims.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@saiuniversity.edu.in` | `Admin@12345` |
| User | `aarav@scds.saiuniversity.edu.in` | `Student@123` |
| User | `meera@scds.saiuniversity.edu.in` | `Student@123` |
| User | `rohan@scds.saiuniversity.edu.in` | `Student@123` |
| User | `sneha@scds.saiuniversity.edu.in` | `Student@123` |

The seed creates 24 items across several categories and campus locations, plus claims in pending, approved and rejected states.

## Environment variables

| Variable | What it is |
|---|---|
| `PORT` | Port the server listens on. Render sets this for you. Defaults to `5000`. |
| `NODE_ENV` | `development` or `production`. Unexpected errors always return a generic message; development also logs them for debugging. |
| `MONGODB_URI` | Connection string for your MongoDB database. Required. |
| `JWT_SECRET` | Long random string used to sign tokens. Required. |
| `JWT_EXPIRES_IN` | How long tokens last. Defaults to `7d`. |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for image uploads. |
| `CLOUDINARY_API_KEY` | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret. |
| `CLIENT_URL` | Comma-separated origins allowed by CORS. The frontend is served from the same origin, so `http://localhost:5000` is fine locally. Set it to your Render URL when deployed. |

Image uploads need all three Cloudinary values. Without them, the API returns `503` if a file is attached. Images are limited to JPG, PNG or WEBP and 5 MB.

## API responses

Successful requests return:

```json
{ "success": true, "data": { } }
```

Errors return:

```json
{ "success": false, "error": { "message": "...", "code": "...", "details": [] } }
```

`details` is only present for validation errors. Useful codes include `UNAUTHORIZED`, `INVALID_TOKEN`, `FORBIDDEN`, `VALIDATION_ERROR`, `EMAIL_IN_USE`, `DUPLICATE_CLAIM`, `NOT_FOUND` and `RATE_LIMITED`.

There is no logout endpoint. The frontend logs out by deleting the stored token.

## API endpoints

Auth is "token" when an `Authorization: Bearer <token>` header is required. "Admin" means a token belonging to an admin user.

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | None | Create a new user account and return a token. |
| POST | `/api/auth/login` | None | Log in with email and password and return a token. |
| GET | `/api/auth/me` | Token | Get the currently logged-in user. |
| PATCH | `/api/auth/me` | Token | Update the current user's display name. |
| GET | `/api/items` | None | List items with search, filters, sorting and pagination. |
| GET | `/api/items/duplicates/check` | None | Find existing reports similar to a draft report. |
| GET | `/api/items/mine` | Token | List the current user's own listings. |
| POST | `/api/items` | Token | Create an item. Accepts JSON or multipart form data with an optional `image` file. |
| GET | `/api/items/:id` | None | Get one item with its owner details. |
| PATCH | `/api/items/:id` | Token (owner or admin) | Update an item. |
| DELETE | `/api/items/:id` | Token (owner or admin) | Delete an item and its claims. |
| GET | `/api/items/:id/claims` | Token (owner or admin) | List claims on one of your items. |
| POST | `/api/items/:id/claims` | Token | Submit a claim on someone else's open item. |
| GET | `/api/claims/mine` | Token | List claims made by the current user. |
| PATCH | `/api/claims/:id/status` | Token (item owner or admin) | Approve or reject a claim. |
| GET | `/api/admin/stats` | Admin | Get totals and items per category. |
| GET | `/api/admin/items` | Admin | List all listings with the same query options as `/api/items`. |
| PATCH | `/api/admin/items/:id/status` | Admin | Set any item's status to open or resolved. |
| DELETE | `/api/admin/items/:id` | Admin | Delete any listing. |
| GET | `/api/admin/claims` | Admin | List all claims, optionally filtered by status, item or claimant. |
| PATCH | `/api/admin/claims/:id/status` | Admin | Set any claim to pending, approved or rejected. |
| GET | `/api/admin/users` | Admin | List all users. |
| PATCH | `/api/admin/users/:id/role` | Admin | Change a user between `user` and `admin`. |
| DELETE | `/api/admin/users/:id` | Admin | Delete a user, their listings and related claims. |

Query options for `GET /api/items` and `GET /api/admin/items`:

- `q` — keyword search across title and description
- `category` — one of `electronics`, `books`, `id-cards`, `keys`, `clothing`, `bottles`, `accessories`, `other`
- `location` — case-insensitive partial match
- `type` — `lost` or `found`
- `status` — `open` or `resolved`
- `sort` — `newest`, `oldest`, `date_desc` or `date_asc`
- `page` — starts at `1`
- `limit` — `1` to `50`, defaults to `12`

Approving a claim marks its item resolved and rejects other pending claims on it. Rejecting an approved claim reopens the item if no other approval remains. Claims are not accepted on resolved items, and a user can only claim an item once.

## Deploying on Render

1. Create a MongoDB Atlas cluster and allow connections from Render. Copy its connection string.
2. In Render, create a **Web Service** and point it at your repository.
3. Use these settings:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
4. Add the environment variables from `.env.example` in Render's Environment section. Set `MONGODB_URI` to your Atlas string, generate a strong `JWT_SECRET`, set `NODE_ENV` to `production`, and set `CLIENT_URL` to your Render service URL. Add your Cloudinary values if you want photos to work.
5. Render supplies `PORT` automatically. The server reads it from the environment, so nothing needs changing in the code.
6. The deployed database already contains sample items and an admin account. Do not run `npm run seed` against production; it clears existing users, items and claims. The seed command is only for a fresh local database.

Render's free plan puts services to sleep when idle, so the first request after a pause can take a few seconds.

### Static-only preview

If you publish only the `public/` folder as a Render Static Site (publish directory `public`, no build command), the home and browse pages automatically fall back to `public/seed/seed_data.json` when `/api/items` is unavailable. Accounts, reporting and claims are disabled in that mode. Add `?static=1` to any page URL to force this mode even when a backend exists.

## Postman API tests

The `postman/` folder contains a ready-to-import Postman collection and environment:

- `postman/Campus-Lost-Found.postman_collection.json`
- `postman/Campus-Lost-Found.postman_environment.json`

How to run:

1. Import both files into Postman.
2. Select the **Campus Lost and Found - Postman** environment.
3. Leave `testEmail`, `altEmail`, `itemTitle`, `itemId`, `claimId`, `token` and `altToken` blank. The collection generates unique campus emails and a unique item title on the first run.
4. Run the requests in order from **01** to **15**. Every request has assertions, so the Postman Runner shows pass/fail results.
5. Save the run result or a screenshot in `postman/API_TEST_RESULTS.md`.
6. The final request deletes the test item. Remove the generated test users from the database after capturing the results.

The collection covers register, duplicate email, login, wrong password, non-campus email rejection, item creation, search and filters, single item retrieval, owner update, second user registration, unauthorized edit, claim submission, claim approval, invalid item input, and cleanup.

Postman's CLI can also run the same collection:

```
npx newman run postman/Campus-Lost-Found.postman_collection.json \
  -e postman/Campus-Lost-Found.postman_environment.json \
  --reporters cli,json \
  --reporter-json-export postman/newman-results.json
```

## AI assistance

AI assistance was used during development for debugging, UI refinement, and documentation. All generated code was reviewed and understood by the project owner before submission.
