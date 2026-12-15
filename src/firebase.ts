import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut,
  type Auth, type User,
} from 'firebase/auth';
import {
  collection, deleteDoc, doc, getDoc, initializeFirestore, onSnapshot, persistentLocalCache,
  persistentMultipleTabManager, setDoc, writeBatch, type Firestore,
} from 'firebase/firestore';
import type { Backend, Listener } from './backend';
import { firebaseConfig } from './firebase-config';
import type { CollectionName, Collections } from './types';

export const firebaseEnabled = firebaseConfig.apiKey.trim() !== '';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function init() {
  if (!firebaseEnabled || app) return;
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Offline cache: changes made without signal are kept and sent when you reconnect.
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
}

export function watchUser(cb: (user: User | null) => void): () => void {
  init();
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle() {
  init();
  if (!auth) return;
  const provider = new GoogleAuthProvider();
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
    } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
      throw err;
    }
  }
}

export async function signOutUser() {
  if (auth) await signOut(auth);
}

/** Stores each collection under users/{uid}/{collection}/{id} in Firestore. */
export class CloudBackend implements Backend {
  readonly kind = 'cloud' as const;
  private db: Firestore;

  constructor(private uid: string) {
    init();
    if (!db) throw new Error('Firebase is not set up');
    this.db = db;
  }

  private col(name: CollectionName) {
    return collection(this.db, 'users', this.uid, name);
  }

  subscribe<K extends CollectionName>(name: K, listener: Listener<Collections[K]>) {
    return onSnapshot(this.col(name), (snap) => {
      listener(snap.docs.map((d) => d.data() as Collections[K]));
    });
  }

  async put<K extends CollectionName>(name: K, item: Collections[K]) {
    await setDoc(doc(this.col(name), item.id), item);
  }

  async putMany<K extends CollectionName>(name: K, items: Collections[K][]) {
    // Firestore batches hold up to 500 writes.
    for (let i = 0; i < items.length; i += 400) {
      const batch = writeBatch(this.db);
      for (const item of items.slice(i, i + 400)) batch.set(doc(this.col(name), item.id), item);
      await batch.commit();
    }
  }

  async remove(name: CollectionName, id: string) {
    await deleteDoc(doc(this.col(name), id));
  }

  async isSeeded() {
    const snap = await getDoc(doc(this.db, 'users', this.uid));
    return snap.exists() && snap.data().seeded === true;
  }

  async markSeeded() {
    await setDoc(doc(this.db, 'users', this.uid), { seeded: true }, { merge: true });
  }
}
