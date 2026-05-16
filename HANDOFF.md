# UC Rivals — Project Handoff Document

**Date:** May 16, 2026  
**Original developer:** Rehaan  
**Purpose:** Full handoff so a new developer can pick up and continue this project from scratch on a new machine.

---

## What Is This Project?

UC Rivals is a mobile-first competitive trivia platform exclusively for University of California (UC) students. Students verify their UC `.edu` email, select their campus and major, and get matched daily against a student from a **different** UC campus with the **same major** for a live 10-question timed quiz battle. Winners gain Elo rating points, losers drop. Rankings are tracked globally, per campus, and per major — creating an inter-campus academic rivalry system.

Think: Kahoot meets Duolingo streaks meets esports leaderboards, but exclusively for UC students competing academically.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile App | React Native (Expo SDK 51, Expo Router) |
| State Management | Redux Toolkit |
| Backend API | Node.js + TypeScript + Express |
| Real-time Game | Socket.io |
| Database | PostgreSQL (via Prisma ORM) |
| Cache / Queue | Redis (ioredis) |
| Authentication | Firebase Auth (email/password + .edu verification) |
| AI Questions | Anthropic Claude API (`claude-opus-4-5`) |
| Infrastructure | Docker Compose (local), Dockerfile (production) |

---

## Project Structure

```
Rehaan-UC-Ranking-App/
├── .env                          ← Root env file (has Anthropic + other keys — DO NOT COMMIT)
├── .gitignore
├── SETUP.md                      ← Quick setup guide
├── HANDOFF.md                    ← This file
├── docker-compose.yml            ← Runs PostgreSQL + Redis + Backend
│
├── backend/
│   ├── .env.example              ← Template — copy to .env and fill in
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   └── schema.prisma         ← Full database schema
│   └── src/
│       ├── server.ts             ← Express + Socket.io entry point
│       ├── config/
│       │   ├── index.ts          ← All env vars loaded here
│       │   ├── firebase.ts       ← Firebase Admin SDK init
│       │   ├── prisma.ts         ← Prisma client singleton
│       │   └── redis.ts          ← Redis client + key helpers
│       ├── middleware/
│       │   ├── auth.ts           ← Firebase token verification middleware
│       │   └── validate.ts       ← Zod request validation middleware
│       ├── routes/
│       │   ├── auth.ts           ← POST /register, GET /me, POST /verify-email
│       │   ├── users.ts          ← GET/PATCH profile, history, achievements
│       │   ├── leaderboard.ts    ← Global, campus, major, campus-standings
│       │   └── games.ts          ← GET game details + review
│       ├── services/
│       │   ├── ai/
│       │   │   └── questionGenerator.ts  ← Claude API question generation
│       │   ├── matchmaking/
│       │   │   └── queue.ts      ← Redis matchmaking queue logic
│       │   └── ranking/
│       │       └── elo.ts        ← Elo rating + speed bonus calculation
│       ├── socket/
│       │   └── gameEngine.ts     ← Full real-time game loop (Socket.io)
│       ├── types/
│       │   └── index.ts          ← All shared types, enums, constants
│       └── utils/
│           ├── logger.ts         ← Winston logger
│           └── seed.ts           ← Seeds achievement table
│
└── frontend/
    ├── .env.example              ← Template — copy to .env and fill in
    ├── app.json                  ← Expo config
    ├── package.json
    ├── tsconfig.json
    ├── app/                      ← Expo Router file-based routing
    │   ├── _layout.tsx           ← Root layout: Redux Provider + Firebase auth listener
    │   ├── index.tsx             ← Auth gate (redirects to login or home)
    │   ├── login.tsx             ← Login / Sign Up screen
    │   ├── onboarding.tsx        ← Campus + Major + Year selection
    │   ├── matchmaking.tsx       ← Matchmaking lobby
    │   ├── game.tsx              ← Live quiz battle
    │   ├── leaderboard.tsx       ← Standalone leaderboard page
    │   └── (tabs)/
    │       ├── _layout.tsx       ← Bottom tab navigator
    │       ├── home.tsx          ← Home dashboard tab
    │       ├── leaderboard.tsx   ← Leaderboard tab
    │       └── profile.tsx       ← Profile tab
    └── src/
        ├── components/
        │   └── common/
        │       ├── GradientButton.tsx  ← Reusable gradient button
        │       └── RankBadge.tsx       ← Tier badge (Bronze/Silver/Gold/Diamond/Elite)
        ├── constants/
        │   ├── api.ts            ← API URLs, campus list, majors list
        │   └── theme.ts          ← Colors, fonts, spacing, tier colors
        ├── hooks/
        │   └── useAppDispatch.ts ← Typed Redux hooks
        ├── screens/
        │   ├── LoginScreen.tsx
        │   ├── OnboardingScreen.tsx
        │   ├── HomeScreen.tsx
        │   ├── MatchmakingScreen.tsx
        │   ├── GameScreen.tsx
        │   └── LeaderboardScreen.tsx
        ├── store/
        │   ├── index.ts          ← Redux store
        │   └── slices/
        │       ├── authSlice.ts  ← User profile state + async actions
        │       └── gameSlice.ts  ← Active game state (question, scores, status)
        └── utils/
            ├── firebase.ts       ← Firebase Auth client helpers
            └── socket.ts         ← Socket.io client singleton
```

