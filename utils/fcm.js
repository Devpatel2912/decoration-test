import { initializeApp, getApps, cert, applicationDefault } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { readFileSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Initialize Firebase Admin once ────────────────────────────────────────────

let _initialized = false;

export function initFirebaseAdmin() {
  if (_initialized || getApps().length > 0) {
    _initialized = true;
    return;
  }

  try {
    // 1. Check if raw JSON string is passed via env
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      initializeApp({
        credential: cert(serviceAccount),
      });
      _initialized = true;
      console.log('✅ Firebase Admin initialized from FIREBASE_SERVICE_ACCOUNT env');
      return;
    }

    // 2. Check path from env or default config/firebase-service-account.json
    const customPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    const defaultPath = path.join(__dirname, '../config/firebase-service-account.json');
    const serviceAccountPath = customPath ? path.resolve(customPath) : defaultPath;

    if (existsSync(serviceAccountPath)) {
      const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
      initializeApp({
        credential: cert(serviceAccount),
      });
      _initialized = true;
      console.log('✅ Firebase Admin initialized with service account from:', serviceAccountPath);
      return;
    }

    // 3. Fallback: Google Application Default Credentials
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      initializeApp({
        credential: applicationDefault(),
      });
      _initialized = true;
      console.log('✅ Firebase Admin initialized with applicationDefault credentials');
      return;
    }

    console.warn(
      '⚠️  Firebase service account key not found.\n' +
      '   Place your key at decoration_backend/config/firebase-service-account.json\n' +
      '   or set FIREBASE_SERVICE_ACCOUNT / FIREBASE_SERVICE_ACCOUNT_PATH in .env to enable background push.'
    );
  } catch (err) {
    console.error('❌ Failed to initialize Firebase Admin:', err.message);
  }
}

// ── Send FCM push notification to a device token ─────────────────────────────

/**
 * Sends a Firebase Cloud Messaging push notification to a single device.
 *
 * @param {string} fcmToken  - The recipient device's FCM token
 * @param {string} title     - Notification title
 * @param {string} body      - Notification body
 * @param {Object} data      - Optional key-value data payload (all values must be strings)
 * @returns {Promise<boolean>} true on success, false on failure
 */
export async function sendFcmPush(fcmToken, title, body, data = {}) {
  if (!fcmToken) return false;

  try {
    initFirebaseAdmin();

    if (!_initialized && getApps().length === 0) {
      console.warn('⚠️  Firebase Admin not initialized – skipping push');
      return false;
    }

    // Convert all data values to strings (FCM requirement)
    const stringData = {};
    for (const [k, v] of Object.entries(data)) {
      stringData[k] = String(v ?? '');
    }

    const message = {
      token: fcmToken,
      notification: {
        title,
        body,
      },
      data: stringData,
      android: {
        priority: 'high',
        notification: {
          channelId: 'high_importance_channel',
          priority: 'high',
          defaultSound: true,
          defaultVibrateTimings: true,
        },
      },
      apns: {
        payload: {
          aps: {
            alert: { title, body },
            sound: 'default',
            badge: 1,
          },
        },
      },
    };

    const response = await getMessaging().send(message);
    console.log('✅ FCM push sent:', response);
    return true;
  } catch (err) {
    // If the token is stale/invalid, log and swallow – don't break the API response
    console.error('❌ FCM push failed:', err.code || err.message);
    return false;
  }
}
