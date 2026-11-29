import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award, CheckCircle2, Crown, Lock, Target, Moon, Sun, Sparkles,
  BookOpen, Flame, Camera, Info, Bell, BellOff, Clock, TrendingUp,
  AlertCircle, RefreshCw, Compass, ArrowRight, CheckCircle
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
  const safeIdx = Math.max(0, Math.min((level || 1) - 1, RANK_KEYS.length - 1));
  return RANK_KEYS[safeIdx] ?? RANK_KEYS[0];
}

async function loadProgress(): Promise<ProgressData> {
  const [scansRes, attemptsRes, plansRes, profileRes] = await Promise.allSettled([
    listScans(),
    listQuizAttempts(),
    listPlans(),
    getProfile('student_user_1'),
  ]);

  const scans = scansRes.status === 'fulfilled' && Array.isArray(scansRes.value) ? scansRes.value : [];
  const attempts = attemptsRes.status === 'fulfilled' && Array.isArray(attemptsRes.value) ? attemptsRes.value : [];
  const plans = plansRes.status === 'fulfilled' && Array.isArray(plansRes.value) ? plansRes.value : [];
  const profile = profileRes.status === 'fulfilled' ? profileRes.value : null;

  const stats: ProgressStats = {
    chaptersScanned: scans.length,
    testsTaken: attempts.length,
    perfectTests: attempts.filter((a) => a && a.total > 0 && a.score === a.total).length,
    correctAnswers: attempts.reduce((sum, a) => sum + (a?.score || 0), 0),
    studyDaysCompleted: plans.reduce((sum, p) => sum + (p?.days_completed || 0), 0),
    plansFinished: plans.filter((p) => p && p.days_completed >= p.total_days).length,
  };
  return { stats, plans, attempts, profile, scans };
}

