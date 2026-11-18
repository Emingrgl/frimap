import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { Unsubscribe } from 'firebase/firestore';
import { isFirebaseConfigured } from '../config/env';
import { getAuthInstance } from '../config/firebase';
import { profileFromAuthUser, subscribeToUserProfile } from '../services/userService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  // Firebase yapılandırılmamışsa beklenecek bir oturum yoktur.
  const [isLoading, setIsLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let unsubscribeProfile: Unsubscribe | null = null;

    const unsubscribeAuth = onAuthStateChanged(getAuthInstance(), (firebaseUser) => {
      unsubscribeProfile?.();
      unsubscribeProfile = null;

      if (!firebaseUser) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      // Firestore belgesi gelene kadar auth bilgisinden geçici profil kullan.
      setUser(profileFromAuthUser(firebaseUser));
      setIsLoading(false);

      unsubscribeProfile = subscribeToUserProfile(firebaseUser.uid, (profile) => {
        if (profile) setUser(profile);
      });
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile?.();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({ user, isLoading }), [user, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır.');
  return ctx;
}
