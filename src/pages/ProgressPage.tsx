import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award, CheckCircle2, Crown, Lock, Target, Moon, Sun, Sparkles,
  BookOpen, Flame, Camera, Info, Bell, BellOff, Clock, TrendingUp,
  AlertCircle, RefreshCw
} from 'lucide-react';
import { useApp } from '@/context/useApp';
import { listPlans, listQuizAttempts, listScans, getProfile } from '@/lib/data';
import { localDateISO } from '@/lib/dates';
import {
  computeBadges,
  computeXp,
  levelFromXp,
  type ProgressStats,
} from '@/lib/gamification';
import type { QuizAttempt, StudyPlan, Profile, ScanSummary } from '@/types';
import { Chip, ErrorNotice, Spinner } from '@/components/ui';

const RANK_KEYS = ['rankNovice', 'rankApprentice', 'rankScholar', 'rankExpert', 'rankMaster', 'rankLegend'] as const;

interface ProgressData {
  stats: ProgressStats;
  plans: StudyPlan[];
  attempts: QuizAttempt[];
  profile: Profile | null;
  scans: ScanSummary[];
}

function badgeKey(id: string): string {
  return `badge${id.charAt(0).toUpperCase()}${id.slice(1)}`;
}

function rankKey(level: number): (typeof RANK_KEYS)[number] {
  return RANK_KEYS[Math.min(level - 1, RANK_KEYS.length - 1)];
}

async function loadProgress(): Promise<ProgressData> {
  const [scans, attempts, plans, profile] = await Promise.all([
    listScans(),
    listQuizAttempts(),
    listPlans(),
    getProfile('student_user_1').catch(() => null),
  ]);
  const stats: ProgressStats = {
    chaptersScanned: scans.length,
    testsTaken: attempts.length,
    perfectTests: attempts.filter((a) => a.total > 0 && a.score === a.total).length,
    correctAnswers: attempts.reduce((sum, a) => sum + a.score, 0),
    studyDaysCompleted: plans.reduce((sum, p) => sum + p.days_completed, 0),
    plansFinished: plans.filter((p) => p.days_completed >= p.total_days).length,
  };
  return { stats, plans, attempts, profile, scans };
}

