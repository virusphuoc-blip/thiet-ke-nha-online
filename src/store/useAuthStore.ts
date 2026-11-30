import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { create } from 'zustand';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  configured: boolean;
  initAuth: () => () => void;
  loginWithGoogle: () => Promise<boolean>;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

function mapFirebaseError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản.';
    case 'auth/weak-password':
      return 'Mật khẩu cần tối thiểu 6 ký tự.';
    case 'auth/popup-closed-by-user':
      return 'Bạn đã đóng cửa sổ đăng nhập Google.';
    default:
      return 'Không thể đăng nhập lúc này. Vui lòng thử lại.';
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: isFirebaseConfigured,
  error: null,
  configured: isFirebaseConfigured,

  initAuth: () => {
    if (!auth) {
      set({ loading: false, user: null });
      return () => {};
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      set({ user, loading: false });
    });
    return unsub;
  },

  loginWithGoogle: async () => {
    if (!auth || !googleProvider) {
      set({ error: 'Chưa cấu hình biến môi trường Firebase (VITE_FIREBASE_*).' });
      return false;
    }
    set({ error: null });
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      set({ error: mapFirebaseError(err) });
      return false;
    }
  },

  loginWithEmail: async (email, password) => {
    if (!auth) {
      set({ error: 'Chưa cấu hình biến môi trường Firebase (VITE_FIREBASE_*).' });
      return false;
    }
    set({ error: null });
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      set({ error: mapFirebaseError(err) });
      return false;
    }
  },

  registerWithEmail: async (name, email, password) => {
    if (!auth) {
      set({ error: 'Chưa cấu hình biến môi trường Firebase (VITE_FIREBASE_*).' });
      return false;
    }
    set({ error: null });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      return true;
    } catch (err) {
      set({ error: mapFirebaseError(err) });
      return false;
    }
  },

  logout: async () => {
    if (!auth) return;
    await signOut(auth);
  },

  clearError: () => set({ error: null }),
}));
