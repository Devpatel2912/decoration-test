# 🔔 Background Push Notifications Setup Guide

This guide explains how push notifications work when the viewer app is **closed / terminated**, and how to configure the backend to send them via Firebase Cloud Messaging (FCM).

---

## 📌 Why Notifications Didn't Appear When App Was Closed

Previously:
1. When an admin assigned a seva, the backend created a row in the PostgreSQL database.
2. The Flutter app was checking for notifications via **polling every 8 seconds** (`NotificationController`).
3. When the app was closed or killed, Dart timers and polling completely stop, so no notifications could be received.

**Fix implemented:**
- We added `fcm_token` column to the `users` table.
- When a user logs in (or opens the app with an existing session), their device FCM token is automatically registered with the backend via `POST /api/users/saveFcmToken`.
- When an admin assigns a seva (or seva status is updated), the backend immediately triggers an **FCM Push Notification** directly to the assigned user's device.
- FCM push notifications are delivered by the Android / iOS system tray **even when the app is completely closed / killed**.

---

## 🚀 Setup Firebase Admin Key (One-time Setup)

To allow the Node.js backend to send FCM messages to Firebase, follow these simple steps:

### Step 1: Download Service Account Key from Firebase Console
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project: **`decoration-dd702`**.
3. Click the ⚙️ **Settings icon** (top left next to Project Overview) → **Project settings**.
4. Go to the **Service accounts** tab.
5. Under **Firebase Admin SDK**, select **Node.js**.
6. Click the button: **Generate new private key** → Click **Generate key** to download the JSON file.

---

### Step 2: Add Key to Backend

You have two options:

#### Option A: Save File (Recommended)
Rename the downloaded JSON file to:
```
firebase-service-account.json
```
and place it in the backend config folder:
```
decoration_backend/config/firebase-service-account.json
```

*(Note: `firebase-service-account.json` is already ignored in git to keep your credentials safe).*

#### Option B: Set Environment Variable
Alternatively, set the path or contents in `decoration_backend/.env`:
```env
FIREBASE_SERVICE_ACCOUNT_PATH=./config/firebase-service-account.json
```
or paste the full JSON string:
```env
FIREBASE_SERVICE_ACCOUNT='{"type":"service_account","project_id":"decoration-dd702",...}'
```

---

## 🧪 Testing the Notifications

1. **Start the backend:**
   ```bash
   cd decoration_backend
   npm run dev
   ```
   You should see in the console:
   ```
   ✅ Firebase Admin initialized with service account from: .../config/firebase-service-account.json
   ```

2. **Log into the app as a Viewer:**
   - Open the app and log in as a viewer.
   - The app will automatically request notification permission and upload its FCM token to the backend.

3. **Close / Kill the Viewer App:**
   - Swipe away the viewer app from recent apps so it is completely closed.

4. **Assign a Seva from Admin side:**
   - Log into the Admin account (web or second device).
   - Assign a seva to that viewer.
   - The backend dispatches the FCM push.
   - **Result:** The viewer's phone receives a system tray notification with sound and vibration even though the app is closed!
   - Tapping the notification opens the app and navigates directly to the event details.
