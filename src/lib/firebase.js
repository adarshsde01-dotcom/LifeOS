import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  updatePassword,
  signOut,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const OperationType = /** @type {const} */ ({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

/**
 * @param {unknown} error
 * @param {string} operationType
 * @param {string | null} path
 * @returns {never}
 */
export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase connection offline. Check firebase-applet-config.json.');
      return false;
    }
    return true;
  }
}

export function isUserVerified(user) {
  if (!user) return false;
  return Boolean(user.emailVerified);
}

export async function reloadCurrentUser() {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  if (auth.currentUser.emailVerified) {
    await auth.currentUser.getIdToken(true);
  }
  return auth.currentUser;
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) {
    throw new Error('No active user session. Please log in again.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function signInWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred;
}

export async function signUpWithEmail(name, email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim().slice(0, 100) });
  }
  let verificationSent = false;
  let verificationError = null;
  try {
    await sendEmailVerification(cred.user);
    verificationSent = true;
  } catch (err) {
    verificationError = err instanceof Error ? err.message : 'Unable to send verification email right now.';
  }
  return { credential: cred, verificationSent, verificationError };
}

export async function signInWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await cred.user.reload();
  if (cred.user.emailVerified) {
    await cred.user.getIdToken(true);
  }
  return cred;
}

export async function resetUserPassword(email) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function changeUserPassword(newPassword) {
  if (!auth.currentUser) throw new Error('Not signed in.');
  return updatePassword(auth.currentUser, newPassword);
}

export async function logOutUser() {
  return signOut(auth);
}
