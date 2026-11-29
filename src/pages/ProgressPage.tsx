import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award, CheckCircle2, Crown, Lock, Target, Moon, Sun, Sparkles,
  BookOpen, Flame, Camera, Info, Bell, BellOff, Clock, TrendingUp,
  AlertCircle, RefreshCw, Compass, ArrowRight, CheckCircle, Play, Pause, RotateCcw, Check, Star,
  GraduationCap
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
const CURRICULUM_RECOMMENDATIONS: Record<string, { en: string; ta: string; topics: { en: string; ta: string; marks: string; unit: string }[] }> = {
  '10th_std': {
    en: '10th Standard (SSLC) - State Board & CBSE',
    ta: '10-ஆம் வகுப்பு (SSLC) - மாநிலப் பாடத்திட்டம் & CBSE',
    topics: [
      { unit: 'Unit 1: Relations & Functions', en: 'Ordered Pairs, Cartesian Products and Function Types (2-Mark Definitions)', ta: 'வரிசைச் சோடிகள், கார்டீசியன் பெருக்கல் & சார்புகள் (2-மதிப்பெண் வரையறைகள்)', marks: '2 Marks' },
      { unit: 'Unit 2: Numbers & Sequences', en: 'Euclid Division Lemma & Arithmetic Progression Sum to n Terms (8-Mark Working)', ta: 'யூக்ளிடின் வகுத்தல் முறை & கூட்டுத்தொடர் n உறுப்புகளின் கூடுதல் (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 3: Algebra & Quadratic Graphs', en: 'Solving Quadratic Equations by Factorization & Formula Method (8-Mark Proof)', ta: 'இருபடிச் சமன்பாடுகளைக் காரணிப்படுத்துதல் & சூத்திர முறை (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 4: Geometry & Theorems', en: 'Basic Proportionality (Thales) Theorem and Angle Bisector Theorem (12-Mark Master Proof)', ta: 'தேல்ஸ் தேற்றம் மற்றும் கோண இருசமவெட்டி தேற்றம் (12-மதிப்பெண் முதன்மைத் தேற்றம்)', marks: '12 Marks' },
      { unit: 'Unit 5: Trigonometry & Heights', en: 'Angle of Elevation and Depression Practical Problems (12-Mark University/Board Essay)', ta: 'ஏற்றக் கோணம் மற்றும் இறக்கக் கோணம் பயன்பாட்டுக் கணக்குகள் (12-மதிப்பெண் முதன்மைக் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  '12th_science': {
    en: '12th Standard - Science (Physics, Chemistry, Maths, Bio)',
    ta: '12-ஆம் வகுப்பு - அறிவியல் பிரிவு (இயற்பியல், வேதியியல், கணிதம்)',
    topics: [
      { unit: 'Unit 1: Electrostatics & Fields', en: 'Coulomb Law, Electric Dipole & Gauss Law Applications (2 & 8-Mark Core Notes)', ta: 'கூலும் விதி, மின் இருமுனை & காஸ் விதியின் பயன்பாடுகள் (2 & 8-மதிப்பெண் குறிப்புகள்)', marks: '8 Marks' },
      { unit: 'Unit 2: Current Electricity', en: 'Kirchhoff Laws, Wheatstone Bridge Condition & Meter Bridge (8-Mark Working)', ta: 'கிர்காஃப் விதிகள், வீட்ஸ்டோன் சமனச்சுற்று & மீட்டர் சமனச்சுற்று (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 3: Chemical Kinetics', en: 'Integrated Rate Equation for First Order Reactions and Arrhenius Equation (8-Mark Proof)', ta: 'முதல் வகை வினைகளின் தொகைப்படுத்தப்பட்ட சமன்பாடு & அர்ஹீனியஸ் சமன்பாடு', marks: '8 Marks' },
      { unit: 'Unit 4: Applications of Matrices', en: 'Rank of a Matrix, Gauss Elimination and Inverse Matrix Derivations (12-Mark Master Essay)', ta: 'அணியின் தரம், காஸ் நீக்கல் முறை & நேர்மாறு அணி வருவித்தல் (12-மதிப்பெண் முதன்மைக் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Wave Optics & Interference', en: 'Young Double Slit Experiment, Fringe Width Derivation & Diffraction (12-Mark Master Essay)', ta: 'யங் இரட்டைப் பிளவு சோதனை, பட்டை அகலம் வருவித்தல் & விளிம்பு விளைவு (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  '12th_commerce': {
    en: '12th Standard - Commerce, Accountancy & Economics',
    ta: '12-ஆம் வகுப்பு - வணிகவியல், கணக்குப்பதிவியல் & பொருளியல்',
    topics: [
      { unit: 'Unit 1: Principles of Management', en: 'Taylor Scientific Management & Fayol 14 Principles (2-Mark Definitions)', ta: 'டெய்லரின் அறிவியல் மேலாண்மை & ஃபேயாலின் 14 கோட்பாடுகள் (2-மதிப்பெண் வரையறை)', marks: '2 Marks' },
      { unit: 'Unit 2: Financial Markets', en: 'Capital Market vs Money Market Instruments and Functions of SEBI (8-Mark Structured Answer)', ta: 'மூலதனச் சந்தை vs பணச் சந்தை & செபியின் (SEBI) முக்கிய பணிகள் (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 3: Partnership Accounts', en: 'Admission of a Partner, Revaluation of Assets & Goodwill Treatment (8-Mark Working)', ta: 'கூட்டாளி சேர்ப்பு, சொத்துக்கள் மறுமதிப்பீடு & நற்பெயர் சரிக்கட்டுதல் (8-மதிப்பெண் கணக்கு)', marks: '8 Marks' },
      { unit: 'Unit 4: National Income Accounting', en: 'Methods of Calculating National Income and Difficulties in Measurement (12-Mark Master Essay)', ta: 'தேசிய வருமானத்தை கணக்கிடும் முறைகள் & அளவிடுவதில் உள்ள சிக்கல்கள் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Company Accounts', en: 'Issue of Shares at Par, Premium & Forfeiture with Journal Entries (12-Mark Master Essay)', ta: 'பங்குகள் வெளியீடு, முனைமம் & பங்கு பறிமுதல் குறிப்பேட்டுப் பதிவுகள் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'be_cse': {
    en: 'B.E. Computer Science & Engineering (CSE)',
    ta: 'B.E. கணினி அறிவியல் & பொறியியல் (CSE)',
    topics: [
      { unit: 'Unit 1: Data Structures', en: 'Asymptotic Analysis & Big-O Notation (2-Mark Definitions & Core Concepts)', ta: 'அசிம்ப்டோடிக் பகுப்பாய்வு & Big-O குறியீடு (2-மதிப்பெண் வரையறைகள்)', marks: '2 Marks' },
      { unit: 'Unit 2: Tree Architectures', en: 'AVL Tree Self-Balancing Rotations and B+ Tree Indexing (8-Mark Structured Answer)', ta: 'AVL மர சுழற்சிகள் மற்றும் B+ ட்ரீ குறியீட்டு கட்டமைப்பு (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 3: Operating Systems', en: 'Virtual Memory, Multi-Level Paging & Page Replacement Algorithms (8-Mark Mechanism)', ta: 'விர்ச்சுவல் நினைவகம் & பக்க மாற்ற அல்காரிதங்கள் (8-மதிப்பெண் கட்டமைப்பு)', marks: '8 Marks' },
      { unit: 'Unit 4: Database Systems', en: 'ACID Properties, Multi-Granular Concurrency Control & 2PL (12-Mark Master Essay)', ta: 'ACID பண்புகள், டிரான்சாக்ஷன் ஒத்திசைவு & 2PL புரோட்டோகால் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Algorithm Design', en: 'Dynamic Programming vs Greedy: Knapsack & Dijkstra Shortest Path (12-Mark Master Essay)', ta: 'டைனமிக் புரோகிராமிங் vs கிரீடி வழிமுறை: நாப்சேக் & டைக்ஸ்ட்ரா (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'be_it': {
    en: 'B.Tech Information Technology (IT)',
    ta: 'B.Tech தகவல் தொழில்நுட்பம் (IT)',
    topics: [
      { unit: 'Unit 1: Web Technologies', en: 'RESTful API Architecture, HTTP Status Codes & JWT Auth (2-Mark Definitions)', ta: 'RESTful API கட்டமைப்பு, HTTP குறியீடுகள் & JWT அங்கீகாரம் (2-மதிப்பெண் வரையறை)', marks: '2 Marks' },
      { unit: 'Unit 2: Computer Networks', en: 'TCP 3-Way Handshake, Flow Control & Congestion Avoidance (8-Mark Mechanism)', ta: 'TCP 3-வழி இணைப்பு, ஃப்ளோ கட்டுப்பாடு & நெரிசல் தவிர்ப்பு (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 3: Software Engineering', en: 'Agile Scrum Methodology, Sprint Cycles & CI/CD Pipelines (8-Mark Structured Answer)', ta: 'அஜைல் ஸ்க்ரம் வழிமுறை, ஸ்பிரிண்ட் & CI/CD பைப்லைன் (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 4: Cloud Computing', en: 'Virtualization Architecture, Hypervisors & AWS Core Services (12-Mark Master Essay)', ta: 'விர்ச்சுவலைசேஷன் கட்டமைப்பு, ஹைப்பர்வைசர்கள் & கிளவுட் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Network Security', en: 'RSA Public-Key Cryptography, AES Encryption & SHA-256 Hashing (12-Mark Master Essay)', ta: 'RSA கிரிப்டோகிராபி, AES குறியாக்கம் & SHA-256 ஹாஷிங் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'be_aids': {
    en: 'B.Tech Artificial Intelligence & Data Science (AI & DS)',
    ta: 'B.Tech செயற்கை நுண்ணறிவு & தரவு அறிவியல் (AI & DS)',
    topics: [
      { unit: 'Unit 1: AI Search Strategies', en: 'A* Search, Heuristic Admissibility & Alpha-Beta Pruning (2 & 8-Mark Proofs)', ta: 'A* தேடல் முறை, ஹியூரிஸ்டிக் ஏற்புடைமை & ஆல்பா-பீட்டா கத்தரிப்பு (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 2: Supervised Learning', en: 'Gradient Descent Optimization, Linear & Logistic Regression (8-Mark Derivation)', ta: 'கிரேடியன்ட் இறங்கு முறை, லீனியர் & லாஜிஸ்டிக் பின்னடைவு (8-மதிப்பெண் கணக்கு)', marks: '8 Marks' },
      { unit: 'Unit 3: Deep Neural Networks', en: 'Backpropagation Algorithm, Activation Functions & Dropout (8-Mark Architecture)', ta: 'பின்புற பரவல் அல்காரிதம், ஆக்டிவேஷன் & டிராப்அவுட் (8-மதிப்பெண் கட்டமைப்பு)', marks: '8 Marks' },
      { unit: 'Unit 4: Natural Language Processing', en: 'Transformer Architecture, Self-Attention Mechanism & BERT (12-Mark Master Essay)', ta: 'டிரான்ஸ்பார்மர் கட்டமைப்பு, சுய-கவனம் & BERT மொழி மாதிரி (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Big Data & Spark', en: 'MapReduce Distributed Engine, Resilient Distributed Datasets (12-Mark Master Essay)', ta: 'மேப்ரெடியூஸ் விநியோகிக்கப்பட்ட கட்டமைப்பு & ஸ்பார்க் RDD (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'be_ece': {
    en: 'B.E. Electronics & Communication Engineering (ECE)',
    ta: 'B.E. மின்னணுவியல் & தொடர்பியல் பொறியியல் (ECE)',
    topics: [
      { unit: 'Unit 1: Semiconductor Devices', en: 'PN Junction Diode, Zener Breakdown & MOSFET Operation (2-Mark Definitions)', ta: 'PN சந்தி டையோடு, ஜீனர் முறிவு & MOSFET செயல்முறை (2-மதிப்பெண் வரையறை)', marks: '2 Marks' },
      { unit: 'Unit 2: Signals & Systems', en: 'Fourier Transform, Convolution Integral & Stability Criteria (8-Mark Mathematical Derivation)', ta: 'ஃபூரியர் உருமாற்றம், கன்வல்யூஷன் & நிலைப்புத்தன்மை (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 3: Digital Signal Processing', en: 'Radix-2 FFT Butterfly Algorithms and IIR/FIR Filter Design (8-Mark Structured Answer)', ta: 'ரேடிக்ஸ்-2 FFT பட்டர்பிளை அல்காரிதம் & டிஜிட்டல் ஃபில்டர்கள் (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 4: Analog & Digital Comm.', en: 'Quadrature Phase Shift Keying (QPSK) & Constellation Mapping (12-Mark Master Essay)', ta: 'QPSK பண்பேற்றம் & சிக்னல் வரைபடம் (12-மதிப்பெண் முதன்மைக் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: VLSI Design & CMOS', en: 'CMOS Inverter Transfer Characteristics & Stick Diagrams (12-Mark Master Essay)', ta: 'CMOS இன்வெர்ட்டர் சிறப்பியல்பு & ஸ்டிக் வரைபடங்கள் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'be_eee': {
    en: 'B.E. Electrical & Electronics Engineering (EEE)',
    ta: 'B.E. மின் & மின்னணுப் பொறியியல் (EEE)',
    topics: [
      { unit: 'Unit 1: Electric Circuits', en: 'Thevenin, Norton & Maximum Power Transfer Theorems (2 & 8-Mark Solved Problems)', ta: 'தெவனினின் தேற்றம், நார்ட்டன் & உச்ச சக்தி பரிமாற்ற தேற்றம் (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 2: Electrical Machines', en: 'Transformer Equivalent Circuit, Copper & Iron Losses Testing (8-Mark Mechanism)', ta: 'மின்மாற்றியின் சமான மின்சுற்று & இழப்பு சோதனைகள் (8-மதிப்பெண் கட்டமைப்பு)', marks: '8 Marks' },
      { unit: 'Unit 3: Power Electronics', en: 'SCR Working Characteristics, Buck-Boost Chopper Operations (8-Mark Structured Answer)', ta: 'SCR செயல்பாடு & பக்-பூஸ்ட் சாப்பர் சுற்றுகள் (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 4: Power Systems Analysis', en: 'Newton-Raphson Load Flow Analysis & Bus Admittance Matrix (12-Mark Master Essay)', ta: 'நியூட்டன்-ராப்சன் சுமை ஓட்ட பகுப்பாய்வு (12-மதிப்பெண் முதன்மைக் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Control Systems', en: 'Root Locus Construction & Bode Plot Phase/Gain Margins (12-Mark Master Essay)', ta: 'ரூட் லோகஸ் வரைபடம் & போட் பிளாட் விளிம்பு பகுப்பாய்வு (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'be_mech': {
    en: 'B.E. Mechanical Engineering',
    ta: 'B.E. இயந்திரப் பொறியியல் (Mechanical)',
    topics: [
      { unit: 'Unit 1: Engineering Thermodynamics', en: 'First & Second Laws, Carnot Engine Thermal Efficiency (2-Mark Definitions)', ta: 'முதல் மற்றும் இரண்டாம் விதிகள், கார்னோ சுழற்சி செயல்திறன் (2-மதிப்பெண் வரையறை)', marks: '2 Marks' },
      { unit: 'Unit 2: Fluid Mechanics & Machinery', en: 'Bernoulli Equation, Boundary Layer Separation & Pelton Turbine (8-Mark Derivation)', ta: 'பெர்னோலி சமன்பாடு, எல்லை அடுக்கு & பெல்டன் டர்பைன் (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 3: Manufacturing Technology', en: 'Orthogonal Metal Cutting, Merchant Circle Force Diagram (8-Mark Working)', ta: 'உலோக வெட்டுதல் கொள்கைகள் & மெர்ச்சன்ட் வட்ட விசை வரைபடம் (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 4: Design of Machine Elements', en: 'Fatigue Failure, Soderberg & Goodman Lines for Shaft Design (12-Mark Master Essay)', ta: 'சோர்வு முறிவு, சோடர்பெர்க் & குட்மேன் வரைபட வடிவமைப்பு (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Heat & Mass Transfer', en: 'One-Dimensional Heat Conduction with Internal Heat Generation (12-Mark Master Essay)', ta: 'ஒரு பரிமாண வெப்பக் கடத்தல் சமன்பாடு & வெப்பப் பரிமாற்றி (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'be_civil': {
    en: 'B.E. Civil Engineering',
    ta: 'B.E. கட்டடப் பொறியியல் (Civil)',
    topics: [
      { unit: 'Unit 1: Strength of Materials', en: 'Shear Force and Bending Moment Diagrams for Simply Supported Beams (8-Mark Derivation)', ta: 'வெட்டு விசை மற்றும் வளைவுத் திருப்புத்திறன் வரைபடங்கள் (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 2: Structural Analysis', en: 'Moment Distribution Method and Slope Deflection Equations (8-Mark Working)', ta: 'திருப்புத்திறன் பகிர்வு முறை & சாய்வு விலகல் சமன்பாடுகள் (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 3: Soil Mechanics', en: 'Terzaghi One-Dimensional Consolidation Theory & Direct Shear Test (8-Mark Mechanism)', ta: 'டெர்சாகி ஒரு பரிமாண ஒருங்கிணைப்பு கோட்பாடு (8-மதிப்பெண் கட்டமைப்பு)', marks: '8 Marks' },
      { unit: 'Unit 4: Reinforced Concrete Design', en: 'Design of Singly & Doubly Reinforced Rectangular Beams (12-Mark Master Essay)', ta: 'ஒற்றை மற்றும் இரட்டை வலுவூட்டப்பட்ட செவ்வக உத்திர வடிவமைப்பு (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Environmental Engineering', en: 'Activated Sludge Process for Wastewater Treatment & BOD Kinetics (12-Mark Master Essay)', ta: 'கழிவுநீர் சுத்திகரிப்பு & உயிரியல் ஆக்ஸிஜன் தேவை (BOD) (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'bsc_maths': {
    en: 'B.Sc. Mathematics',
    ta: 'B.Sc. கணிதவியல்',
    topics: [
      { unit: 'Unit 1: Real Analysis', en: 'Cauchy Sequences, Metric Spaces & Heine-Borel Theorem (2 & 8-Mark Proofs)', ta: 'கோஷி தொடர்வரிசைகள், மெட்ரிக் வெளிகள் & ஹெய்னே-போரல் தேற்றம் (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 2: Abstract Algebra', en: 'Normal Subgroups, Lagrange Theorem & First Isomorphism Theorem (8-Mark Proof)', ta: 'இயல்நிலை உட்குழுக்கள், லாக்ராஞ்சி தேற்றம் & சமஉருவமைவு (8-மதிப்பெண் தேற்றம்)', marks: '8 Marks' },
      { unit: 'Unit 3: Differential Equations', en: 'Second Order Linear ODE with Variable Coefficients & Frobenius Method (8-Mark Working)', ta: 'மாறும் கெழுக்கள் கொண்ட இரண்டாம் நிலை வகைக்கெழு சமன்பாடு (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 4: Complex Analysis', en: 'Cauchy Integral Formula, Residue Theorem & Contour Integration (12-Mark Master Essay)', ta: 'கோஷி தொகையீட்டு சூத்திரம் & எச்ச தேற்றம் வழியே தொகையீடு (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Operations Research', en: 'Simplex Method for Linear Programming & Dual Simplex Algorithm (12-Mark Master Essay)', ta: 'லீனியர் புரோகிராமிங் சிம்ப்ளக்ஸ் முறை & இருமை சிம்ப்ளக்ஸ் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'bcom': {
    en: 'B.Com / Accounting & Corporate Finance',
    ta: 'B.Com / கணக்கியல் & பெருநிறுவன நிதி',
    topics: [
      { unit: 'Unit 1: Financial Accounting', en: 'Bank Reconciliation Statement & Depreciation Accounting (2-Mark Definitions)', ta: 'வங்கிச் சரி கட்டும் பட்டியல் & தேய்மானக் கணக்கியல் (2-மதிப்பெண் வரையறைகள்)', marks: '2 Marks' },
      { unit: 'Unit 2: Corporate Accounting', en: 'Amalgamation, Absorption and External Reconstruction of Companies (8-Mark Working)', ta: 'நிறுவனங்களின் இணைத்தல், உட்கவர்தல் & மறுசீரமைப்பு (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 3: Cost Accounting', en: 'Marginal Costing, Break-Even Charts & PV Ratio Optimization (8-Mark Structured Answer)', ta: 'இறுதிநிலை அடக்கவிலை & பிரேக்-ஈவன் வரைபடப் பகுப்பாய்வு (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 4: Direct Taxation', en: 'Assessment of Individual Income, Deductions u/s 80C to 80U (12-Mark Master Essay)', ta: 'தனிநபர் வருமான வரி மதிப்பீடு & பிரிவு 80C முதல் 80U கழிவுகள் (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Auditing Standards', en: 'Internal Control, Vouching of Cash Transactions & Audit Report (12-Mark Master Essay)', ta: 'உள்தணிக்கை கட்டுப்பாடு, சான்றாய்வு & தணிக்கையாளர் அறிக்கை (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'medical_neet': {
    en: 'MBBS / NEET Medical Sciences',
    ta: 'MBBS / NEET மருத்துவ அறிவியல்',
    topics: [
      { unit: 'Unit 1: Human Physiology', en: 'Cardiac Cycle, ECG Waveforms & Cardiac Output Regulation (2 & 8-Mark High-Yield)', ta: 'இதய சுழற்சி, ECG அலைவடிவங்கள் & இதய வெளியீடு ஒழுங்குமுறை (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 2: Cell Biology & Genetics', en: 'Mendelian Dihybrid Cross, Chromosomal Aberrations & DNA Replication (8-Mark Mechanism)', ta: 'மெண்டலின் இருபண்புக் கலப்பு & DNA இரட்டிப்பாதல் வழிமுறை (8-மதிப்பெண் விடை)', marks: '8 Marks' },
      { unit: 'Unit 3: Organic Biochemistry', en: 'Glycolysis, Krebs (TCA) Cycle & Oxidative Phosphorylation Yield (8-Mark Energetics)', ta: 'கிளைக்காலிசிஸ், கிரெப்ஸ் சுழற்சி & ATP உற்பத்தி சமன்பாடு (8-மதிப்பெண் தீர்வு)', marks: '8 Marks' },
      { unit: 'Unit 4: Human Reproduction', en: 'Spermatogenesis vs Oogenesis, Hormonal Feedback & Embryonic Layers (12-Mark Master Essay)', ta: 'விந்தணுவாக்கம் vs அண்ட அணுவாக்கம் & ஹார்மோன் கட்டுப்பாடு (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Immunology & Diseases', en: 'Cell-Mediated vs Humoral Immunity, Antibody (IgG/IgM) Structure (12-Mark Master Essay)', ta: 'செல் வழி vs திரவ வழி நோய் எதிர்ப்பு & ஆன்டிபாடி கட்டமைப்பு (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
    ]
  },
  'tnpsc_group': {
    en: 'TNPSC Group 1, 2, 4 (General Studies & Tamil)',
    ta: 'TNPSC குரூப் 1, 2, 4 (பொது அறிவு & பொதுத் தமிழ்)',
    topics: [
      { unit: 'Unit 1: Indian Polity & Constitution', en: 'Preamble, Fundamental Rights (Articles 14-32) & Directive Principles (8-Mark Notes)', ta: 'முகப்புரை, அடிப்படை உரிமைகள் (சரத்து 14-32) & அரசு வழிகாட்டு நெறிமுறைகள்', marks: '8 Marks' },
      { unit: 'Unit 2: History & Culture of Tamil Nadu', en: 'Sangam Literature, Temple Architecture & Self-Respect Movement (8-Mark Structured Answer)', ta: 'சங்க இலக்கியம், திராவிட கோயில் கட்டடக் கலை & சுயமரியாதை இயக்கம்', marks: '8 Marks' },
      { unit: 'Unit 3: Indian National Movement', en: '1857 Sepoy Mutiny, Non-Cooperation Movement & Quit India Phase (8-Mark High-Yield)', ta: '1857 பெரும் புரட்சி, ஒத்துழையாமை இயக்கம் & வெள்ளையனே வெளியேறு இயக்கம்', marks: '8 Marks' },
      { unit: 'Unit 4: Development Administration', en: 'Social Welfare Schemes of Tamil Nadu Government & E-Governance (12-Mark Master Essay)', ta: 'தமிழ்நாடு அரசின் சமூக நலத்திட்டங்கள் & மின்னாளுகை (E-Governance) (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
      { unit: 'Unit 5: Aptitude & Mental Ability', en: 'LCM & HCF, Ratio & Proportion, Compound Interest and Time & Work (12-Mark Master Essay)', ta: 'மீ.சி.ம & மீ.பொ.வ, விகிதம், கூட்டு வட்டி & காலம் மற்றும் வேலை (12-மதிப்பெண் கட்டுரை)', marks: '12 Marks' },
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
      const val = parseInt(localStorage.getItem('edumind_daily_goal_target') || '2', 10);
      return Number.isFinite(val) && val > 0 ? val : 2;
    } catch {
      return 2;
    }
  });

  // User's Department chosen when entering the app (strictly filtered, zero hardcoded CSE defaults)
  const [selectedDeptKey, setSelectedDeptKey] = useState<string | null>(() => {
    try {
      const directKey = localStorage.getItem('edumind_selected_curriculum');
      if (directKey && CURRICULUM_RECOMMENDATIONS[directKey]) {
        return directKey;
      }
      const stored = localStorage.getItem('edumind_user_dept') || localStorage.getItem('edumind_user_course');
      if (stored) {
        const norm = stored.toLowerCase();
        for (const k of Object.keys(CURRICULUM_RECOMMENDATIONS)) {
          if (norm === k.toLowerCase()) return k;
        }
        for (const k of Object.keys(CURRICULUM_RECOMMENDATIONS)) {
          if (norm.includes(k.toLowerCase()) || k.toLowerCase().includes(norm)) return k;
        }
        if (norm.includes('cse') || norm.includes('computer science')) return 'be_cse';
        if (norm.includes('it') || norm.includes('information tech')) return 'be_it';
        if (norm.includes('ai') || norm.includes('data science') || norm.includes('machine learning')) return 'be_aids';
        if (norm.includes('ece') || norm.includes('electronics & comm') || norm.includes('electronics and comm')) return 'be_ece';
        if (norm.includes('eee') || norm.includes('electrical')) return 'be_eee';
        if (norm.includes('mech')) return 'be_mech';
        if (norm.includes('civil')) return 'be_civil';
        if (norm.includes('bsc') || norm.includes('b.sc') || (norm.includes('math') && norm.includes('bsc'))) return 'bsc_maths';
        if (norm.includes('bcom') || norm.includes('b.com') || norm.includes('commerce')) return 'bcom';
        if (norm.includes('neet') || norm.includes('mbbs') || norm.includes('medical')) return 'medical_neet';
        if (norm.includes('tnpsc') || norm.includes('govt')) return 'tnpsc_group';
        if (norm.includes('10th') || norm.includes('sslc') || norm.includes('class 10') || norm.includes('school-6-10')) return '10th_std';
        if (norm.includes('12th') || norm.includes('11th') || norm.includes('school-11-12')) {
          if (norm.includes('commerce') || norm.includes('arts')) return '12th_commerce';
          return '12th_science';
        }
      }
      return null;
    } catch {
      return null;
    }
  });

  const [isChangingDept, setIsChangingDept] = useState(false);

  const handleSelectDept = (deptKey: string) => {
    setSelectedDeptKey(deptKey);
    setIsChangingDept(false);
    try {
      if (CURRICULUM_RECOMMENDATIONS[deptKey]) {
        localStorage.setItem('edumind_user_dept', CURRICULUM_RECOMMENDATIONS[deptKey].en);
        localStorage.setItem('edumind_selected_curriculum', deptKey);
      }
    } catch {}
  };

  const activeCurriculum = selectedDeptKey ? CURRICULUM_RECOMMENDATIONS[selectedDeptKey] || null : null;

  // Study Reminder Notification State
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('edumind_study_reminder_enabled') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleReminder = () => {
    const nextVal = !reminderEnabled;
    setReminderEnabled(nextVal);
    try {
      localStorage.setItem('edumind_study_reminder_enabled', String(nextVal));
    } catch {}
  };

  // Completed Tasks for today
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem('edumind_completed_tasks_today');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object') return parsed;
      }
      return {};
    } catch {
      return {};
    }
  });

  const safeCompletedTasks = (completedTasks && typeof completedTasks === 'object') ? completedTasks : {};

  // Study time spent today (in seconds)
  const [studySecondsToday, setStudySecondsToday] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('edumind_study_seconds_today');
      const val = stored ? parseInt(stored, 10) : 0;
      return Number.isFinite(val) && val >= 0 ? val : 0;
    } catch {
      return 0;
    }
  });

  // Active Timer State
  const [activeTimerTask, setActiveTimerTask] = useState<string | null>(null);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [celebrationTaskId, setCelebrationTaskId] = useState<string | null>(null);

  // Timer countdown ticker
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && timerSecondsLeft > 0) {
      interval = setInterval(() => {
        setTimerSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
        setStudySecondsToday((prev) => {
          const next = prev + 1;
          try {
            localStorage.setItem('edumind_study_seconds_today', String(next));
          } catch {}
          return next;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerSecondsLeft]);

  const handleStartTimer = (taskId: string, durationMinutes: number) => {
    if (activeTimerTask === taskId) {
      setIsTimerRunning((prev) => !prev);
    } else {
      setActiveTimerTask(taskId);
      setTimerSecondsLeft(durationMinutes * 60);
      setIsTimerRunning(true);
    }
  };

  const handleResetTimer = (durationMinutes: number) => {
    setIsTimerRunning(false);
    setTimerSecondsLeft(durationMinutes * 60);
  };

  const handleToggleTaskComplete = (taskId: string) => {
    const isNowDone = !completedTasks[taskId];
    const updated = { ...completedTasks, [taskId]: isNowDone };
    setCompletedTasks(updated);
    try {
      localStorage.setItem('edumind_completed_tasks_today', JSON.stringify(updated));
    } catch {}

    if (isNowDone) {
      setCelebrationTaskId(taskId);
      setTimeout(() => setCelebrationTaskId(null), 3500);
    }
  };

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

      {/* ── SECTION 2: WHAT TO STUDY NEXT (TASK-BASED WITH TIMERS & STRICT USER DEPT) ── */}
      <section className="rounded-3xl p-6 sm:p-8 bg-white border-2 border-indigo-200/90 shadow-lg space-y-6">
        {/* Header: User's Enrolled Department/Class ONLY (Zero Dropdowns) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Compass className="h-6 w-6 text-indigo-700" />
              <h2 className="text-xl sm:text-2xl font-black text-[#2A164D]">
                {language === 'ta' ? 'அடுத்து என்ன படிக்க வேண்டும்?' : 'What to Study Next'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-stone-600 font-medium max-w-2xl">
              {language === 'ta'
                ? 'உங்கள் பாடத்திட்டத்திற்கான நேரலை பணிகளைத் தொடங்கி, டைமர் வைத்து படியுங்கள்.'
                : 'Task-based study plan with timers based on your enrolled syllabus.'}
            </p>
          </div>

          {/* Active Department Badge & Change Button */}
          {activeCurriculum ? (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-950 shadow-2xs shrink-0">
                <Award className="h-4 w-4 text-indigo-600" />
                <span>{language === 'ta' ? activeCurriculum.ta : activeCurriculum.en}</span>
              </div>
              <button
                type="button"
                onClick={() => setIsChangingDept(!isChangingDept)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline px-2 py-1 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                {language === 'ta' ? 'மாற்று' : 'Change'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 shadow-2xs">
              <GraduationCap className="h-4 w-4 text-amber-600" />
              <span>{language === 'ta' ? 'துறை தேர்ந்தெடுக்கப்படவில்லை' : 'No Department Selected'}</span>
            </div>
          )}
        </div>

        {/* In-place Department Selector */}
        {(isChangingDept || !activeCurriculum) && (
          <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                <span>{language === 'ta' ? 'உங்கள் துறை அல்லது வகுப்பைத் தேர்வு செய்க:' : 'Choose Your Department or Class:'}</span>
              </h3>
              {activeCurriculum && (
                <button
                  type="button"
                  onClick={() => setIsChangingDept(false)}
                  className="text-xs text-stone-500 hover:text-stone-800 font-semibold cursor-pointer"
                >
                  ✕ {language === 'ta' ? 'மூடு' : 'Close'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
              {Object.entries(CURRICULUM_RECOMMENDATIONS).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectDept(key)}
                  className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                    selectedDeptKey === key
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                      : 'bg-white hover:bg-indigo-100 text-slate-800 border-indigo-100'
                  }`}
                >
                  <p className="font-bold">{language === 'ta' ? item.ta : item.en}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* If no department is selected, show helpful prompt */}
        {!activeCurriculum ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-stone-50 border border-dashed border-stone-300 space-y-3">
            <GraduationCap className="h-10 w-10 mx-auto text-indigo-500 opacity-80" />
            <h3 className="text-base font-bold text-slate-800">
              {language === 'ta' ? 'மேலே உள்ள பட்டியலில் உங்கள் துறையைத் தேர்ந்தெடுக்கவும்' : 'Please select your department from above'}
            </h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              {language === 'ta'
                ? 'துறையைத் தேர்ந்தெடுத்தவுடன், அதற்கான தினசரி படிப்புத் திட்டம் மற்றும் டைமர்கள் தானாக உருவாக்கப்படும்.'
                : 'Once selected, customized daily study tasks and timers for your specific curriculum will be generated.'}
            </p>
          </div>
        ) : (
          <>
            {/* Daily Study Progress & Reminder Toggle Strip */}
            <div className="grid gap-4 sm:grid-cols-3 p-4 rounded-2xl bg-gradient-to-r from-indigo-50/70 via-teal-50/60 to-purple-50/70 border border-indigo-100">
              {/* Progress Completion % */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-indigo-950">
                  <span className="flex items-center gap-1">
                    <Target className="h-3.5 w-3.5 text-indigo-600" />
                    {language === 'ta' ? 'இன்றைய பணி நிறைவு:' : "Today's Task Completion:"}
                  </span>
                  <span className="text-indigo-700 font-extrabold">
                    {Math.round(
                      ((activeCurriculum?.topics || []).filter((_, idx) => !!safeCompletedTasks[`task_${idx}`]).length /
                        ((activeCurriculum?.topics || []).length || 1)) *
                        100
                    )}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-indigo-600 transition-all duration-500"
                    style={{
                      width: `${Math.round(
                        ((activeCurriculum?.topics || []).filter((_, idx) => !!safeCompletedTasks[`task_${idx}`]).length /
                          ((activeCurriculum?.topics || []).length || 1)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Time Studied Today */}
              <div className="flex items-center gap-2.5 sm:justify-center border-t sm:border-t-0 sm:border-l border-stone-200/80 pt-2 sm:pt-0 sm:pl-4">
                <Clock className="h-5 w-5 text-teal-600 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wide">
                    {language === 'ta' ? 'இன்று படித்த நேரம்' : 'Study Time Today'}
                  </p>
                  <p className="text-sm font-black text-slate-800">
                    {Math.floor(studySecondsToday / 60)} {language === 'ta' ? 'நிமிடங்கள்' : 'Minutes'}
                    {studySecondsToday % 60 > 0 && ` ${studySecondsToday % 60}s`}
                  </p>
                </div>
              </div>

              {/* Study Reminder Notification Switch */}
              <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 sm:border-l border-stone-200/80 pt-2 sm:pt-0 sm:pl-4">
                <div className="text-left sm:text-right">
                  <p className="text-[11px] font-bold text-stone-700 flex items-center gap-1 sm:justify-end">
                    {reminderEnabled ? (
                      <Bell className="h-3.5 w-3.5 text-emerald-600 animate-bounce" />
                    ) : (
                      <BellOff className="h-3.5 w-3.5 text-stone-400" />
                    )}
                    <span>{language === 'ta' ? 'படிப்பு நினைவூட்டல்' : 'Daily Reminder'}</span>
                  </p>
                  <p className="text-[10px] text-stone-500">
                    {reminderEnabled
                      ? (language === 'ta' ? 'மாலை 6:00 மணி • ஆன்' : 'Daily 6:00 PM • Active')
                      : (language === 'ta' ? 'ஆஃப் செய்யப்பட்டுள்ளது' : 'Disabled')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleReminder}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus:outline-hidden ${
                    reminderEnabled ? 'bg-teal-600' : 'bg-stone-300'
                  }`}
                  title={language === 'ta' ? 'நினைவூட்டலை மாற்று' : 'Toggle reminder'}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      reminderEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Task-based Study Units with Live Countdown Timers */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pt-1">
              {(activeCurriculum?.topics || []).map((tItem, idx) => {
                const taskId = `task_${idx}`;
                const isCompleted = !!safeCompletedTasks[taskId];
                const duration = tItem.marks.includes('12') ? 35 : tItem.marks.includes('8') ? 25 : 15;
                const isThisTimerActive = activeTimerTask === taskId;
                const isCelebrating = celebrationTaskId === taskId;

                const secondsRemaining = isThisTimerActive ? timerSecondsLeft : duration * 60;
                const mins = Math.floor(secondsRemaining / 60);
                const secs = secondsRemaining % 60;
                const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

                return (
                  <div
                    key={taskId}
                    className={`p-5 rounded-2xl border flex flex-col justify-between transition-all group shadow-xs relative overflow-hidden ${
                      isCompleted
                        ? 'bg-emerald-50/80 border-emerald-300 shadow-emerald-500/10'
                        : isThisTimerActive && isTimerRunning
                        ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-300'
                        : 'bg-white border-indigo-200 hover:border-indigo-400'
                    }`}
                  >
                    {/* Confetti & Star Celebration Splash */}
                    {isCelebrating && (
                      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-emerald-950/80 backdrop-blur-xs text-white p-4 text-center animate-in zoom-in-95 duration-200">
                        <span className="text-3xl animate-bounce">🎉 ⭐ 🏆</span>
                        <p className="text-sm font-black mt-1">
                          {language === 'ta' ? 'பணி முடிந்தது! +50 XP' : 'Task Completed! +50 XP'}
                        </p>
                        <p className="text-[10px] text-emerald-200 mt-0.5">
                          {language === 'ta' ? 'அருமை! அடுத்த பாடத்தைத் தொடங்குங்கள்.' : 'Awesome! Keep your study streak going.'}
                        </p>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-2xs">
                          {tItem.unit.split(':')[0] || `Unit ${idx + 1}`} • {tItem.marks}
                        </span>
                        <span className="text-[11px] font-bold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Clock className="h-3 w-3 text-stone-500" />
                          {duration} {language === 'ta' ? 'நிமி' : 'mins'}
                        </span>
                      </div>

                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                        {tItem.unit}
                      </p>

                      <h3
                        className={`text-sm font-bold leading-snug transition-colors ${
                          isCompleted ? 'text-emerald-950 line-through opacity-85' : 'text-[#1F2347]'
                        }`}
                      >
                        {language === 'ta' ? tItem.ta : tItem.en}
                      </h3>
                    </div>

                    {/* Task Actions: Timer Controls & Mark as Done */}
                    <div className="pt-4 border-t border-indigo-100/80 mt-3 space-y-3">
                      {/* Timer Display & Start Button */}
                      <div className="flex items-center justify-between bg-stone-50 p-2 rounded-xl border border-stone-200">
                        <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-800">
                          <Clock className="h-3.5 w-3.5 text-indigo-600" />
                          <span>{formattedTime}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleStartTimer(taskId, duration)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-2xs ${
                              isThisTimerActive && isTimerRunning
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            }`}
                          >
                            {isThisTimerActive && isTimerRunning ? (
                              <>
                                <Pause className="h-3 w-3" />
                                <span>{language === 'ta' ? 'நிறுத்து' : 'Pause'}</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3 fill-white" />
                                <span>{language === 'ta' ? 'தொடங்கு' : 'Start'}</span>
                              </>
                            )}
                          </button>

                          {isThisTimerActive && (
                            <button
                              type="button"
                              onClick={() => handleResetTimer(duration)}
                              className="p-1 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 transition-colors cursor-pointer"
                              title="Reset Timer"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Mark as Done / Tick Button & Study Link */}
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleTaskComplete(taskId)}
                          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                            isCompleted
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{isCompleted ? (language === 'ta' ? 'முடிந்தது ✓' : 'Done ✓') : (language === 'ta' ? 'முடிந்தது எனக் குறிக்க' : 'Mark as Done')}</span>
                        </button>

                        <a
                          href="#/study"
                          className="p-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-colors shrink-0"
                          title={language === 'ta' ? 'நோட்ஸ் படிக்க' : 'Open Study Notes'}
                        >
                          <BookOpen className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Gamified Level & XP Section */}
      <section className="rounded-3xl relative overflow-hidden p-6 sm:p-10 bg-white border-2 border-amber-200/90 shadow-lg">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-200/50 dark:bg-slate-700/30 blur-3xl" aria-hidden />
        <div className="relative grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex flex-col items-center gap-3">
            <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-orange-300 to-rose-300 p-1.5 shadow-lift">
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-stone-600 dark:text-slate-400">{t('levelLabel')}</span>
                <span className="text-4xl font-black text-[#2A164D]">{level.level}</span>
              </div>
            </div>
            <Chip tone="amber">
              <Crown className="h-3.5 w-3.5" aria-hidden />
              {t(rankKey(level.level))}
            </Chip>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-extrabold text-[#1F2347]">
                {t('xpLabel')}: {xp}
              </p>
              <p className="text-sm font-extrabold text-teal-900 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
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
