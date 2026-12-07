/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { PageTab, PortalData } from './types';
import { DEFAULT_PORTAL_DATA } from './data/defaultData';
import { auth, googleProvider, SUPER_ADMIN_EMAIL } from './firebase';
import {
  checkIsAdminInFirestore,
  seedDefaultDataToFirestore,
  subscribePortalData,
} from './services/firestorePortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { GamesView } from './components/GamesView';
import { MediaView } from './components/MediaView';
import { RppView } from './components/RppView';
import { ArchiveView } from './components/ArchiveView';
import { AgendaView } from './components/AgendaView';
import { AdminPanel } from './components/AdminPanel';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

function PortalShell() {
  const [data, setData] = useState<PortalData>(DEFAULT_PORTAL_DATA);
  const [isSeededInCloud, setIsSeededInCloud] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PageTab>('beranda');

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Real-time Firestore subscription for all visitors
  useEffect(() => {
    const unsub = subscribePortalData(
      (nextData, seeded) => {
        setData(nextData);
        setIsSeededInCloud(seeded);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Auth listener for Google Admin login
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAdminAuthorized(false);
        setAuthChecking(false);
        return;
      }
      try {
        if (user.emailVerified && user.email === SUPER_ADMIN_EMAIL) {
          setIsAdminAuthorized(true);
        } else if (user.emailVerified) {
          const isMember = await checkIsAdminInFirestore(user.uid);
          setIsAdminAuthorized(isMember);
        } else {
          setIsAdminAuthorized(false);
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
            notify('Data awal berhasil disinkronkan otomatis ke Firebase Firestore.');
          }
        })
        .catch(() => {});
    }
  }, [isAdminAuthorized, loading, isSeededInCloud, notify]);

  const handleSelectTab = (tab: PageTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignInGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Berhasil masuk dengan akun Google.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login Google dibatalkan.';
      notify(msg, 'error');
    }
  };

  const handleSignOutGoogle = async () => {
    try {
      await signOut(auth);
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
            {activeTab === 'admin' && (
              <AdminPanel
                data={data}
                isSeededInCloud={isSeededInCloud}
                currentUser={currentUser}
                isAdminAuthorized={isAdminAuthorized}
                authChecking={authChecking}
                onSignInGoogle={handleSignInGoogle}
                onSignOutGoogle={handleSignOutGoogle}
                onNavigateHome={() => handleSelectTab('beranda')}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>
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
