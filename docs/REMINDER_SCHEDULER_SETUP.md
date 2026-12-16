# LIFEOS Firebase & Background Reminder Scheduler Setup

## 1. Environment Configuration
LIFEOS uses `firebase-applet-config.json` (provisioned automatically in AI Studio) for client SDK initialization (`db` with explicit `firestoreDatabaseId`, and `auth`). No secret keys are stored in frontend source code.

## 2. Enabling Email/Password Authentication
Google Sign-In is enabled immediately out of the box. To also allow Email/Password Sign-Up, Log-In, and Password Reset:
1. Open the [Firebase Console](https://console.firebase.google.com/) for your project.
2. Navigate to **Authentication → Sign-in method**.
3. Click **Add new provider** and enable **Email/Password**.

## 3. Firestore Collections & Security Rules
All user records live strictly isolated under `/users/{userId}` and subcollections (`habits`, `habitLogs`, `sleepLogs`, `activityLogs`, `subjects`, `studySessions`, `transactions`, `reminders`, `preferences`), enforced by `firestore.rules` (owner-only read/write, schema validation, field allowlists, and server timestamps).

## 4. Background Push Scheduling (When All Browser Tabs Are Closed)
LIFEOS currently schedules and delivers:
- Live **In-App Notifications** inside the header Inbox and toast banners.
- **Browser Notifications** via the Notifications API and `public/sw.js` Service Worker while the app or Service Worker is active.

To deliver Web Push notifications even when every browser window is closed:
1. Upgrade the Firebase project to Blaze (Cloud Functions + Cloud Scheduler).
2. Store each user's FCM device token under `/users/{userId}/fcmTokens/{tokenId}`.
3. Deploy a scheduled Firebase Cloud Function (`onSchedule("every 5 minutes")`) that queries due `reminders` (`completed == false` and `dueDate/dueTime <= now`) and dispatches messages via `admin.messaging().send(...)`.
