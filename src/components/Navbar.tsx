import React from 'react';
import {
  Home,
  Gamepad2,
  PlaySquare,
  FileText,
  FolderArchive,
  CalendarDays,
  MessageSquarePlus,
  SlidersHorizontal,
} from 'lucide-react';
import type { HomeSettings, PageTab } from '../types';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  settings: HomeSettings;
  activeTab: PageTab;
  onSelectTab: (tab: PageTab) => void;
  isAdminAuthed: boolean;
}

const NAV_ITEMS: { id: PageTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'beranda', label: 'Beranda', shortLabel: 'Beranda', icon: Home },
  { id: 'game', label: 'Game', shortLabel: 'Game', icon: Gamepad2 },
  { id: 'media', label: 'Media', shortLabel: 'Media', icon: PlaySquare },
  { id: 'rpp', label: 'RPP', shortLabel: 'RPP', icon: FileText },
  { id: 'arsip', label: 'Arsip', shortLabel: 'Arsip', icon: FolderArchive },
  { id: 'agenda', label: 'Agenda', shortLabel: 'Agenda', icon: CalendarDays },
  { id: 'aspirasi', label: 'Aspirasi', shortLabel: 'Aspirasi', icon: MessageSquarePlus },
];

export const Navbar: React.FC<NavbarProps> = ({
  settings,
  activeTab,
  onSelectTab,
  isAdminAuthed,
}) => {
  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand mark + editable logo */}
          <button
            type="button"
            onClick={() => onSelectTab('beranda')}
            className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#004b8e] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
              <SafeImage
                src={settings.logoUrl}
                alt={settings.siteName}
                className="w-full h-full object-contain p-0.5"
                fallbackLabel="KKG"
              />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#004b8e] whitespace-nowrap shrink-0">
              {settings.siteName}
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#004b8e] rounded-xs ${
                    active
                      ? 'text-[#f2552c]'
                      : 'text-slate-700 hover:text-[#004b8e]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#f2552c] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: In-app Install & Primary Admin Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#004b8e] ${
                activeTab === 'admin'
                  ? 'bg-[#f2552c] text-white hover:bg-[#d9431d]'
                  : 'bg-[#004b8e] text-white hover:bg-[#003566]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>{isAdminAuthed ? 'Admin Aktif' : 'Panel Admin'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Glide-style Bottom Tab Bar (under 15% mobile viewport height) */}
      <nav
        aria-label="Navigasi Seluler"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-0.5 py-1.5 grid grid-cols-7 gap-0.5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-md text-[11px] font-medium transition-colors min-h-[44px] cursor-pointer ${
                active
                  ? 'text-[#f2552c] bg-orange-50/70 font-semibold'
                  : 'text-slate-600 hover:text-[#004b8e]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5 shrink-0" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