---

## What Is 100% Complete

### Backend
- [x] PostgreSQL database schema (Users, Games, GameQuestions, GameAnswers, Questions, Achievements, UserAchievements, DailyChallenge)
- [x] Prisma ORM setup with all models and relations
- [x] Firebase Admin SDK authentication middleware
- [x] UC `.edu` email domain validation on registration (all 9 campuses)
- [x] REST API routes: `/api/auth`, `/api/users`, `/api/leaderboard`, `/api/games`
- [x] Elo rating system with speed bonuses and win-streak multipliers
- [x] Redis-based matchmaking queue (cross-campus, same-major, rank-aware)
- [x] Socket.io real-time game engine (full game loop: countdown → questions → answers → review → result)
- [x] Claude API question generation (major-specific, difficulty-scaled, anti-duplication logic)
- [x] Questions tagged by topic, Bloom's taxonomy level, difficulty
- [x] Question "seen by user" tracking to avoid repeats
- [x] Auto-generates new questions when the pool is too small
- [x] Leaderboard endpoints: global, per campus, per major, campus-vs-campus standings
- [x] Daily game limit tracking (Redis)
- [x] Reconnect handling in Socket.io
- [x] Rate limiting, CORS, Helmet security headers, compression
- [x] Winston logging
- [x] Docker Compose config (postgres + redis + backend)
- [x] Dockerfile for production backend
- [x] Achievement seeder (13 achievements pre-defined)
- [x] Game history endpoint with pagination
- [x] User profile PATCH endpoint

### Frontend
- [x] Expo Router project setup with TypeScript
- [x] Redux store with typed hooks
- [x] `authSlice` — user profile state, register, fetchProfile actions
- [x] `gameSlice` — full game state machine (idle → searching → matched → countdown → question → review → finished)
- [x] Firebase Auth client (signUp, signIn, signOut, onAuthChange, getIdToken)
- [x] Socket.io client singleton (connect, disconnect, reconnect)
- [x] Root layout with Firebase auth state listener auto-routing
- [x] Auth gate (index.tsx) redirects to login/onboarding/home based on state
- [x] Login screen (sign in / sign up tabs, `.edu` email validation, error handling)
- [x] Onboarding screen (4-step: campus → major category → specific major → graduation year + display name)
- [x] Home dashboard (rank card, W/L/streak stats, daily battle CTA, "played today" state)
- [x] Matchmaking lobby (animated VS screen, elapsed timer, cancel)
- [x] Game screen (Kahoot-style: timer bar, 4-color options, opponent status, haptics, countdown, result reveal)
- [x] Leaderboard screen (4 tabs: Global, Campus, Major, UC Campus War/standings)
- [x] Profile screen (full stats grid, streak calendar, academic info, logout)
- [x] Bottom tab navigation (Home, Rankings, Profile)
- [x] `GradientButton` component (4 variants: primary, accent, danger, outline)
- [x] `RankBadge` component (shows tier icon + color + optional points)
- [x] Dark theme design system (colors, spacing, radius, fonts)
- [x] All 9 UC campus colors defined
- [x] All major categories and majors defined (15 categories, 100+ majors)

