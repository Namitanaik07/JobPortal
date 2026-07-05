import React, {
  createContext,
  useState,
  useEffect,
  useContext,
} from "react";

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";

import app from "../firebase/firebase.config";
import { getApiUrl } from "../utils/api";

export const AuthContext = createContext(null);

// ✅ Custom hook to use auth easily
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const createUser = (email, password) => {
    setLoading(true);
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const signUpWithGmail = () => {
    setLoading(true);
    return signInWithPopup(auth, googleProvider);
  };

  const login = (email, password) => {
    setLoading(true);
    return signInWithEmailAndPassword(auth, email, password);
  };

  const logOut = () => {
    localStorage.removeItem("genius-token");
    return signOut(auth);
  };

  const refreshUserRole = async (email) => {
    try {
      const res = await fetch(getApiUrl(`/user-profile/${email}`));
      const profile = await res.json();
      if (profile && profile.role) {
        setUserRole(profile.role);
        return profile.role;
      }
    } catch (err) {
      console.error("Error refreshing role:", err);
    }
    return null;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser?.email) {
        try {
          const res = await fetch(getApiUrl(`/user-profile/${currentUser.email}`));
          const profile = await res.json();
          setUserRole(profile?.role || "Job Seeker");
        } catch (err) {
          console.error("Failed to fetch user role on mount:", err);
          setUserRole("Job Seeker");
        }
      } else {
        setUserRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const authInfo = {
    user,
    userRole,
    loading,
    createUser,
    login,
    logOut,
    signUpWithGmail,
    refreshUserRole,
  };

  return (
    <AuthContext.Provider value={authInfo}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
