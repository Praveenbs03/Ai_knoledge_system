This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

---

## Knowledge Base MVP (Web) - FastAPI + MySQL + JWT/RBAC + Chroma

Minimal working system where:
- **Admin** uploads documents and creates/assigns tasks
- **Users** use **AI-powered semantic search** (embeddings + Chroma) to retrieve relevant text and then complete their tasks

Web UI is in `frontend/` and the API is in `backend/`.

### Mandatory components implemented
- JWT authentication
- RBAC roles: `admin`, `user`
- MySQL schema (PK/FK) with `users`, `roles`, `tasks`, `documents`, `activity_logs`
- Document upload (`.txt`; `.pdf` optional)
- Embedding-based semantic search (local `sentence-transformers` -> vectors -> **Chroma**, not LLM retrieval)
- Task lifecycle: `pending -> completed`
- Filtering API: `GET /tasks?status=...&assigned_to=...`
- Activity logging: login, task update, document upload, search
- Basic analytics: total tasks, pending vs completed, most searched queries + total searches

## Quick start (recommended)

### 1) Configure MySQL
Create database:
```sql
CREATE DATABASE IF NOT EXISTS knowledge_mvp
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

Copy env and configure:
```sh
cp backend/.env.example backend/.env
```

Set `DATABASE_URL` to your MySQL user/password and DB name.

### 2) Run backend
```sh
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Seeded accounts (after first successful startup):
- `admin@example.com` / `admin123`
- `user@example.com` / `user123`

### 3) Run frontend
```sh
cd frontend
npm install
npm run dev
```

Open the UI at the Vite URL shown in the terminal (usually `http://localhost:5173/`).

## Important: optional MySQL-less smoke test
If MySQL is not running, you can set:
- `USE_SQLITE_DEV=true`

Backend will start using a local SQLite file for quick checks, but the evaluation submission should use **MySQL**.

### Environment variables
Backend reads these from `backend/.env`:
- `DATABASE_URL`
- `USE_SQLITE_DEV` (optional, for smoke test)
- `JWT_SECRET`, `JWT_ALGORITHM`
- `UPLOAD_DIR`
- `CHROMA_PERSIST_DIR`
- `EMBEDDING_MODEL`

## Required API endpoints
- `POST /auth/login`
- `GET /tasks` (supports filtering via `status`, `assigned_to`)
- `POST /tasks` (admin only)
- `PATCH /tasks/{task_id}` (user can mark `pending -> completed`)
- `GET /documents`
- `POST /documents` (admin only, upload `.txt` and optional `.pdf`)
- `POST /search` (semantic search)
- `GET /analytics` (admin only)

## Vector DB / Embeddings
- Embeddings are computed with `sentence-transformers` (`EMBEDDING_MODEL`)
- Vectors + chunk text are stored in **Chroma** at `backend/data/chroma`
- `backend/data/` must not be committed to GitHub

## Smaller GitHub upload
If you only need the MVP (web), you can remove the React Native template (`android/`, `ios/`, root RN files like `App.tsx`, `metro.config.js`, `jest.config.js`, etc.) in a separate branch to reduce repo size.
Keep: `backend/`, `frontend/`, `docker-compose.yml`, and this README.