---

## What Is NOT Done (Remaining Work)

These features are **designed and architected** but not yet implemented. The database schema and types support all of them.

### High Priority (Core Features)

1. **Push Notifications**
   - Notify user when daily match is ready
   - "Your rival is waiting!" when matched
   - Streak reminder if they haven't played
   - Use: `expo-notifications` on frontend, Firebase Cloud Messaging on backend
   - Backend needs: `POST /api/notifications/send` endpoint

2. **Email Verification Gate**
   - Backend `/verify-email` endpoint exists, but the frontend doesn't block unverified users from playing
   - Add a "Verify your email" screen between onboarding and home
   - Poll the `/verify-email` endpoint after onboarding

3. **Achievement System (Frontend)**
   - Backend stores achievements and `UserAchievement` records
   - The seed script creates 13 achievements
   - The profile screen shows a placeholder — needs to actually fetch and display earned badges
   - Need to add achievement-unlocking logic in `gameEngine.ts` after game completion
   - Frontend: `GET /api/users/:userId/achievements` already exists

4. **Match History Screen**
   - Backend: `GET /api/users/:userId/history` is built and paginated
   - Frontend: "History" button on home and profile link to nowhere
   - Need: `frontend/app/history.tsx` screen that calls this endpoint and lists past games

5. **Game Review Screen**
   - After a game, players should be able to tap "Review Answers" to see every question + explanation
   - Backend: `GET /api/games/:gameId/review` is fully built
   - Frontend: needs a `frontend/app/game-review.tsx` screen

6. **Question Explanation During Review**
   - In `GameScreen.tsx`, the explanation box shows `"Next question coming up..."` as placeholder
   - The real explanation is in `game.questionResult` — wire it in

