import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import { ROOT_ADMIN_EMAIL, auth, db, googleProvider } from '../firebase';
import { UserProfile, UserRole } from '../types/inventory';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';

const INTENT_KEY = 'smart_stock_login_intent';

function getStoredIntent(): UserRole | null {
  try {
    const val = window.sessionStorage.getItem(INTENT_KEY);
    return val === 'admin' || val === 'user' ? val : null;
  } catch {
    return null;
  }
}

function setStoredIntent(intent: UserRole | null): void {
  try {
    if (intent) {
      window.sessionStorage.setItem(INTENT_KEY, intent);
    } else {
      window.sessionStorage.removeItem(INTENT_KEY);
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

function timestampToIso(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function useAuthAndRole() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isRealAdmin, setIsRealAdmin] = useState(false);
  const [effectiveRole, setEffectiveRole] = useState<UserRole>('user');
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [accessNotice, setAccessNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setUserProfile(null);
        setIsRealAdmin(false);
        setEffectiveRole('user');
        setAllUsers([]);
        setProfileLoading(false);
        setAuthReady(true);
        return;
      }

      setProfileLoading(true);

      try {
        // Check authoritative admin status
        let adminFlag =
          Boolean(user.emailVerified) && user.email === ROOT_ADMIN_EMAIL;

        if (!adminFlag) {
          const adminPath = `admins/${user.uid}`;
          try {
            const adminSnap = await getDoc(doc(db, 'admins', user.uid));
            adminFlag = adminSnap.exists();
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, adminPath);
          }
        }

        setIsRealAdmin(adminFlag);

        // Ensure user profile & isolated private PII exist
        const userDocRef = doc(db, 'users', user.uid);
        const privateDocRef = doc(db, 'users', user.uid, 'private', 'info');
        let userSnap;
        try {
          userSnap = await getDoc(userDocRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }

        const safeName = (
          user.displayName ||
          user.email?.split('@')[0] ||
          'Shop Member'
        )
          .trim()
          .slice(0, 120);
        const safeEmail = (user.email || 'user@shop.local').trim().slice(0, 254);

        if (!userSnap.exists()) {
          const batch = writeBatch(db);
          batch.set(userDocRef, {
            uid: user.uid,
            displayName: safeName,
            role: adminFlag ? 'admin' : 'user',
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(privateDocRef, {
            email: safeEmail,
            updatedAt: serverTimestamp(),
          });

          try {
            await batch.commit();
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
          }
        } else if (adminFlag && userSnap.data().role !== 'admin') {
          try {
            await updateDoc(userDocRef, {
              role: 'admin',
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
          }
        }

        // Determine effective role based on verified authority and login intent
        const intent = getStoredIntent();
        if (adminFlag) {
          setEffectiveRole(intent === 'user' ? 'user' : 'admin');
          if (intent === 'user') {
            setAccessNotice(
              'Signed in using Staff User preview. You can switch back to Admin view anytime from the sidebar.',
            );
          } else {
            setAccessNotice(null);
          }
        } else {
          setEffectiveRole('user');
          if (intent === 'admin') {
            setAccessNotice(
              `Signed in as Staff User (${safeEmail}). This account does not have Admin privileges yet—ask an Admin to promote it in Staff & Access.`,
            );
          } else {
            setAccessNotice(null);
          }
        }
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Subscribe to current user's profile
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const userPath = `users/${firebaseUser.uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data();
        setUserProfile({
          uid: data.uid,
          displayName: data.displayName,
          email: firebaseUser.email ?? undefined,
          role: data.role as UserRole,
          status: data.status as 'active' | 'disabled',
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userPath);
      },
    );

    return () => unsubscribe();
  }, [authReady, firebaseUser]);

  // Subscribe to all users for Admin management
  useEffect(() => {
    if (!authReady || !firebaseUser || !isRealAdmin) {
      setAllUsers([]);
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      async (snapshot) => {
        const profiles: UserProfile[] = await Promise.all(
          snapshot.docs.map(async (docSnap) => {
            const data = docSnap.data();
            let email: string | undefined;
            try {
              const piiSnap = await getDoc(
                doc(db, 'users', docSnap.id, 'private', 'info'),
              );
              if (piiSnap.exists()) {
                email = piiSnap.data().email as string;
              }
            } catch {
              email = undefined;
            }
            return {
              uid: data.uid,
              displayName: data.displayName,
              email,
              role: data.role as UserRole,
              status: data.status as 'active' | 'disabled',
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          }),
        );
        profiles.sort((a, b) => a.displayName.localeCompare(b.displayName));
        setAllUsers(profiles);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      },
    );

    return () => unsubscribe();
  }, [authReady, firebaseUser, isRealAdmin]);

  const signInWithRole = useCallback(async (intendedRole: UserRole) => {
    setAuthError(null);
    setStoredIntent(intendedRole);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in was cancelled before completion.');
        return;
      }
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google.',
      );
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setStoredIntent(null);
    setAccessNotice(null);
    await signOut(auth);
  }, []);

  const toggleAdminPreviewMode = useCallback(() => {
    if (!isRealAdmin) return;
    setEffectiveRole((prev) => {
      const next: UserRole = prev === 'admin' ? 'user' : 'admin';
      setStoredIntent(next);
      return next;
    });
  }, [isRealAdmin]);

  const grantAdminRole = useCallback(
    async (targetUid: string) => {
      if (!firebaseUser || !isRealAdmin) return;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'admins', targetUid), {
          uid: targetUid,
          grantedBy: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', targetUid), {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `admins/${targetUid}`);
      }
    },
    [firebaseUser, isRealAdmin],
  );

  const revokeAdminRole = useCallback(
    async (targetUid: string) => {
      if (!firebaseUser || !isRealAdmin || targetUid === firebaseUser.uid) return;
      try {
        await deleteDoc(doc(db, 'admins', targetUid));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `admins/${targetUid}`);
      }
      try {
        await updateDoc(doc(db, 'users', targetUid), {
          role: 'user',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
      }
    },
    [firebaseUser, isRealAdmin],
  );

  const toggleUserStatus = useCallback(
    async (targetUid: string, nextStatus: 'active' | 'disabled') => {
      if (!firebaseUser || !isRealAdmin || targetUid === firebaseUser.uid) return;
      try {
        await updateDoc(doc(db, 'users', targetUid), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
      }
    },
    [firebaseUser, isRealAdmin],
  );

  const dismissAccessNotice = useCallback(() => setAccessNotice(null), []);

  return {
    firebaseUser,
    authReady,
    profileLoading,
    userProfile,
    isRealAdmin,
    effectiveRole,
    allUsers,
    authError,
    accessNotice,
    dismissAccessNotice,
    signInWithRole,
    signOutUser,
    toggleAdminPreviewMode,
    grantAdminRole,
    revokeAdminRole,
    toggleUserStatus,
  };
}
