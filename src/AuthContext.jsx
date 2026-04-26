import { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, googleProvider, isConfigured } from "./firebase";

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null); // Firestore doc: { streak, isPremium, lastReadDate }
  const [loading, setLoading] = useState(true);

  const loadUserData = useCallback(async (uid) => {
    if (!db) return;
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      setUserData(snap.data());
    } else {
      const initial = { streak: 0, isPremium: false, lastReadDate: null };
      await setDoc(ref, initial);
      setUserData(initial);
    }
  }, []);

  // Handle ?sub=success redirect from Stripe
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("sub") === "success") {
      window.history.replaceState({}, "", window.location.pathname);
      // Mark premium after auth loads (handled in onAuthStateChanged)
      sessionStorage.setItem("pendingPremium", "1");
    }
  }, []);

  useEffect(() => {
    if (!isConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadUserData(firebaseUser.uid);
        // Activate pending premium from Stripe redirect
        if (sessionStorage.getItem("pendingPremium") === "1") {
          sessionStorage.removeItem("pendingPremium");
          await updateDoc(doc(db, "users", firebaseUser.uid), { isPremium: true });
          setUserData((d) => ({ ...d, isPremium: true }));
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return unsub;
  }, [loadUserData]);

  async function signInWithGoogle() {
    if (!isConfigured) return;
    await signInWithPopup(auth, googleProvider);
  }

  async function signInWithEmail(email, password) {
    if (!isConfigured) return;
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function signUpWithEmail(email, password, name) {
    if (!isConfigured) return;
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) await updateProfile(cred.user, { displayName: name });
  }

  async function logout() {
    if (!isConfigured) return;
    await signOut(auth);
    setUserData(null);
  }

  // Called when today's story is completed
  async function recordRead() {
    if (!user || !db) return;
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    const prev = userData?.lastReadDate;

    let newStreak = 1;
    if (prev === yesterday) newStreak = (userData?.streak || 0) + 1;
    else if (prev === today) return; // already recorded today

    const update = { lastReadDate: today, streak: newStreak };
    await updateDoc(doc(db, "users", user.uid), update);
    setUserData((d) => ({ ...d, ...update }));
  }

  const isPremium = userData?.isPremium || false;
  const streak = userData?.streak || 0;

  return (
    <AuthContext.Provider
      value={{ user, userData, isPremium, streak, loading, isConfigured, signInWithGoogle, signInWithEmail, signUpWithEmail, logout, recordRead }}
    >
      {children}
    </AuthContext.Provider>
  );
}