7. **Profile Name Entry on Onboarding**
   - `OnboardingScreen.tsx` uses `Alert.prompt()` for iOS only (won't work on Android)
   - Replace with a proper `TextInput` inside the confirm step for cross-platform support

### Medium Priority

8. **Social Sharing**
   - "Share your victory" button on game result screen
   - Use `expo-sharing` or `expo-clipboard`
   - Generate a simple result card image or text snippet

9. **Campus-vs-Campus Events (Weekly)**
   - Schema has `DailyChallenge` model, extend it to weekly campus tournaments
   - Backend: scheduled job (cron) to create weekly challenges
   - Frontend: event banner on home screen

10. **Rivalry Badges**
    - When a user from UCLA beats a UCB student (or vice versa), they earn a rivalry badge
    - Logic belongs in `gameEngine.ts` after `finishGame()`

11. **Profile Photo Upload**
    - `expo-image-picker` is already in `package.json`
    - Backend: needs a file upload endpoint (use AWS S3 or Firebase Storage)
    - Frontend: tap avatar on profile to open image picker

12. **Forgot Password Screen**
    - `resetPassword()` function exists in `frontend/src/utils/firebase.ts`
    - The "Forgot password?" link in `LoginScreen.tsx` doesn't navigate anywhere yet

13. **Rank Progress Bar**
    - Home and profile screens show the current tier but not how far to the next tier
    - Add a progress bar showing points toward next Elo threshold

### Low Priority / Polish

14. **Animations & Transitions**
    - Game screen answers could flash/shake on wrong answer
    - Add confetti animation on win using `react-native-confetti-cannon`
    - Rank-up animation when tier changes

15. **Offline Handling**
    - Show a "No connection" banner using `@react-native-community/netinfo`
    - Gracefully handle Socket.io disconnect mid-game (partial reconnect logic exists in backend)

16. **Admin Panel**
    - No admin UI exists — question moderation, user management, etc.
    - Could be a simple React web app or use Prisma Studio (`npm run db:studio` in backend)

17. **Question Quality Flagging**
    - Players should be able to flag bad/incorrect questions during review
    - Backend: `PATCH /api/questions/:id/flag` endpoint needed
    - Frontend: flag button on review screen

18. **Unit & Integration Tests**
    - No tests exist yet
    - Priority: test the Elo calculator, matchmaking queue logic, question generation

19. **Monetization Screens**
    - No in-app purchase or cosmetic upgrade screens built
    - Would require `expo-in-app-purchases` or a payment provider (Stripe)

20. **Production Deployment**
    - Docker Compose is ready for a single server
    - For scale: need Kubernetes configs, a managed PostgreSQL (e.g. Supabase, AWS RDS), managed Redis (Redis Cloud), and a CDN
    - Backend Dockerfile is production-ready
    - Frontend needs `eas build` config for App Store / Google Play submission

---

## Setup Instructions for New Developer

### Prerequisites
- Node.js v20+
- Docker Desktop
- Expo Go app on your phone (or iOS Simulator / Android Emulator)

### Step 1 — Clone / copy the project

If you have the files, just open the folder. If not, get them from Rehaan.

### Step 2 — Firebase Setup (Required — takes ~10 min)

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project → name it `uc-rivals`
3. Go to **Authentication** → Sign-in method → Enable **Email/Password**
4. Go to **Project Settings** → **Your Apps** → Add a **Web App** → copy the config object (you need this for the frontend `.env`)
5. Go to **Project Settings** → **Service Accounts** → **Generate new private key** → download the JSON file (you need this for the backend `.env`)

### Step 3 — Backend Environment

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in:

```
DATABASE_URL=postgresql://ucrivals:securepassword123@localhost:5432/uc_rivals
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redispassword123
FIREBASE_PROJECT_ID=         ← from Firebase service account JSON: "project_id"
FIREBASE_CLIENT_EMAIL=       ← from Firebase service account JSON: "client_email"
FIREBASE_PRIVATE_KEY=        ← from Firebase service account JSON: "private_key" (keep the quotes and \n characters)
ANTHROPIC_API_KEY=           ← copy from root .env file (sk-ant-api03-...)
JWT_SECRET=any-random-32-char-string-here
PORT=3001
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:19006
```

### Step 4 — Frontend Environment

```bash
cd frontend
cp .env.example .env
```

Open `frontend/.env` and fill in the Firebase **Web App** config values:

```
EXPO_PUBLIC_API_URL=http://localhost:3001/api
EXPO_PUBLIC_SOCKET_URL=http://localhost:3001
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

### Step 5 — Start Everything

**Terminal 1 — Database & Redis:**
```bash
docker-compose up -d postgres redis
```

**Terminal 2 — Backend:**
```bash
cd backend
npm install
npm run db:push       # Creates all tables in PostgreSQL
npm run db:seed       # Seeds the 13 achievements
npm run dev           # Starts backend on http://localhost:3001
```

**Terminal 3 — Frontend:**
```bash
cd frontend
npm install
npx expo start
```

Then press `i` (iOS), `a` (Android), or scan the QR code with Expo Go on your phone.

---

## API Reference Summary

Base URL: `http://localhost:3001/api`

All protected routes require `Authorization: Bearer <firebase-id-token>` header.

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Register new UC student |
| GET | `/auth/me` | Yes | Get own profile |
| POST | `/auth/verify-email` | Yes | Sync email verification from Firebase |
| GET | `/users/:id` | Yes | Get any user's public profile |
| PATCH | `/users/profile` | Yes | Update display name, photo, major |
| GET | `/users/:id/history` | Yes | Paginated game history |
| GET | `/users/:id/achievements` | Yes | Earned achievements |
| GET | `/leaderboard/global` | Yes | Top players globally |
| GET | `/leaderboard/campus/:campus` | Yes | Top players at a campus |
| GET | `/leaderboard/major/:major` | Yes | Top players in a major category |
| GET | `/leaderboard/campus-standings` | Yes | UC campus rankings (avg Elo) |
| GET | `/games/:id` | Yes | Game details |
| GET | `/games/:id/review` | Yes | Full game review with all answers |
| GET | `/health` | No | Health check |

### Socket.io Events

**Client → Server:**
| Event | Payload | Description |
|---|---|---|
| `matchmaking:join` | `{ major: string }` | Join matchmaking queue |
| `matchmaking:leave` | — | Leave the queue |
| `game:answer` | `{ gameId, questionIndex, selectedOption, timeMs }` | Submit answer |
| `game:reconnect` | `{ gameId }` | Reconnect to an active game |

**Server → Client:**
| Event | Payload | Description |
|---|---|---|
| `matchmaking:searching` | — | Confirmed in queue |
| `matchmaking:timeout` | — | No match found in 30s |
| `game:matched` | `{ gameId, roomId, opponent }` | Match found |
| `game:countdown` | `{ seconds: 3 }` | Game starting |
| `game:question` | `{ question, scores }` | New question sent |
| `game:answer:ack` | `{ isCorrect, points, correctOption }` | Answer acknowledgment |
| `game:opponent_answered` | — | Opponent submitted an answer |
| `game:question_result` | `{ correctOption, explanation, scores }` | Question over |
| `game:finished` | `{ winnerId, player1, player2 }` | Game complete with new Elo |
| `game:abandoned` | — | Opponent disconnected |
| `game:state` | `{ gameState }` | Full state on reconnect |

---

## Key Design Decisions (Context for New Dev)

1. **Why Firebase Auth instead of custom JWT?** Firebase handles email verification, token refresh, and `.edu` domain is validated on the backend against a hardcoded allowlist of all 9 UC email domains.

2. **Why Elo instead of a simple point system?** Elo is self-balancing — beating a stronger opponent gives more points than beating a weaker one, which prevents stat padding against easy opponents.

3. **Why Redis for matchmaking instead of the database?** Matchmaking needs to be fast (sub-second), ephemeral (entries expire), and concurrent-safe. Redis sorted sets handle this better than PostgreSQL.

4. **Why Claude API for questions instead of a pre-made dataset?** There is no large dataset of major-specific, difficulty-scaled, non-trivial academic questions across all possible UC majors. Claude generates new ones on-demand and anti-duplication is handled via the `QuestionSeen` table.

5. **Why Expo Router instead of React Navigation directly?** File-based routing is simpler to extend — new screens are just new files. The navigation structure mirrors the file structure which is easy for new contributors to understand.

6. **Daily match limit:** Each user gets one matched game per day (tracked in Redis with a 24-hour TTL). If both players have already played, the game still proceeds (the backend logs it but doesn't block it — this is intentional to allow "rematches").

---

## Environment Variables — Master List

### Root `.env` (already exists — DO NOT share publicly)
Contains: `ANTHROPIC_API_KEY`, `IBKR_*`, `TWITTER_*`, `ALPACA_*`, `TELEGRAM_*`, `GROQ_API_KEY`

Only `ANTHROPIC_API_KEY` is used by this project — copy it to `backend/.env`.

### `backend/.env` (create from `.env.example`)
`DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `ANTHROPIC_API_KEY`, `JWT_SECRET`, `PORT`, `NODE_ENV`, `ALLOWED_ORIGINS`

### `frontend/.env` (create from `.env.example`)
`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SOCKET_URL`, `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`

---

## Estimated Remaining Work

| Priority | Feature | Estimated Hours |
|---|---|---|
| High | Email verification gate (frontend screen) | 2h |
| High | Achievement unlock logic in game engine | 3h |
| High | Achievement display on profile screen | 2h |
| High | Match history screen | 3h |
| High | Game review screen | 2h |
| High | Fix onboarding name input (TextInput instead of Alert.prompt) | 1h |
| High | Wire explanation text in game review phase | 0.5h |
| Medium | Push notifications | 4h |
| Medium | Social sharing (result card) | 3h |
| Medium | Profile photo upload | 4h |
| Medium | Forgot password screen | 1h |
| Medium | Rank progress bar | 1h |
| Medium | Rivalry badges logic | 2h |
| Low | Win/loss animations & confetti | 3h |
| Low | Offline handling banner | 2h |
| Low | Question flagging | 3h |
| Low | Unit tests (Elo, matchmaking) | 4h |
| Low | Production deployment (EAS Build, cloud infra) | 8h |

**Rough total: ~45–50 hours of remaining work for a polished v1.0**

The core gameplay loop (auth → matchmaking → live game → ranking) is fully functional and ready to test.
