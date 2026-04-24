import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, signInAnonymously } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface UserData {
  name: string;
  email: string;
  uid: string;
  role: 'member' | 'leader' | 'admin';
}

interface AuthContextType {
  user: UserData | null;
  login: () => Promise<void>;
  loginAdmin: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          if (firebaseUser.isAnonymous) {
            setUser({
              name: 'SYSTEM ADMIN',
              email: 'admin@crewos.local',
              uid: firebaseUser.uid,
              role: 'admin'
            });
            setLoading(false);
            return;
          }

          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userDocRef);
          let role: 'member' | 'leader' = 'member';
          
          if (userSnap.exists()) {
             const data = userSnap.data();
             if (data.role === 'leader') role = 'leader';
          }
          
          const userData: UserData = {
            name: firebaseUser.displayName || 'Unknown Crew',
            email: firebaseUser.email || '',
            uid: firebaseUser.uid,
            role
          };
          
          setUser(userData);
          
          // Save user to firestore for searchability
          await setDoc(userDocRef, {
             name: userData.name,
             email: userData.email,
             uid: userData.uid,
             role: userData.role
          }, { merge: true });
        } catch (e) {
          console.error("Failed to load/save user profile", e);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    
    return unsubscribe;
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error('Login failed', err);
    }
  };

  const loginAdmin = async () => {
    try {
      await signInAnonymously(auth);
      return true;
    } catch (err: any) {
      console.error('Admin Login failed', err);
      if (err.code === 'auth/operation-not-allowed') {
        alert("Please enable Anonymous Authentication in the Firebase Console: Authentication > Sign-in method > Anonymous.");
      }
      return false;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  if (loading) return (
     <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-500 font-bold tracking-widest">
        INITIALIZING CREW_OS...
     </div>
  );

  return (
    <AuthContext.Provider value={{ user, login, loginAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
