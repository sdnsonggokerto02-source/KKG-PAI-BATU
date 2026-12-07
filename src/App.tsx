/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { PageTab, PortalData } from './types';
import { DEFAULT_PORTAL_DATA } from './data/defaultData';
import { auth, googleProvider, SUPER_ADMIN_EMAIL } from './firebase';
import {
  checkIsAdminInFirestore,
  fetchPortalDataFromFirestore,
  seedDefaultDataToFirestore,
} from './services/firestorePortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { GamesView } from './components/GamesView';
import { MediaView } from './components/MediaView';
import { RppView } from './components/RppView';
import { ArchiveView } from './components/ArchiveView';
import { AgendaView } from './components/AgendaView';
import { AspirationView } from './components/AspirationView';
import { AdminPanel } from './components/AdminPanel';
import { OfflineIndicator } from './components/OfflineIndicator';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export interface AuthErrorInfo {
  code?: string;
  message: string;
}

function formatAuthError(err: unknown): AuthErrorInfo {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      message: `Domain "${host}" belum didaftarkan di Firebase Authentication (Authorized domains), sehingga login Google diblokir. Gunakan login Email & Password di atas atau tambahkan domain ini di Firebase Console.`,
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      code,
      message: 'Browser memblokir jendela popup login Google. Gunakan form Email & Password atau tombol Masuk Mode Redirect.',
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      code,
      message: 'Jendela login Google ditutup sebelum selesai. Silakan coba klik masuk lagi.',
    };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return {
      code,
      message: 'Email atau password admin tidak sesuai. Periksa kembali akun yang Anda buat di Firebase Authentication.',
    };
  }
  if (code === 'auth/invalid-email') {
    return {
      code,
      message: 'Format email admin tidak valid.',
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      message: 'Provider login Email/Password belum diaktifkan di Firebase Console (Authentication -> Sign-in method -> Email/Password -> Enable).',
    };
  }
  if (code === 'auth/too-many-requests') {
    return {
      code,
      message: 'Terlalu banyak percobaan login gagal. Tunggu beberapa saat lalu coba lagi.',
    };
  }
  return {
    code,
    message: err instanceof Error ? err.message : 'Gagal masuk ke akun Admin.',
  };
}

function PortalShell() {
  const [data, setData] = useState<PortalData>(DEFAULT_PORTAL_DATA);
  const [isSeededInCloud, setIsSeededInCloud] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PageTab>('beranda');

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState<AuthErrorInfo | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshPortalData = useCallback(async (forceRefresh = false) => {
    try {
      const res = await fetchPortalDataFromFirestore(forceRefresh);
      setData(res.data);
      setIsSeededInCloud(res.isSeededInCloud);
    } finally {
      setLoading(false);
    }
  }, []);

  // Quota-efficient one-time Firestore fetch (with 90s session cache & localStorage asset cache)
  useEffect(() => {
    refreshPortalData(false).catch(() => setLoading(false));
  }, [refreshPortalData]);

  // Check redirect sign-in result (when popup was blocked and redirect fallback used)
  useEffect(() => {
    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          setAuthError(null);
          notify('Berhasil masuk dengan akun Google.');
        }
      })
      .catch((err) => {
        const formatted = formatAuthError(err);
        setAuthError(formatted);
        notify(formatted.message, 'error');
      });
  }, [notify]);

  // Auth listener for Admin login (Google Super Admin or Email/Password allowlisted Admins)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAdminAuthorized(false);
        setAuthChecking(false);
        return;
      }
      setAuthError(null);
      try {
        if (user.emailVerified && user.email === SUPER_ADMIN_EMAIL) {
          setIsAdminAuthorized(true);
        } else {
          const isMember = await checkIsAdminInFirestore(user.uid);
          setIsAdminAuthorized(isMember);
        }
      } catch {
        setIsAdminAuthorized(false);
      } finally {
        setAuthChecking(false);
      }
    });
    return () => unsub();
  }, []);

  // Auto-seed initial Firestore collections once an authorized admin enters and cloud is empty
  useEffect(() => {
    if (isAdminAuthorized && !loading && !isSeededInCloud) {
      seedDefaultDataToFirestore(false)
        .then((didSeed) => {
          if (didSeed) {
            refreshPortalData(true).catch(() => {});
            notify('Data awal berhasil disinkronkan otomatis ke Firebase Firestore.');
          }
        })
        .catch(() => {});
    }
  }, [isAdminAuthorized, loading, isSeededInCloud, notify, refreshPortalData]);

  const handleSelectTab = (tab: PageTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignInEmailPassword = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      notify('Berhasil masuk dengan akun Admin.');
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted);
      notify(formatted.message, 'error');
    }
  };

  const handleSignInGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Berhasil masuk dengan akun Google.');
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted);
      notify(formatted.message, 'error');
    }
  };

  const handleSignInGoogleRedirect = async () => {
    setAuthError(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted);
      notify(formatted.message, 'error');
    }
  };

  const handleSignOutGoogle = async () => {
    try {
      await signOut(auth);
      setAuthError(null);
      notify('Berhasil keluar dari sesi Admin.');
    } catch {
      notify('Gagal keluar sesi Admin.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] text-slate-800">
      <Navbar
        settings={data.settings}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isAdminAuthed={isAdminAuthorized}
      />

      {toast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-white border-emerald-200 text-slate-900'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-slate-500">
            Menyinkronkan portal KKG PAI Kota Batu dari Firebase...
          </div>
        ) : (
          <>
            {activeTab === 'beranda' && (
              <HomeView data={data} onNavigate={handleSelectTab} />
            )}
            {activeTab === 'game' && <GamesView games={data.games} />}
            {activeTab === 'media' && <MediaView media={data.media} />}
            {activeTab === 'rpp' && <RppView rppList={data.rpp} />}
            {activeTab === 'arsip' && <ArchiveView documents={data.documents} />}
            {activeTab === 'agenda' && <AgendaView agenda={data.agenda} />}
            {activeTab === 'aspirasi' && (
              <AspirationView
                aspirations={data.aspirations}
                onAspirationCreated={(created) =>
                  setData((prev) => ({
                    ...prev,
                    aspirations: [created, ...prev.aspirations],
                  }))
                }
                onNotify={notify}
              />
            )}
            {activeTab === 'admin' && (
              <AdminPanel
                data={data}
                isSeededInCloud={isSeededInCloud}
                currentUser={currentUser}
                isAdminAuthorized={isAdminAuthorized}
                authChecking={authChecking}
                authError={authError}
                onSignInEmailPassword={handleSignInEmailPassword}
                onSignInGoogle={handleSignInGoogle}
                onSignInGoogleRedirect={handleSignInGoogleRedirect}
                onSignOutGoogle={handleSignOutGoogle}
                onDataSynced={() => refreshPortalData(true)}
                onNavigateHome={() => handleSelectTab('beranda')}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalShell />
    </ErrorBoundary>
  );
}