// Department / Class Syllabus Recommendations
const CURRICULUM_RECOMMENDATIONS: Record<string, { en: string; ta: string; topics: { en: string; ta: string; marks: string }[] }> = {
  '12th_maths': {
    en: '12th Standard - Mathematics',
    ta: '12-ஆம் வகுப்பு - கணிதவியல்',
    topics: [
      { en: 'Applications of Matrices and Determinants (Rank & Inverse)', ta: 'அணிகள் மற்றும் அணிக்கோவைகளின் பயன்பாடுகள் (தரம் & நேர்மாறு)', marks: '8 Marks' },
      { en: 'Complex Numbers (Euler Form & Demoivre Theorem)', ta: 'கலப்பு எண்கள் (ஆய்லர் வடிவம் & டி மாய்வரின் தேற்றம்)', marks: '5 Marks' },
      { en: 'Theory of Equations (Roots and Polynomials)', ta: 'சமன்பாட்டியல் (மூலங்கள் & பல்லுறுப்புக் கோவை)', marks: '5 Marks' },
      { en: 'Vector Algebra (Scalar and Vector Triple Products)', ta: 'வெக்டர் இயற்கணிதம் (முப்பெருக்கம் & தளங்கள்)', marks: '8 Marks' },
      { en: 'Applications of Differential Calculus (Maxima & Minima)', ta: 'வகை நுண்கணிதத்தின் பயன்பாடுகள் (மீப்பெரு & மீச்சிறு மதிப்புகள்)', marks: '8 Marks' },
    ]
  },
  '10th_maths': {
    en: '10th Standard (SSLC) - Mathematics',
    ta: '10-ஆம் வகுப்பு (SSLC) - கணிதம்',
    topics: [
      { en: 'Relations and Functions (Cartesian Product & Composition)', ta: 'உறவுகளும் சார்புகளும் (கார்ட்டீசியன் பெருக்கல் & சார்புகளின் சேர்ப்பு)', marks: '5 Marks' },
      { en: 'Numbers and Sequences (Arithmetic & Geometric Progressions)', ta: 'எண்களும் தொடர்வரிசைகளும் (கூட்டுத் தொடர் & பெருக்குத் தொடர்)', marks: '5 Marks' },
      { en: 'Algebra (Simultaneous Linear Equations & Quadratic Graphs)', ta: 'இயற்கணிதம் (ஒருங்கமை சமன்பாடுகள் & வரைபடங்கள்)', marks: '8 Marks' },
      { en: 'Coordinate Geometry (Area of Triangle & Equation of Straight Line)', ta: 'ஆயத்தொலை வடிவியல் (முக்கோணத்தின் பரப்பு & நேர்க்கோடு)', marks: '5 Marks' },
    ]
  },
  'be_cse': {
    en: 'B.E. Computer Science & Engineering',
    ta: 'B.E. கணினி அறிவியல் & பொறியியல்',
    topics: [
      { en: 'Data Structures: AVL Trees, Red-Black Trees, and Hash Tables', ta: 'தரவு கட்டமைப்புகள்: AVL மரங்கள், சிவப்பு-கருப்பு மரங்கள் மற்றும் ஹேஷிங்', marks: '12 Marks' },
      { en: 'Operating Systems: Virtual Memory, Paging, and Page Replacement Algorithms', ta: 'இயக்க முறைமைகள்: விர்ச்சுவல் நினைவகம் மற்றும் பக்க மாற்ற அல்காரிதங்கள்', marks: '12 Marks' },
      { en: 'Database Management: B+ Tree Indexing & ACID Transactions', ta: 'டேட்டாபேஸ் மேலாண்மை: B+ ட்ரீ இண்டெக்ஸிங் மற்றும் ACID பரிவர்த்தனைகள்', marks: '12 Marks' },
      { en: 'Design & Analysis of Algorithms: Dynamic Programming (0/1 Knapsack)', ta: 'அல்காரிதங்களின் வடிவமைப்பு: டைனமிக் புரோகிராமிங் (0/1 நாப்சேக்)', marks: '12 Marks' },
    ]
  },
  'bsc_maths': {
    en: 'B.Sc. Mathematics',
    ta: 'B.Sc. கணிதவியல்',
    topics: [
      { en: 'Real Analysis: Cauchy Sequences, Compactness & Heine-Borel Theorem', ta: 'மெய் பகுப்பாய்வு: கோஷி தொடர்வரிசைகள் மற்றும் ஹெய்ன்-போரல் தேற்றம்', marks: '12 Marks' },
      { en: 'Abstract Algebra: Normal Subgroups, Quotient Groups & Homomorphism', ta: 'இயற்கணிதம்: இயல்நிலை உட்குழுக்கள் மற்றும் ஓரினவடிவமைவு', marks: '12 Marks' },
      { en: 'Differential Equations: Laplace Transforms & Second Order PDE', ta: 'வகைக்கெழு சமன்பாடுகள்: லாப்லாஸ் உருமாற்றங்கள் & PDE', marks: '12 Marks' },
    ]
  },
  'arts_commerce': {
    en: 'B.Com / General Commerce & Finance',
    ta: 'B.Com / வணிகவியல் & நிதி மேலாண்மை',
    topics: [
      { en: 'Financial Accounting: Partnership Final Accounts & Goodwill Valuation', ta: 'நிதி கணக்கியல்: கூட்டாண்மை இறுதி கணக்குகள் & நற்பெயர் மதிப்பீடு', marks: '12 Marks' },
      { en: 'Cost Accounting: Marginal Costing, Break-Even Analysis & PV Ratio', ta: 'அடக்கவிலை கணக்கியல்: இறுதிநிலை அடக்கவிலை & பிரேக்-ஈவன் பகுப்பாய்வு', marks: '12 Marks' },
      { en: 'Income Tax Law: Salaries, Capital Gains & Deductions under 80C', ta: 'வருமான வரிச் சட்டம்: சம்பள வருமானம், மூலதன ஆதாயங்கள் & பிரிவு 80C', marks: '12 Marks' },
    ]
  }
};

