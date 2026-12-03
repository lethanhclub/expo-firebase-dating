# Expo + Firebase Dating App

A small but complete dating app: swipe cards, mutual-like matching in a Cloud Function, realtime chat, block and report, and a web admin page for moderation. Everything runs on the local Firebase Emulator Suite, so you can try it without a Firebase project or any keys.

<!-- Record a short screen capture and save it as docs/demo.gif -->
<p align="center">
  <img src="docs/demo.gif" alt="Dating app demo" width="300">
</p>

## Features

**Mobile app (Expo, React Native, TypeScript)**
- Email sign-in and profile setup with a photo uploaded to Storage
- Swipe deck with drag gestures and like/pass buttons (Reanimated + Gesture Handler)
- "It's a match!" screen when the other person already liked you
- Matches list and realtime chat with optimistic sending and paging of older messages
- Block and report from the chat; blocking closes the chat for both people

**Backend (Firebase)**
- Matches are created only by a Cloud Function when two likes meet, inside a transaction so a match is never created twice
- Firestore security rules: users edit only their own data, only match members read and send messages, banned users cannot swipe, only admins can ban
- Rules and functions tested against the emulators

**Admin page (React + Vite)**
- Lists open reports, bans users and resolves reports
- Access needs an `admin` custom claim, checked both in the UI and in the security rules

## Architecture

```
mobile/                    Expo app (expo-router)
├── app/                   screens: sign-in, profile-setup, (tabs)/discover + matches, chat/[matchId]
└── src/
    ├── firebase.ts        connects to the emulators
    ├── api/               profiles, swipes, matches, chat, safety (all Firestore access lives here)
    ├── auth/              AuthProvider (user + profile)
    └── components/        SwipeDeck, ProfileCard, MatchModal, Avatar
functions/src/             Cloud Functions: create match, update chat preview, close chat on block
admin/                     moderation page (React + Vite)
firestore.rules            security rules
tests/                     rules tests and Cloud Function tests (Vitest + emulators)
scripts/seed.ts            demo accounts, 20 fictional profiles, a long chat and a report
```

Data model:

```
users/{uid}                        name, age, bio, photoURL, banned
users/{uid}/swipes/{targetUid}     like: true | false
users/{uid}/blocks/{otherUid}
matches/{uidA_uidB}                users, blocked, lastMessage   (written by Cloud Functions only)
matches/{uidA_uidB}/messages/{id}  senderId, text, createdAt
reports/{id}                       reporterId, reportedId, reason, status
```

## Requirements

- Node 24 LTS
- Java 21 for the Firebase emulators (`brew install openjdk@21`)
- Expo SDK 58 (React Native 0.88). The app runs in Expo Go, no native build needed.
- Firebase CLI is a dev dependency, so no global install is needed

## How to run

```bash
npm install
npm install --prefix functions
npm install --prefix mobile
npm install --prefix admin

# Terminal 1: emulators (Auth, Firestore, Functions, Storage). UI at http://localhost:4300
npm run emulators

# Terminal 2: demo data
npm run seed

# Terminal 2: mobile app. Press "i" for the iOS simulator or "a" for Android.
cd mobile && npx expo start

# Terminal 3 (optional): admin page at http://localhost:5173
npm --prefix admin run dev
```

Demo accounts (password `password123`, emulator only):

| Account | Use |
|---|---|
| alice@demo.dev | Has a long chat already, to show paging |
| bob@demo.dev | Sign in on a second simulator to chat with Alice |
| admin@demo.dev | Admin page |

Every other seeded profile has already liked Alice and Bob, so swiping right on them shows a match right away. On a physical phone, copy `mobile/.env.example` to `mobile/.env` and set `EXPO_PUBLIC_EMULATOR_HOST` to your computer's LAN IP.

## Testing

```bash
npm test          # security rules + Cloud Functions, against the emulators
npm run typecheck # mobile, admin and functions
```

The rules tests cover profile ownership, the minimum age, self-unbanning, admin bans, private swipes, banned users, client-side match creation, message access, spoofed senders, closed chats and the report workflow. The function tests check that a mutual like creates a match, a one-sided like does not, a message updates the chat preview, and a block closes the chat.

## Why I built it this way

- **Matches are created on the server.** If the client created matches, anyone could match with anyone. A Cloud Function checks both likes and uses a transaction, because both swipe triggers can run at the same time.
- **Deterministic match ids (`uidA_uidB`, sorted).** The same pair always gets the same document, which makes "did we match?" a single read and lets the rules allow it without a query.
- **Security rules are tested like code.** Rules are where most Firebase apps leak data, so every important rule has a passing and a failing test.
- **All Firestore access sits in `src/api`.** Screens never build queries, which keeps them small and makes moving to another backend a contained change.
- **Emulator-first.** Anyone can clone and run the whole stack in a few minutes, and CI runs the same tests.
- **Discovery is intentionally simple.** The deck filters on the client, which is fine for a demo. In production I would add geo and age filters with a search index such as Typesense, synced from Firestore by a Cloud Function.
