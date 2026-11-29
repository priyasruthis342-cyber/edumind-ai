import { type ReactNode, useState, useEffect } from 'react';
import { LogOut, Bell, BookOpen, BookMarked, BrainCircuit, BarChart3, ScanText, Calculator, Flame, Sparkles } from 'lucide-react';
import { useApp } from '@/context/useApp';
import { LanguageSelect } from '@/components/LanguageSelect';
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

  // Route-specific Atmospheric Color Moods
  // Scanner (teal/pink), My Study (purple/pink), Theory Audio (coral/yellow), Mathematical Study (chalkboard green/yellow), Progress (yellow/orange)
  const getPageMood = () => {
    switch (route.name) {
      case 'scan':
        return {
          glow1: 'rgba(20, 184, 166, 0.22)', // teal
          glow2: 'rgba(236, 72, 153, 0.20)', // pink
        };
      case 'study':
        return {
          glow1: 'rgba(168, 85, 247, 0.25)', // purple
          glow2: 'rgba(236, 72, 153, 0.20)', // pink
        };
      case 'theory':
        return {
          glow1: 'rgba(244, 63, 94, 0.25)',  // coral/rose
          glow2: 'rgba(245, 158, 11, 0.22)', // yellow
        };
      case 'math':
        return {
          glow1: 'rgba(5, 150, 105, 0.25)',  // chalkboard green
          glow2: 'rgba(234, 179, 8, 0.22)',  // sunshine yellow
        };
      case 'progress':
        return {
          glow1: 'rgba(245, 158, 11, 0.25)', // sunshine yellow
          glow2: 'rgba(234, 88, 12, 0.22)',  // orange
        };
      default:
        return {
          glow1: 'rgba(20, 184, 166, 0.18)',
          glow2: 'rgba(129, 140, 248, 0.20)',
        };
    }
  };

  const mood = getPageMood();

  return (
    <div className="relative min-h-screen bg-[#130d22] text-slate-100 overflow-x-hidden transition-colors duration-500">
      {/* Dynamic Ambient Background Glow Mood Orbs */}
      <div
        className="fixed top-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none blur-[120px] -z-10 transition-all duration-700 opacity-60"
        style={{ background: mood.glow1 }}
        aria-hidden
      />
      <div
        className="fixed bottom-0 right-0 w-[550px] h-[550px] rounded-full pointer-events-none blur-[130px] -z-10 transition-all duration-700 opacity-55"
        style={{ background: mood.glow2 }}
        aria-hidden
      />

      {/* Main App Header */}
      <header className="sticky top-0 z-30 border-b border-purple-900/40 bg-[#1c1233]/92 backdrop-blur-xl shadow-lg shadow-purple-950/40 transition-colors">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3.5">
          {/* Logo & Brand Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 text-white font-black shadow-lg shadow-purple-900/40 text-xl ring-2 ring-purple-400/30">
              🎓
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <p className="font-display font-black leading-none text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-pink-200 to-teal-200 text-lg sm:text-xl tracking-tight truncate">
                  EDU Mind AI
                </p>
                {userName && (
                  <span className="hidden xs:inline-flex items-center gap-1 rounded-full bg-purple-950/80 border border-purple-500/40 px-2.5 py-0.5 text-[11px] font-bold text-pink-300 truncate max-w-[130px] sm:max-w-none shadow-xs">
                    <Sparkles className="h-3 w-3 text-pink-400" /> {userName}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-purple-300/80 truncate mt-0.5">
                {language === 'ta' ? 'அறிவார்ந்த படிப்பு • சிறந்த கற்றல்' : 'Study Smart • Learn Better'}
              </p>
            </div>
          </div>

          {/* Right Header Controls: Mascot, Streak, Language, Logout */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Friendly Mascot Indicator */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-900/40 border border-purple-500/30 text-purple-200 text-xs font-semibold shadow-xs">
              <span className="text-base animate-bounce">🦉</span>
              <span>{language === 'ta' ? 'அறிவு தோழன்' : 'Arivu Buddy'}</span>
            </div>

            {/* Streak Counter */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold shadow-xs">
              <Flame className="h-4 w-4 text-amber-400 fill-amber-400 animate-pulse" />
              <span>{language === 'ta' ? '3 நாள் தொடர்' : '3-Day Streak'}</span>
            </div>

            <LanguageSelect />

            <button
              type="button"
              className="rounded-xl p-1.5 sm:p-2 text-purple-300 hover:text-white hover:bg-purple-900/50 transition-colors"
              title="Notifications"
            >
              <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <button
              onClick={handleCustomLogout}
              className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold text-white shadow-md shadow-rose-900/40 hover:from-rose-500 hover:to-pink-500 transition-all cursor-pointer"
              title="Logout"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">{language === 'ta' ? 'வெளியேறு' : 'Logout'}</span>
            </button>
          </div>
        </div>

        {/* Desktop & Tablet Navigation Bar */}
        <div className="hidden sm:block border-t border-purple-900/30 bg-[#180f2d]/90 px-3 py-2 sm:px-6 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto whitespace-nowrap pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden" style={{ WebkitOverflowScrolling: 'touch' }}>
            <a
              href="#/"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'home'
                  ? 'bg-gradient-to-r from-teal-500 to-indigo-600 text-white shadow-md shadow-indigo-600/30 scale-102 ring-1 ring-white/20'
                  : 'bg-[#251744]/80 text-purple-200 border border-purple-800/40 hover:bg-[#311c56] hover:border-pink-500/40 shadow-xs'
              }`}
            >
              <BookOpen className="h-4 w-4" /> {language === 'ta' ? 'பாடங்கள்' : 'Courses'}
            </a>
            <a
              href="#/scan"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'scan'
                  ? 'bg-gradient-to-r from-teal-500 to-pink-500 text-white shadow-md shadow-pink-600/30 scale-102 ring-1 ring-white/20'
                  : 'bg-[#251744]/80 text-purple-200 border border-purple-800/40 hover:bg-[#311c56] hover:border-teal-400/40 shadow-xs'
              }`}
            >
              <ScanText className="h-4 w-4" /> {language === 'ta' ? 'பாடத்திட்ட ஸ்கேனர்' : 'Scanner'}
            </a>
            <a
              href="#/study"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'study'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-600/30 scale-102 ring-1 ring-white/20'
                  : 'bg-[#251744]/80 text-purple-200 border border-purple-800/40 hover:bg-[#311c56] hover:border-purple-400/40 shadow-xs'
              }`}
            >
              <BookMarked className="h-4 w-4" /> {language === 'ta' ? 'தேர்வு குறிப்புகள்' : 'My Study'}
            </a>
            <a
              href="#/theory"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'theory'
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md shadow-amber-600/30 scale-102 ring-1 ring-white/20'
                  : 'bg-[#251744]/80 text-purple-200 border border-purple-800/40 hover:bg-[#311c56] hover:border-amber-400/40 shadow-xs'
              }`}
            >
              <BrainCircuit className="h-4 w-4" /> {language === 'ta' ? 'ஆடியோ கதைகள்' : 'Theory Audio'}
            </a>
            <a
              href="#/mathematical-study"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'math'
                  ? 'bg-gradient-to-r from-emerald-600 to-yellow-600 text-white shadow-md shadow-yellow-600/30 scale-102 ring-1 ring-white/20'
                  : 'bg-[#251744]/80 text-purple-200 border border-purple-800/40 hover:bg-[#311c56] hover:border-emerald-400/40 shadow-xs'
              }`}
            >
              <Calculator className="h-4 w-4 text-emerald-400" /> {language === 'ta' ? 'கணித தீர்வு பலகை' : 'Mathematical Study'}
            </a>
            <a
              href="#/progress"
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
                route.name === 'progress'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-600/30 scale-102 ring-1 ring-white/20'
                  : 'bg-[#251744]/80 text-purple-200 border border-purple-800/40 hover:bg-[#311c56] hover:border-orange-400/40 shadow-xs'
              }`}
            >
              <BarChart3 className="h-4 w-4" /> {language === 'ta' ? 'என் முன்னேற்றம்' : 'My Progress'}
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Container with bottom padding for mobile navigation */}
      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6 pb-28 sm:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar with Large Touch Targets (Min 48px) */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1c1233]/95 backdrop-blur-2xl border-t border-purple-900/50 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] px-1 py-1.5 flex items-center justify-around safe-area-bottom">
        <a
          href="#/"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'home'
              ? 'bg-gradient-to-r from-teal-500 to-indigo-600 text-white shadow-md shadow-teal-500/20'
              : 'text-purple-300/70 hover:text-purple-100'
          }`}
        >
          <BookOpen className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'பாடங்கள்' : 'Courses'}</span>
        </a>

        <a
          href="#/scan"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'scan'
              ? 'bg-gradient-to-r from-teal-500 to-pink-500 text-white shadow-md shadow-pink-500/20'
              : 'text-purple-300/70 hover:text-purple-100'
          }`}
        >
          <ScanText className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'ஸ்கேனர்' : 'Scanner'}</span>
        </a>

        <a
          href="#/study"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'study'
              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-600/20'
              : 'text-purple-300/70 hover:text-purple-100'
          }`}
        >
          <BookMarked className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'குறிப்புகள்' : 'Study'}</span>
        </a>

        <a
          href="#/theory"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'theory'
              ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md shadow-amber-500/20'
              : 'text-purple-300/70 hover:text-purple-100'
          }`}
        >
          <BrainCircuit className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'ஆடியோ' : 'Theory'}</span>
        </a>

        <a
          href="#/mathematical-study"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'math'
              ? 'bg-gradient-to-r from-emerald-600 to-yellow-600 text-white shadow-md shadow-yellow-500/20'
              : 'text-purple-300/70 hover:text-purple-100'
          }`}
        >
          <Calculator className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'கணிதம்' : 'Maths'}</span>
        </a>

        <a
          href="#/progress"
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[48px] px-2 py-1 rounded-2xl text-[10px] font-bold transition-all ${
            route.name === 'progress'
              ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20'
              : 'text-purple-300/70 hover:text-purple-100'
          }`}
        >
          <BarChart3 className="h-5 w-5 mb-0.5" />
          <span>{language === 'ta' ? 'முன்னேற்றம்' : 'Progress'}</span>
        </a>
      </nav>
    </div>
  );
}