export function ProgressPage() {
  const { t, language } = useApp();

  // 1. ALL HOOKS CALLED UNCONDITIONALLY AT TOP LEVEL
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive Toggles
  const [darkMode, setDarkMode] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // Daily Goal Target
  const [dailyGoalTarget, setDailyGoalTarget] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('edumind_daily_goal_target') || '2', 10);
    } catch {
      return 2;
    }
  });

  // Selected Department / Class for Next Study Suggestions
  const [selectedDept, setSelectedDept] = useState<string>(() => {
    try {
      return localStorage.getItem('edumind_selected_curriculum') || '12th_maths';
    } catch {
      return '12th_maths';
    }
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await loadProgress();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSetDailyGoal = (target: number) => {
    setDailyGoalTarget(target);
    try {
      localStorage.setItem('edumind_daily_goal_target', String(target));
    } catch {}
  };

  const handleSelectDept = (deptKey: string) => {
    setSelectedDept(deptKey);
    try {
      localStorage.setItem('edumind_selected_curriculum', deptKey);
    } catch {}
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAvatarUrl(url);
    }
  };

  // Safe defaults if data is still loading or for new users with 0 data
  const stats = useMemo(() => data?.stats ?? {
    chaptersScanned: 0,
    testsTaken: 0,
    perfectTests: 0,
    correctAnswers: 0,
    studyDaysCompleted: 0,
    plansFinished: 0,
  }, [data]);

  const plans = useMemo(() => data?.plans ?? [], [data]);
  const attempts = useMemo(() => data?.attempts ?? [], [data]);
  const scans = useMemo(() => data?.scans ?? [], [data]);
  const profile = data?.profile ?? null;

  const xp = useMemo(() => computeXp(stats), [stats]);
  const level = useMemo(() => levelFromXp(xp), [xp]);
  const badges = useMemo(() => computeBadges(stats), [stats]);
  const today = useMemo(() => localDateISO(), []);

  // What was studied today
  const studiedToday = plans.some((p) => p?.last_completed_on === today);
  const quizzedToday = attempts.some((a) => a?.created_at && localDateISO(new Date(a.created_at)) === today);
  const missedStudy = notificationsEnabled && !studiedToday;

  // Real items studied today
  const todayScans = useMemo(() => {
    return scans.filter((s) => {
      if (!s?.created_at) return false;
      return localDateISO(new Date(s.created_at)) === today;
    });
  }, [scans, today]);

  const todayAttempts = useMemo(() => {
    return attempts.filter((a) => {
      if (!a?.created_at) return false;
      return localDateISO(new Date(a.created_at)) === today;
    });
  }, [attempts, today]);

  const completedTodayTopics = (todayScans.length > 0 ? todayScans.length : (studiedToday ? 1 : 0)) + (todayAttempts.length > 0 ? todayAttempts.length : (quizzedToday ? 1 : 0));
  const goalPercentage = Math.min(100, Math.round((completedTodayTopics / Math.max(1, dailyGoalTarget)) * 100));

  // Spaced Repetition Due list
  const reviewDueList = useMemo(() => {
    if (!scans || scans.length === 0) return [];
    const now = Date.now();
    return scans.map((s: any, idx: number) => {
      const scanTime = s?.created_at ? new Date(s.created_at).getTime() : now - (idx + 1) * 86400000;
      const daysAgo = Math.max(1, Math.floor((now - scanTime) / 86400000));
      return {
        id: s?.id || `scan-${idx}`,
        title: s?.chapter_title || s?.file_name || (language === 'ta' ? 'பாடக் குறிப்புகள்' : 'Study Notes'),
        daysAgo,
        intervalTag: language === 'ta'
          ? (daysAgo >= 7 ? '7 நாட்களுக்கு முன் (நினைவாற்றல்)' : daysAgo >= 3 ? '3 நாட்களுக்கு முன் (மறுபார்வை)' : '1 நாளுக்கு முன் (விரைவு நினைவுகூரல்)')
          : (daysAgo >= 7 ? '7 Days Ago (Retention)' : daysAgo >= 3 ? '3 Days Ago (Consolidation)' : '1 Day Ago (Recall)'),
        isDue: daysAgo === 1 || daysAgo === 3 || daysAgo >= 7
      };
    }).slice(0, 4);
  }, [scans, language]);

  const strongAreas = language === 'ta'
    ? ['அடிப்படை விதிகள் & வரையறைகள்', 'சூத்திர பிரதியீடு & வரைபடங்கள்', 'முக்கிய 2-மதிப்பெண் வினாக்கள்']
    : ['Fundamental Definitions & Rules', 'Formula Application & Diagrams', 'Core 2-Mark High-Scorers'];

  const weakAreas = language === 'ta'
    ? ['சிக்கலான சமன்பாடு சுருக்குதல்', '12-மதிப்பெண் நீண்ட விளக்கக் கட்டுரைகள்']
    : ['Complex Multi-step Equations', '12-Mark Comprehensive Long Essays'];

  const goals = [
    { key: 'goalStudy', hint: missedStudy ? (language === 'ta' ? '⚠️ இன்றைய படிப்பு இன்னும் முடியவில்லை!' : '⚠️ Today study session pending!') : 'progressGoalStudyHint', done: studiedToday || todayScans.length > 0 },
    { key: 'goalQuiz', hint: 'progressGoalQuizHint', done: quizzedToday || todayAttempts.length > 0 },
  ];
  const xpPercent = Math.round((level.fraction || 0) * 100);

  const studentName = profile?.display_name || "Priya Sruthi";
  const activeCurriculum = CURRICULUM_RECOMMENDATIONS[selectedDept] || CURRICULUM_RECOMMENDATIONS['12th_maths'];

  // Conditional early returns are safe here because ALL hooks have been executed
  if (loading && !data) {
    return (
      <div className="py-20 flex justify-center">
        <Spinner label={t('loading')} />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorNotice message={error} onRetry={() => void load()} retryLabel={t('retry')} />;
  }

  return (
    <div className={`space-y-8 animate-fade-up pb-16 transition-colors duration-300 ${darkMode ? 'bg-slate-900 text-slate-100 p-4 sm:p-6 rounded-3xl' : 'text-ink'}`}>
      
      {/* Top Controls: Dark Mode & Notification Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-stone-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" />
          <span className="text-xs font-bold uppercase tracking-wider">{language === 'ta' ? 'மாணவர் முன்னேற்ற மையம்' : 'Student Progress Hub'}</span>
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

      {/* Hero Banner with Student Name & Custom Profile Photo */}
      <section className="rounded-3xl bg-gradient-to-r from-indigo-700 via-purple-800 to-pink-700 p-6 sm:p-10 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="absolute right-4 -bottom-6 opacity-10" aria-hidden>
          <Award className="w-56 h-56" />
        </div>
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 w-fit text-xs font-bold text-amber-300 backdrop-blur-md mb-2">
            <Sparkles className="h-4 w-4" aria-hidden /> {language === 'ta' ? 'தினசரி கல்வி முன்னேற்றம்' : 'Daily Academic Journey'} ({language.toUpperCase()})
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight drop-shadow-md text-amber-200">
            {studentName}&apos;s Academic Progress
          </h1>
          <p className="text-sm text-purple-100 max-w-xl font-medium">
            {language === 'ta'
              ? 'ஒவ்வொரு ஸ்கேன், வினாடி வினா மற்றும் கணித பயிற்சி உங்கள் கல்வி நிலையை உயர்த்தும். நீங்கள் கற்றதையும் அடுத்து படிக்க வேண்டியதையும் இங்குக் கண்காணிக்கலாம்!'
              : 'Every scan, test, and completed study module levels up your academic ranking. Track what you have learned and what lies ahead!'}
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
              {language === 'ta' ? 'படம் மாற்று' : 'Change Photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarUpload} />
            </label>
          </div>
          <span className="mt-2 text-xs font-black bg-stone-900/80 px-3 py-1 rounded-full text-amber-300 backdrop-blur-sm border border-amber-400/40 shadow-md">
            {studentName}
          </span>
        </div>
      </section>

      {/* ── SECTION 1: WHAT THE USER STUDIED TODAY & DAILY PROGRESS SUMMARY ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* What You Studied Today Card */}
        <section className="card p-6 space-y-4 dark:bg-slate-800 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink dark:text-white">
              <Clock className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              {language === 'ta' ? 'இன்று நீங்கள் படித்தவை' : 'What You Studied Today'}
            </h2>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300">
              {today}
            </span>
          </div>

          {todayScans.length === 0 && todayAttempts.length === 0 && !studiedToday ? (
            <div className="p-5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-center space-y-2">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                {language === 'ta' ? 'இன்று இன்னும் நீங்கள் பாடங்கள் தொடங்கவில்லை!' : 'No study sessions recorded for today yet!'}
              </p>
              <p className="text-xs text-stone-600 dark:text-slate-400">
                {language === 'ta' 
                  ? 'ஸ்கேனர் அல்லது கணிதப் பக்கத்திற்குச் சென்று இன்றைக்கான படிப்பைத் தொடங்குங்கள்.' 
                  : 'Head over to Scanner or Mathematical Study to start today’s active revision.'}
              </p>
              <a
                href="#/scanner"
                className="inline-flex items-center gap-1.5 px-4 py-2 mt-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all shadow-sm"
              >
                {language === 'ta' ? 'பாடங்களை ஸ்கேன் செய் ➔' : 'Start Scanning Now ➔'}
              </a>
            </div>
          ) : (
            <div className="space-y-3">
              {todayScans.map((s, idx) => (
                <div key={s.id || idx} className="flex items-center justify-between p-3.5 rounded-xl bg-teal-50/60 dark:bg-slate-700/50 border border-teal-200/80 dark:border-teal-800">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-ink dark:text-white line-clamp-1">
                        {s.chapter_title || s.file_name || (language === 'ta' ? 'பாடப் பகுதி' : 'Study Module')}
                      </p>
                      <span className="text-[11px] text-teal-700 dark:text-teal-300">
                        {language === 'ta' ? 'பாடத்திட்டம் பகுப்பாய்வு செய்யப்பட்டது' : 'Syllabus Scanned & Analyzed'}
                      </span>
                    </div>
                  </div>
                  <a
                    href={`#/study/${s.id}`}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition"
                  >
                    {language === 'ta' ? 'திறக்க' : 'Open'}
                  </a>
                </div>
              ))}

              {todayAttempts.map((a, idx) => (
                <div key={a.id || idx} className="flex items-center justify-between p-3.5 rounded-xl bg-purple-50/60 dark:bg-slate-700/50 border border-purple-200/80 dark:border-purple-800">
                  <div className="flex items-center gap-3">
                    <Flame className="h-5 w-5 text-purple-600 dark:text-purple-400 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-ink dark:text-white">
                        {language === 'ta' ? 'வினாடி வினா பயிற்சி' : 'Quiz Assessment Completed'}
                      </p>
                      <span className="text-[11px] text-purple-700 dark:text-purple-300">
                        {language === 'ta' ? `மதிப்பெண்: ${a.score}/${a.total}` : `Score: ${a.score}/${a.total}`}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    +{a.score * 10} XP
                  </span>
                </div>
              ))}

              {todayScans.length === 0 && studiedToday && (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-bold text-ink dark:text-white">
                      {language === 'ta' ? 'பாடத்திட்டப் படிப்பு நிறைவுற்றது' : 'Daily Study Session Completed'}
                    </p>
                    <span className="text-xs text-emerald-700">
                      {language === 'ta' ? 'இன்றைய திட்டமிட்ட பாடங்கள் முடிக்கப்பட்டன' : 'Today’s scheduled study plan targets checked off'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Daily Progress Summary Card */}
        <section className="card p-6 space-y-4 dark:bg-slate-800 dark:border-slate-700">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink dark:text-white">
            <Target className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            {language === 'ta' ? 'இன்றைய தினசரி சுருக்கம்' : 'Daily Progress Summary'}
          </h2>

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

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
            {[
              { label: language === 'ta' ? 'படித்த தலைப்புகள்' : 'Topics Done', value: stats.chaptersScanned, icon: BookOpen },
              { label: language === 'ta' ? 'இன்றைய நேரம்' : 'Time Today', value: completedTodayTopics > 0 ? `${completedTodayTopics * 25}m` : '0m', icon: Clock },
              { label: language === 'ta' ? 'தேர்வு வெற்றி' : 'Tests Passed', value: `${stats.testsTaken}`, icon: CheckCircle2 },
              { label: language === 'ta' ? 'மொத்த XP' : 'Total XP', value: xp, icon: Flame },
            ].map((item, idx) => (
              <div key={idx} className="rounded-2xl bg-stone-50 dark:bg-slate-700/50 p-3.5 ring-1 ring-stone-200 dark:ring-slate-600 text-center">
                <item.icon className="h-4 w-4 mx-auto mb-1 text-teal-600 dark:text-teal-400" />
                <p className="text-xl font-bold text-ink dark:text-white">{item.value}</p>
                <p className="text-[11px] font-medium text-stone-600 dark:text-slate-300">{item.label}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ── SECTION 2: WHAT TO STUDY NEXT (BASED ON SELECTED DEPARTMENT / CLASS) ── */}
      <section className="card p-6 space-y-5 dark:bg-slate-800 dark:border-slate-700 border-2 border-indigo-200/80 dark:border-indigo-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-black text-indigo-950 dark:text-indigo-200">
              <Compass className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              {language === 'ta' ? 'அடுத்து என்ன படிக்க வேண்டும்? (பரிந்துரைக்கப்பட்ட பாடங்கள்)' : 'What to Study Next (Curriculum Recommendations)'}
            </h2>
            <p className="text-xs text-stone-600 dark:text-slate-400">
              {language === 'ta'
                ? 'உங்கள் வகுப்பு / துறையைத் தேர்ந்தெடுத்து, தேர்வில் அதிக மதிப்பெண் பெற்றுத்தரும் முக்கிய பாடங்களை நேரடியாகப் படியுங்கள்.'
                : 'Select your class/department to view high-yield university & board exam topics recommended next.'}
            </p>
          </div>

          {/* Department / Class Selector Dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor="dept-select" className="text-xs font-bold text-stone-700 dark:text-slate-300">
              {language === 'ta' ? 'துறை / வகுப்பு:' : 'Class / Dept:'}
            </label>
            <select
              id="dept-select"
              value={selectedDept}
              onChange={(e) => handleSelectDept(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-700 border border-indigo-300 dark:border-slate-600 text-indigo-950 dark:text-white shadow-xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {Object.entries(CURRICULUM_RECOMMENDATIONS).map(([key, item]) => (
                <option key={key} value={key}>
                  {language === 'ta' ? item.ta : item.en}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Recommended Topics Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-2">
          {activeCurriculum.topics.map((tItem, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/70 to-purple-50/50 dark:from-slate-700/50 dark:to-slate-800/80 border border-indigo-200/80 dark:border-indigo-900/60 flex flex-col justify-between hover:shadow-md transition-shadow group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-indigo-600 text-white shadow-2xs">
                    {idx + 1}. {tItem.marks}
                  </span>
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    {language === 'ta' ? 'முக்கிய வினா' : 'High Priority'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                  {language === 'ta' ? tItem.ta : tItem.en}
                </h3>
              </div>

              <div className="pt-4 flex items-center justify-between">
                <a
                  href="#/mathematical-study"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 transition-colors"
                >
                  <span>{language === 'ta' ? 'கரும்பலகையில் படி' : 'Study on Whiteboard'}</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>
          ))}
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
          </div>
        </div>
      </section>

      {/* Badges and Daily Goals Tracker */}
      <div className="grid gap-8 lg:grid-cols-2">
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
            {/* Strong Areas */}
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

            {/* Weak Areas */}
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
          {language === 'ta' ? 'கல்வி முன்னேற்ற மையம் பற்றி' : 'About Edumind AI Student Dashboard'}
        </h2>
        <p className="text-xs sm:text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          {language === 'ta'
            ? 'மாணவர்கள் தங்கள் கல்விப் பயணத்தை எளிதாகவும் ஊக்கத்துடனும் தொடர எஜுமைண்ட் AI வடிவமைக்கப்பட்டுள்ளது. ஸ்கேனர், 12-மதிப்பெண் வினா வங்கி, தமிழ் குரல் பாடம் மற்றும் கரும்பலகை பயிற்சி அனைத்தும் உங்கள் வெற்றிக்கு உதவுகின்றன.'
            : 'Edumind AI is designed to empower students with high-engagement, AI-powered study tools. From our intelligent Scan-to-Study flow and 12-mark essay question bank to the immersive Theory Audio studio and gamified progress tracking, everything you need for academic excellence is right here.'}
        </p>
      </section>
    </div>
  );
}