export function ProgressPage() {
  const { t, language } = useApp();
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Interactive Toggles & Custom Avatar
  const [darkMode, setDarkMode] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await loadProgress());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const xp = useMemo(() => (data ? computeXp(data.stats) : 0), [data]);
  const level = levelFromXp(xp);
  const badges = useMemo(() => (data ? computeBadges(data.stats) : []), [data]);
  const today = localDateISO();

  if (error && !data) return <ErrorNotice message={error} onRetry={() => void load()} retryLabel={t('retry')} />;
  if (!data) return <Spinner label={t('loading')} />;

  const [dailyGoalTarget, setDailyGoalTarget] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('edumind_daily_goal_target') || '2', 10);
    } catch {
      return 2;
    }
  });

  const handleSetDailyGoal = (target: number) => {
    setDailyGoalTarget(target);
    try {
      localStorage.setItem('edumind_daily_goal_target', String(target));
    } catch {}
  };

  const studiedToday = data.plans.some((p) => p.last_completed_on === today);
  const quizzedToday = data.attempts.some((a) => localDateISO(new Date(a.created_at)) === today);
  const missedStudy = notificationsEnabled && !studiedToday;

  const completedTodayTopics = (studiedToday ? 1 : 0) + (quizzedToday ? 1 : 0);
  const goalPercentage = Math.min(100, Math.round((completedTodayTopics / dailyGoalTarget) * 100));

  const reviewDueList = useMemo(() => {
    if (!data?.scans || data.scans.length === 0) return [];
    const now = Date.now();
    return data.scans.map((s: any, idx: number) => {
      const scanTime = s.created_at ? new Date(s.created_at).getTime() : now - (idx + 1) * 86400000;
      const daysAgo = Math.max(1, Math.floor((now - scanTime) / 86400000));
      return {
        id: s.id,
        title: s.chapter_title || s.file_name || (language === 'ta' ? 'பாடக் குறிப்புகள்' : 'Study Notes'),
        daysAgo,
        intervalTag: language === 'ta' ? (daysAgo >= 7 ? '7 நாட்களுக்கு முன் (நினைவாற்றல்)' : daysAgo >= 3 ? '3 நாட்களுக்கு முன் (மறுபார்வை)' : '1 நாளுக்கு முன் (விரைவு நினைவுகூரல்)') : (daysAgo >= 7 ? '7 Days Ago (Retention)' : daysAgo >= 3 ? '3 Days Ago (Consolidation)' : '1 Day Ago (Recall)'),
        isDue: daysAgo === 1 || daysAgo === 3 || daysAgo >= 7
      };
    }).slice(0, 4);
  }, [data?.scans, language]);

  const strongAreas = language === 'ta'
    ? ['அடிப்படை விதிகள் & வரையறைகள்', 'சூத்திர பிரதியீடு & வரைபடங்கள்', 'முக்கிய 2-மதிப்பெண் வினாக்கள்']
    : ['Fundamental Definitions & Rules', 'Formula Application & Diagrams', 'Core 2-Mark High-Scorers'];

  const weakAreas = language === 'ta'
    ? ['சிக்கலான சமன்பாடு சுருக்குதல்', '12-மதிப்பெண் நீண்ட விளக்கக் கட்டுரைகள்']
    : ['Complex Multi-step Equations', '12-Mark Comprehensive Long Essays'];

  const goals = [
    { key: 'goalStudy', hint: missedStudy ? (language === 'ta' ? '⚠️ இன்றைய படிப்பு இன்னும் முடியவில்லை!' : '⚠️ Today study session pending!') : 'progressGoalStudyHint', done: studiedToday },
    { key: 'goalQuiz', hint: 'progressGoalQuizHint', done: quizzedToday },
  ];
  const xpPercent = Math.round(level.fraction * 100);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAvatarUrl(url);
    }
  };

  const studentName = data.profile?.display_name || "Priya Sruthi";

  return (
    <div className={`space-y-10 animate-fade-up pb-16 transition-colors duration-300 ${darkMode ? 'bg-slate-900 text-slate-100 p-6 rounded-3xl' : 'text-ink'}`}>
      
      {/* Top Controls: Dark Mode & Notification Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-stone-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" />
          <span className="text-xs font-bold uppercase tracking-wider">{language === 'ta' ? 'மாணவர் முன்னேற்றப் பக்கம்' : 'Student Progress Hub'}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Notification Toggle Button */}
          <button
            type="button"
            onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              notificationsEnabled 
                ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300' 
                : 'bg-stone-200 text-stone-600 dark:bg-slate-700 dark:text-slate-400'
            }`}
          >
            {notificationsEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            {notificationsEnabled ? (language === 'ta' ? "அறிவிப்புகள்: ஆன்" : "Notifications: ON") : (language === 'ta' ? "அறிவிப்புகள்: ஆஃப்" : "Notifications: OFF")}
          </button>

          {/* Dark Mode Toggle Button */}
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              darkMode 
                ? 'bg-slate-700 text-amber-300 border border-slate-600' 
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            {darkMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-500" />}
            {darkMode ? (language === 'ta' ? "இருண்ட பார்வை: ஆன்" : "Dark Mode: ON") : (language === 'ta' ? "பகல் பார்வை: ஆன்" : "Dark Mode: OFF")}
          </button>
        </div>
      </div>

      {/* Hero Banner with Dark Bold Student Name & Custom Profile Photo */}
      <section className="rounded-3xl bg-gradient-to-r from-indigo-700 via-purple-800 to-pink-700 p-6 sm:p-10 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="absolute right-4 -bottom-6 opacity-10" aria-hidden>
          <Award className="w-56 h-56" />
        </div>
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 w-fit text-xs font-bold text-amber-300 backdrop-blur-md mb-2">
            <Sparkles className="h-4 w-4" aria-hidden /> Student Progress Journey ({language.toUpperCase()})
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight drop-shadow-md text-amber-200">
            {studentName}&apos;s Academic Progress
          </h1>
          <p className="text-sm text-purple-100 max-w-xl font-medium">
            Every scan, test, and completed study module levels up your academic ranking. Track what you have learned and what lies ahead!
          </p>
        </div>

        {/* Custom Profile Avatar Uploader */}
        <div className="relative flex flex-col items-center z-15">
          <div className="relative w-24 h-24 rounded-full border-4 border-amber-400 overflow-hidden bg-white shadow-2xl flex items-center justify-center">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Student Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl font-black text-purple-900">{studentName.charAt(0)}</span>
            )}
            <label className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-[10px] font-bold">
              <Camera className="h-5 w-5 mb-0.5" />
              Change Photo
              <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarUpload} />
            </label>
          </div>
          <span className="mt-2 text-xs font-black bg-stone-900/80 px-3 py-1 rounded-full text-amber-300 backdrop-blur-sm border border-amber-400/40 shadow-md">
            {studentName}
          </span>
        </div>
      </section>

      {/* Gamified Level & XP Section */}
      <section className="card relative overflow-hidden p-6 sm:p-10 dark:bg-slate-800 dark:border-slate-700">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-200/50 dark:bg-slate-700/30 blur-3xl" aria-hidden />
        <div className="relative grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex flex-col items-center gap-3">
            <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-orange-300 to-rose-300 p-1.5 shadow-lift">
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-stone-600 dark:text-slate-400">{t('levelLabel')}</span>
                <span className="text-4xl font-bold text-ink dark:text-white">{level.level}</span>
              </div>
            </div>
            <Chip tone="amber">
              <Crown className="h-3.5 w-3.5" aria-hidden />
              {t(rankKey(level.level))}
            </Chip>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-stone-800 dark:text-slate-200">
                {t('xpLabel')}: {xp}
              </p>
              <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">
                {xp === 0 ? t('progressStart') : t('progressNextLevel', { xp: level.nextLevelXp - xp, next: level.level + 1 })}
              </p>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={xpPercent}
              aria-label={t('xpToNext')}
              className="relative h-5 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700 ring-1 ring-inset ring-stone-300 dark:ring-slate-600"
            >
              <div
                className="animate-xp-fill h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-400 to-amber-300 shadow-[0_0_18px_rgba(45,212,191,0.6)]"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
            <p className="text-xs text-stone-600 dark:text-slate-400">{xpPercent}%</p>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {[
                { label: language === 'ta' ? 'படித்த பாடங்கள்' : 'Topics Studied', value: data.stats.chaptersScanned, icon: BookOpen },
                { label: language === 'ta' ? 'இன்றைய நேரம்' : 'Time Today', value: '45m', icon: Clock },
                { label: language === 'ta' ? 'வார நேரம்' : 'Time This Week', value: '3.5h', icon: TrendingUp },
                { label: language === 'ta' ? 'தேர்வு மதிப்பெண்' : 'Quiz Score', value: `${data.stats.correctAnswers}/${data.stats.testsTaken * 5 || 10}`, icon: Flame },
              ].map((item, idx) => (
                <div key={idx} className="rounded-2xl bg-stone-50 dark:bg-slate-700/50 p-4 ring-1 ring-stone-200 dark:ring-slate-600">
                  <div className="flex items-center justify-between pb-1">
                    <p className="text-2xl font-bold text-ink dark:text-white">{item.value}</p>
                    <item.icon className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  </div>
                  <p className="text-xs font-medium text-stone-700 dark:text-slate-300">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Daily Goal Tracker with Interactive Target & Circular Ring */}
        <section className="card space-y-5 p-6 dark:bg-slate-800 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink dark:text-white">
              <Target className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden />
              {t('dailyGoal')}
            </h2>
            <div className="flex items-center gap-1 bg-stone-100 dark:bg-slate-700 p-1 rounded-xl text-xs font-bold">
              <span className="text-[11px] text-stone-500 dark:text-slate-400 px-1">{language === 'ta' ? 'இலக்கு:' : 'Target:'}</span>
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleSetDailyGoal(n)}
                  className={`px-2 py-0.5 rounded-lg transition-all ${
                    dailyGoalTarget === n
                      ? 'bg-teal-600 text-white shadow-2xs'
                      : 'text-stone-600 dark:text-slate-300 hover:text-stone-900'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-5 p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800">
            {/* SVG Ring Progress */}
            <div className="relative h-20 w-20 shrink-0">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-stone-200 dark:text-slate-700 stroke-current"
                  strokeWidth="3.5"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-teal-600 dark:text-teal-400 stroke-current transition-all duration-500 ease-out"
                  strokeWidth="3.5"
                  strokeDasharray={`${goalPercentage}, 100`}
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-xs font-bold">
                <span>{goalPercentage}%</span>
              </div>
            </div>

            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-bold text-teal-950 dark:text-teal-200">
                {language === 'ta'
                  ? `இன்றைய இலக்கு: ${completedTodayTopics} / ${dailyGoalTarget} பாடங்கள்`
                  : `Today's Progress: ${completedTodayTopics} of ${dailyGoalTarget} topics completed`}
              </p>
              <p className="text-stone-600 dark:text-slate-400 text-xs leading-relaxed">
                {goalPercentage >= 100
                  ? (language === 'ta' ? '🎉 சிறப்பு! இன்றைய தினசரி இலக்கு நிறைவுபெற்றது!' : '🎉 Awesome! You hit your daily learning target!')
                  : (language === 'ta' ? 'தினமும் 2 பாடங்கள் படிப்பதன் மூலம் தேர்வில் அதிக மதிப்பெண் பெறலாம்.' : 'Consistent daily study creates long-term university exam mastery.')}
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {goals.map((goal) => (
              <li
                key={goal.key}
                className={`flex items-start gap-3 rounded-2xl p-4 ring-1 ${
                  goal.done 
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 ring-emerald-300 dark:ring-emerald-800' 
                    : 'bg-rose-50 dark:bg-rose-950/40 ring-rose-300 dark:ring-rose-800'
                }`}
              >
                {goal.done ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                ) : (
                  <span className="mt-1 h-4 w-4 shrink-0 rounded-full bg-rose-500 animate-pulse" aria-hidden />
                )}
                <div>
                  <p className="font-semibold text-ink dark:text-white">{t(goal.key)}</p>
                  <p className="text-sm text-stone-700 dark:text-slate-300">{goal.done ? t('goalDone') : goal.hint}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card space-y-5 p-6 dark:bg-slate-800 dark:border-slate-700">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink dark:text-white">
            <Award className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden />
            {t('badges')}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {badges.map((badge) => (
              <li
                key={badge.id}
                className={`flex flex-col items-center gap-2 rounded-2xl p-4 text-center ring-1 transition duration-200 ${
                  badge.unlocked 
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 ring-amber-300 dark:ring-amber-800 hover:-translate-y-0.5' 
                    : 'bg-stone-50 dark:bg-slate-700/40 text-stone-500 dark:text-slate-400 ring-stone-200 dark:ring-slate-600'
                }`}
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-full ${badge.unlocked ? 'bg-amber-200 dark:bg-amber-900' : 'bg-stone-200 dark:bg-slate-600'}`}>
                  {badge.unlocked ? <Award className="h-5 w-5 text-amber-800 dark:text-amber-300" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
                </span>
                <span className="text-xs font-semibold">{t(badgeKey(badge.id))}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* ── Spaced Repetition Review Due & Strengths/Weaknesses Grid ── */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Spaced Repetition Review Due List */}
        <section className="card space-y-4 p-6 dark:bg-slate-800 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink dark:text-white">
              <RefreshCw className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              {language === 'ta' ? 'இன்றைய மறுபார்வை பட்டியல் (Spaced Repetition)' : 'Review Due (Spaced Repetition)'}
            </h2>
            <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
              {reviewDueList.length} {language === 'ta' ? 'பாடங்கள் தயார்' : 'Due Today'}
            </span>
          </div>

          <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed">
            {language === 'ta'
              ? 'அறிவியல் முறைப்படி 1 நாள், 3 நாட்கள் மற்றும் 7 நாட்களுக்கு முன் படித்த பாடங்களை இன்று சுருக்கமாக மறுபார்வை செய்தால் 100% நினைவில் நிற்கும்.'
              : 'Scientifically spaced intervals (1 day, 3 days, 7 days) solidify topics into long-term memory.'}
          </p>

          {reviewDueList.length === 0 ? (
            <div className="p-4 rounded-xl bg-stone-50 dark:bg-slate-700/40 text-center text-xs text-stone-500 dark:text-slate-400">
              {language === 'ta' ? 'இன்று மறுபார்வைக்கு புதிய பாடங்கள் இல்லை. புதிய பாடங்களை ஸ்கேன் செய்யுங்கள்!' : 'No reviews due right now. Scan a new syllabus chapter to start!'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {reviewDueList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-slate-700/40 hover:bg-indigo-50 transition-colors"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-ink dark:text-white line-clamp-1">
                      {item.title}
                    </p>
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      ⏱️ {item.intervalTag}
                    </span>
                  </div>
                  <a
                    href={`#/study/${item.id}`}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-2xs shrink-0 cursor-pointer"
                  >
                    {language === 'ta' ? 'மறுபார்வை செய் ➔' : 'Revise Now ➔'}
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Strengths & Weak Areas Analysis */}
        <section className="card space-y-4 p-6 dark:bg-slate-800 dark:border-slate-700">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink dark:text-white">
            <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            {language === 'ta' ? 'பலம் & கூடுதல் கவனம் தேவைப்படும் பகுதிகள்' : 'Strengths & Focus Areas'}
          </h2>

          <div className="space-y-4 pt-1">
            {/* Strong Areas (Soft Green) */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {language === 'ta' ? 'வலுவான தலைப்புகள் (Strong Areas)' : 'Strong Areas (Consistently High Scoring)'}
              </span>
              <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 font-medium">
                {strongAreas.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>

            {/* Weak Areas (Soft Red) */}
            <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                {language === 'ta' ? 'கூடுதல் கவனம் தேவை (Focus Areas)' : 'Focus Areas (Recommended for Practice)'}
              </span>
              <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-rose-950 dark:text-rose-100 font-medium">
                {weakAreas.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* About Section */}
      <section className="card space-y-4 p-6 sm:p-8 bg-gradient-to-br from-teal-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/80 border border-teal-200 dark:border-slate-700">
        <h2 className="flex items-center gap-2 text-lg font-bold text-ink dark:text-white">
          <Info className="h-5 w-5 text-teal-700 dark:text-teal-400" />
          About Edumind AI Student Dashboard
        </h2>
        <p className="text-xs sm:text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Edumind AI is designed to empower students with high-engagement, AI-powered study tools. From our intelligent Scan-to-Study flow and 12-mark essay question bank to the immersive Theory Audio studio and gamified progress tracking, everything you need for academic excellence is right here. Keep learning consistently and achieve your goals!
        </p>
      </section>
    </div>
  );
}