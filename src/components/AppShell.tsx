import { type ReactNode, useState, useEffect } from 'react';
import { LogOut, Bell, BookOpen, BookMarked, BrainCircuit, BarChart3, ScanText, Calculator, Flame, Sparkles } from 'lucide-react';
import { useApp } from '@/context/useApp';
import { LanguageSelect } from '@/components/LanguageSelect';
import { APP_NAME } from '@/config/appConfig';
import type { Route } from '@/lib/router';

interface AppShellProps {
  children: ReactNode;
  route: Route;
}

export function AppShell({ children, route }: AppShellProps) {
  const { language } = useApp();
  const [userName, setUserName] = useState<string>('');

  useEffect(() => {
    // Read user name from localStorage
    const localUser = localStorage.getItem('edumind_custom_user');
    if (localUser) {
      try {
        const parsed = JSON.parse(localUser);
        if (parsed && parsed.name) {
          setUserName(parsed.name);
        }
      } catch {
        // Fallback
      }
    }
  }, []);

  const handleCustomLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = '#/';
    window.location.reload();
  };

  // Per-page rainbow accent mix:
  // Scanner: teal (#20C9A6) + sky (#38B6FF)
  // My Study: violet (#7C5CFF) + pink (#FF5DA2)
  // Theory Audio: orange (#FF9F43) + pink (#FF5DA2)
  // Mathematical Study: chalkboard green (#065f46) + yellow (#FFD93D)
  // Progress: yellow (#FFD93D) + orange (#FF9F43) + teal (#20C9A6)
  const getPageMood = () => {
    switch (route.name) {
      case 'scan':
        return {
          glow1: 'rgba(32, 201, 166, 0.12)',
          glow2: 'rgba(56, 182, 255, 0.12)',
          activeTab: 'bg-gradient-to-r from-[#20C9A6] to-[#38B6FF] text-white shadow-md shadow-teal-500/20',
        };
      case 'study':
        return {
          glow1: 'rgba(124, 92, 255, 0.12)',
          glow2: 'rgba(255, 93, 162, 0.12)',
          activeTab: 'bg-gradient-to-r from-[#7C5CFF] to-[#FF5DA2] text-white shadow-md shadow-purple-500/20',
        };
      case 'theory':
        return {
          glow1: 'rgba(255, 159, 67, 0.12)',
          glow2: 'rgba(255, 93, 162, 0.12)',
          activeTab: 'bg-gradient-to-r from-[#FF9F43] to-[#FF5DA2] text-white shadow-md shadow-orange-500/20',
        };
      case 'math':
        return {
          glow1: 'rgba(6, 95, 70, 0.10)',
          glow2: 'rgba(255, 217, 61, 0.12)',
          activeTab: 'bg-gradient-to-r from-[#065f46] to-[#047857] text-white shadow-md shadow-emerald-700/25',
        };
      case 'progress':
        return {
          glow1: 'rgba(255, 217, 61, 0.14)',
          glow2: 'rgba(255, 159, 67, 0.12)',
          activeTab: 'bg-gradient-to-r from-[#FFD93D] via-[#FF9F43] to-[#20C9A6] text-[#1F2347] font-extrabold shadow-md shadow-orange-500/20',
        };
      default:
        return {
          glow1: 'rgba(124, 92, 255, 0.10)',
          glow2: 'rgba(56, 182, 255, 0.10)',
          activeTab: 'bg-gradient-to-r from-[#7C5CFF] to-[#38B6FF] text-white shadow-md shadow-indigo-500/20',
        };
    }
  };

  const mood = getPageMood();

  return (
    <div className="relative min-h-screen bg-[#f8faff] text-[#1F2347] overflow-x-hidden transition-colors duration-500">
      {/* Subtle Space Adventure Background Accents (Stars, Planet, Rocket) */}
      <div className="fixed top-12 left-6 pointer-events-none opacity-20 -z-10" aria-hidden>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#7C5CFF" strokeWidth="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      </div>
      <div className="fixed top-24 right-8 pointer-events-none opacity-25 -z-10" aria-hidden>
        <svg width="50" height="50" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="8" fill="#38B6FF" fillOpacity="0.25" stroke="#38B6FF" strokeWidth="1.5" />
          <ellipse cx="16" cy="16" rx="14" ry="4" stroke="#FF5DA2" strokeWidth="1.5" transform="rotate(-25 16 16)" />
        </svg>
      </div>
      <div className="fixed bottom-20 left-8 pointer-events-none opacity-25 -z-10" aria-hidden>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#FF9F43" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>
          <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>
          <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/>
          <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>
        </svg>
      </div>
      <div className="fixed bottom-28 right-10 pointer-events-none opacity-20 -z-10" aria-hidden>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#20C9A6" strokeWidth="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      </div>

      {/* Dynamic Ambient Background Glow Mood Orbs */}
      <div
        className="fixed top-0 left-0 w-[450px] h-[450px] rounded-full pointer-events-none blur-[120px] -z-10 transition-all duration-700 opacity-60"
        style={{ background: mood.glow1 }}
        aria-hidden
      />
      <div
        className="fixed bottom-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none blur-[130px] -z-10 transition-all duration-700 opacity-55"
        style={{ background: mood.glow2 }}
        aria-hidden
      />

      {/* Main App Header with Rainbow Strip */}
      <header className="sticky top-0 z-30 border-b border-indigo-100 bg-white/95 backdrop-blur-md shadow-[0_2px_15px_-3px_rgba(31,35,71,0.05)] transition-colors">
        {/* Top 2px Rainbow Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-[#7C5CFF] via-[#FF5DA2] via-[#FF9F43] via-[#FFD93D] via-[#20C9A6] to-[#38B6FF]" />

        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          {/* Logo & Brand Title */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Small Rocket with Curved Star Trail SVG Logo */}
            <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C5CFF] via-[#FF5DA2] to-[#FF9F43] text-white shadow-md shadow-pink-500/25 ring-2 ring-white">
              <svg viewBox="0 0 32 32" fill="none" className="h-5 w-5 sm:h-6 sm:w-6" xmlns="http://www.w3.org/2000/svg">
                {/* Curved Star Trail */}
                <path d="M4 28C8 26 12 21 15 15" stroke="#FFD93D" strokeWidth="2" strokeLinecap="round" strokeDasharray="1.5 2.5" />
                <path d="M3 24C6 22 9 19 12 14" stroke="#FFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
                {/* Star particles along trail */}
                <circle cx="5" cy="27" r="1" fill="#FFD93D" />
                <circle cx="8" cy="23" r="1.2" fill="#FFF" />
                <circle cx="12" cy="18" r="1.4" fill="#FFD93D" />
                {/* Rocket Body */}
                <path d="M21 4C17 6 13 10 12 15L17 20C22 19 26 15 28 11C28 7 25 4 21 4Z" fill="white" />
                {/* Rocket Porthole Window */}
                <circle cx="21" cy="11" r="2.2" fill="#7C5CFF" />
                {/* Rocket Fins */}
                <path d="M13 16L9 18L11 21L14 19" fill="#FFD93D" />
                <path d="M16 19L18 23L21 21L19 18" fill="#FFD93D" />
                {/* Rocket Flame / Booster */}
                <path d="M13.5 18.5L11 23L15.5 20.5" fill="#FF5DA2" />
              </svg>
            </div>

            <div className="shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-display font-black leading-none text-[#2A164D] text-base sm:text-xl tracking-tight whitespace-nowrap">
                  {APP_NAME}
                </span>
                {userName && (
                  <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200/80 px-2.5 py-0.5 text-[11px] font-bold text-[#7C5CFF] truncate max-w-[130px] shadow-2xs">
                    <Sparkles className="h-3 w-3 text-[#FF5DA2]" /> {userName}
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-[11px] font-semibold text-[#555C82] truncate mt-0.5">
                {language === 'ta' ? 'அறிவார்ந்த படிப்பு • சிறந்த கற்றல்' : 'Study Smart • Learn Better'}
              </p>
            </div>
          </div>

          {/* Right Header Controls: Streak, Language, Bell, Logout */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Friendly Mascot Indicator (desktop only) */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-[#2A164D] text-xs font-bold shadow-2xs">
              <span className="text-base animate-bounce">🦉</span>
              <span>{language === 'ta' ? 'அறிவு தோழன்' : 'Arivu Buddy'}</span>
            </div>

            {/* Streak Counter - Compact flame badge */}
            <div className="flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold shadow-2xs shrink-0" title={language === 'ta' ? '3 நாள் தொடர்' : '3-Day Streak'}>
              <Flame className="h-3.5 w-3.5 text-[#FF9F43] fill-[#FF9F43] shrink-0" />
              <span className="hidden sm:inline">{language === 'ta' ? '3 நாள்' : '3-Day'}</span>
              <span className="sm:hidden font-mono font-bold text-xs">3</span>
            </div>

            {/* Language Selector */}
            <LanguageSelect />

            {/* Notifications Bell */}
            <button
              type="button"
              className="rounded-xl p-1 sm:p-1.5 text-[#555C82] hover:text-[#1F2347] hover:bg-indigo-50/70 transition-colors shrink-0 cursor-pointer"
              title="Notifications"
            >
              <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {/* Logout Button */}
            <button
              onClick={handleCustomLogout}
              className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 p-1.5 sm:px-3 sm:py-1.5 text-xs font-bold text-white shadow-sm hover:from-rose-600 hover:to-pink-600 transition-all cursor-pointer shrink-0"
              title={language === 'ta' ? 'வெளியேறு' : 'Logout'}
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">{language === 'ta' ? 'வெளியேறு' : 'Logout'}</span>
            </button>
          </div>
        </div>

        {/* Desktop & Tablet Navigation Bar - Scrollable so tabs are NEVER cut off */}
        <div className="hidden sm:block border-t border-indigo-50 bg-white/80 px-3 py-2 sm:px-6 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto whitespace-nowrap pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden" style={{ WebkitOverflowScrolling: 'touch' }}>
            <a
              href="#/"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'home'
                  ? 'bg-gradient-to-r from-[#7C5CFF] to-[#38B6FF] text-white shadow-md shadow-indigo-500/20 scale-102 ring-1 ring-indigo-200'
                  : 'bg-white text-[#1F2347] border border-indigo-100 hover:border-purple-300 hover:bg-indigo-50/50 shadow-xs'
              }`}
            >
              <BookOpen className="h-4 w-4 text-[#7C5CFF]" /> {language === 'ta' ? 'பாடங்கள்' : 'Courses'}
            </a>
            <a
              href="#/scan"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'scan'
                  ? 'bg-gradient-to-r from-[#20C9A6] to-[#38B6FF] text-white shadow-md shadow-teal-500/20 scale-102 ring-1 ring-teal-200'
                  : 'bg-white text-[#1F2347] border border-indigo-100 hover:border-teal-300 hover:bg-teal-50/40 shadow-xs'
              }`}
            >
              <ScanText className="h-4 w-4 text-[#20C9A6]" /> {language === 'ta' ? 'பாடத்திட்ட ஸ்கேனர்' : 'Scanner'}
            </a>
            <a
              href="#/study"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'study'
                  ? 'bg-gradient-to-r from-[#7C5CFF] to-[#FF5DA2] text-white shadow-md shadow-purple-500/20 scale-102 ring-1 ring-pink-200'
                  : 'bg-white text-[#1F2347] border border-indigo-100 hover:border-pink-300 hover:bg-pink-50/40 shadow-xs'
              }`}
            >
              <BookMarked className="h-4 w-4 text-[#FF5DA2]" /> {language === 'ta' ? 'தேர்வு குறிப்புகள்' : 'My Study'}
            </a>
            <a
              href="#/theory"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'theory'
                  ? 'bg-gradient-to-r from-[#FF9F43] to-[#FF5DA2] text-white shadow-md shadow-orange-500/20 scale-102 ring-1 ring-orange-200'
                  : 'bg-white text-[#1F2347] border border-indigo-100 hover:border-orange-300 hover:bg-orange-50/40 shadow-xs'
              }`}
            >
              <BrainCircuit className="h-4 w-4 text-[#FF9F43]" /> {language === 'ta' ? 'ஆடியோ கதைகள்' : 'Theory Audio'}
            </a>
            <a
              href="#/mathematical-study"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'math'
                  ? 'bg-gradient-to-r from-[#065f46] to-[#047857] text-white shadow-md shadow-emerald-700/25 scale-102 ring-1 ring-emerald-300'
                  : 'bg-white text-[#1F2347] border border-indigo-100 hover:border-emerald-300 hover:bg-emerald-50/40 shadow-xs'
              }`}
            >
              <Calculator className="h-4 w-4 text-emerald-600" /> {language === 'ta' ? 'கணித தீர்வு பலகை' : 'Mathematical Study'}
            </a>
            <a
              href="#/progress"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'progress'
                  ? 'bg-gradient-to-r from-[#FFD93D] via-[#FF9F43] to-[#20C9A6] text-[#1F2347] font-extrabold shadow-md shadow-orange-500/20 scale-102 ring-1 ring-amber-300'
                  : 'bg-white text-[#1F2347] border border-indigo-100 hover:border-amber-300 hover:bg-amber-50/40 shadow-xs'
              }`}
            >
              <BarChart3 className="h-4 w-4 text-[#FF9F43]" /> {language === 'ta' ? 'என் முன்னேற்றம்' : 'My Progress'}
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Container with bottom padding for mobile navigation */}
      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6 pb-28 sm:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar with Large Touch Targets (Min 48px) */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-2xl border-t border-indigo-100 shadow-[0_-4px_25px_rgba(31,35,71,0.08)] px-1 py-1.5 flex items-center justify-around safe-area-bottom">
        <a
          href="#/"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'home'
              ? 'bg-gradient-to-r from-[#7C5CFF] to-[#38B6FF] text-white shadow-md shadow-indigo-500/20'
              : 'text-[#555C82] hover:text-[#1F2347]'
          }`}
        >
          <BookOpen className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'பாடங்கள்' : 'Courses'}</span>
        </a>

        <a
          href="#/scan"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'scan'
              ? 'bg-gradient-to-r from-[#20C9A6] to-[#38B6FF] text-white shadow-md shadow-teal-500/20'
              : 'text-[#555C82] hover:text-[#1F2347]'
          }`}
        >
          <ScanText className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'ஸ்கேனர்' : 'Scanner'}</span>
        </a>

        <a
          href="#/study"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'study'
              ? 'bg-gradient-to-r from-[#7C5CFF] to-[#FF5DA2] text-white shadow-md shadow-purple-500/20'
              : 'text-[#555C82] hover:text-[#1F2347]'
          }`}
        >
          <BookMarked className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'குறிப்புகள்' : 'Study'}</span>
        </a>

        <a
          href="#/theory"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'theory'
              ? 'bg-gradient-to-r from-[#FF9F43] to-[#FF5DA2] text-white shadow-md shadow-orange-500/20'
              : 'text-[#555C82] hover:text-[#1F2347]'
          }`}
        >
          <BrainCircuit className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'ஆடியோ' : 'Theory'}</span>
        </a>

        <a
          href="#/mathematical-study"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'math'
              ? 'bg-gradient-to-r from-[#065f46] to-[#047857] text-white shadow-md shadow-emerald-700/25'
              : 'text-[#555C82] hover:text-[#1F2347]'
          }`}
        >
          <Calculator className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'கணிதம்' : 'Maths'}</span>
        </a>

        <a
          href="#/progress"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'progress'
              ? 'bg-gradient-to-r from-[#FFD93D] via-[#FF9F43] to-[#20C9A6] text-[#1F2347] font-extrabold shadow-md shadow-orange-500/20'
              : 'text-[#555C82] hover:text-[#1F2347]'
          }`}
        >
          <BarChart3 className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'முன்னேற்றம்' : 'Progress'}</span>
        </a>
      </nav>
    </div>
  );
}
