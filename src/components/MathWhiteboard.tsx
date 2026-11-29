import React, { useState, useEffect, useRef, useCallback } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {
  CheckCircle,
  HelpCircle,
  RefreshCw,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Gauge,
  Check
} from 'lucide-react';
import {
  reExplainStep,
  prefetchTeacherAudio,
  type MathSolveResponse,
  type MathSolveStep
} from '@/lib/geminiApi';
import { teacherAudio } from '@/lib/teacherAudio';
import { cleanTeacherSpeechForClassroom } from '@/lib/speech';
import { TeacherCharacter } from './TeacherCharacter';

interface MathWhiteboardProps {
  lesson: MathSolveResponse;
  onUnderstood?: () => void;
  language?: string;
}

/**
 * Safely renders LaTeX and math formulas with KaTeX, preserving Tamil and English text.
 */
export function RenderMathText({ text, className = '' }: { text: any; className?: string }) {
  if (!text) return null;

  const raw = typeof text === 'string'
    ? text
    : typeof text === 'object' && text !== null
    ? (text.board || text.finalAnswer || text.value || text.formula || JSON.stringify(text))
    : String(text || '');

  if (!raw.trim()) return null;

  // 1. Auto-format common fraction syntax like (x) / (x-1) -> \frac{x}{x-1} and 2(1) / (2) -> 2\frac{1}{2}
  let processed = raw
    .replace(/(\d+)\s*\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, '$1\\frac{$2}{$3}')
    .replace(/\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, '\\frac{$1}{$2}');

  // 2. Split by $...$ and $$...$$
  const regex = /(\$\$[\s\S]+?\$\$|\$[^\$]+?\$)/g;
  const parts = processed.split(regex);

  return (
    <div className={`whitespace-pre-wrap leading-relaxed ${className}`}>
      {parts.map((part: string, index: number) => {
        if (!part) return null;

        // Block math $$...$$
        if (part.startsWith('$$') && part.endsWith('$$')) {
          const math = part.slice(2, -2).trim();
          try {
            const html = katex.renderToString(math, { displayMode: true, throwOnError: false });
            return <div key={index} className="my-2 overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />;
          } catch {
            return <span key={index} className="font-mono text-amber-200">{math}</span>;
          }
        }

        // Inline math $...$
        if (part.startsWith('$') && part.endsWith('$')) {
          const math = part.slice(1, -1).trim();
          try {
            const html = katex.renderToString(math, { displayMode: false, throwOnError: false });
            return <span key={index} className="inline-block px-1" dangerouslySetInnerHTML={{ __html: html }} />;
          } catch {
            return <span key={index} className="font-mono text-amber-200">{math}</span>;
          }
        }

        // Auto-detect LaTeX patterns or math equations with fractions/powers/equals
        if (/\\(?:frac|sqrt|cdot|pm|times|alpha|beta|theta|pi|int|sum|text)/.test(part) || (/=/.test(part) && /[\^²³+\-]/.test(part))) {
          // If it contains Tamil/English text prefix like "தீர்க்க: " or "Solve: ", split prefix from equation
          const prefixMatch = part.match(/^([^a-zA-Z0-9\\$]*[:\s]+)(.+)$/);
          if (prefixMatch) {
            const prefix = prefixMatch[1];
            const mathPart = prefixMatch[2].trim();
            try {
              const html = katex.renderToString(mathPart, { displayMode: true, throwOnError: false });
              return (
                <div key={index} className="my-1">
                  <span className="font-serif text-amber-300 font-bold mr-2">{prefix}</span>
                  <div className="my-2 overflow-x-auto inline-block" dangerouslySetInnerHTML={{ __html: html }} />
                </div>
              );
            } catch {
              return <span key={index}>{part}</span>;
            }
          } else {
            try {
              const html = katex.renderToString(part, { displayMode: true, throwOnError: false });
              return <div key={index} className="my-2 overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />;
            } catch {
              return <span key={index}>{part}</span>;
            }
          }
        }

        return <span key={index}>{part}</span>;
      })}
    </div>
  );
}

export function MathWhiteboard({
  lesson,
  onUnderstood,
  language = 'ta'
}: MathWhiteboardProps) {
  // Teaching Phases:
  // 'question' -> ONLY question on board + intro. Asks "Did you understand question?". WAITS.
  // 'step' -> ONE step at a time with handwriting + speech. Asks "Did you understand this step?". WAITS.
  // 'finalAnswer' -> Final verified boxed answer. Asks "Did you understand full solution?". WAITS.
  const [phase, setPhase] = useState<'question' | 'step' | 'finalAnswer'>('question');
  const [steps, setSteps] = useState<MathSolveStep[]>(Array.isArray(lesson?.steps) ? lesson.steps : []);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [maxStepReached, setMaxStepReached] = useState<number>(0);

  useEffect(() => {
    if (phase === 'step') {
      setMaxStepReached((prev) => Math.max(prev, currentStepIndex));
    } else if (phase === 'finalAnswer') {
      setMaxStepReached(steps.length);
    }
  }, [phase, currentStepIndex, steps.length]);
  const [questionBoardText, setQuestionBoardText] = useState<string>(
    lesson.questionTitle || (language === 'ta' ? 'கணித வினா' : 'Mathematics Question')
  );
  const [questionSpeechText, setQuestionSpeechText] = useState<string>(
    lesson.intro || (language === 'ta' ? 'சரி பசங்களா, இப்போ இந்த கணக்கைப் பார்க்கலாம்.' : "Come students, let's look at today's question.")
  );

  // Playback & Teacher Animation State
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isWriting, setIsWriting] = useState<boolean>(false);
  const [isWaitingForStudent, setIsWaitingForStudent] = useState<boolean>(false);
  const [isErasing, setIsErasing] = useState<boolean>(false);
  const [isReExplaining, setIsReExplaining] = useState<boolean>(false);

  // Controls
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState<boolean>(true);

  // Typewriter Text
  const [displayedText, setDisplayedText] = useState<string>('');
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Guard against React StrictMode / duplicate effects
  const activeTriggerIdRef = useRef<string>('');

  const totalSteps = steps.length;
  const isTamil = language === 'ta';
  // Teacher spoken voice is ALWAYS Tamil (ta-IN), regardless of whether question is English or Tamil
  const speechLang = 'ta';
  const boardLang = lesson.boardLanguage || (isTamil ? 'ta' : 'en');

  // Subscribe to Central Audio Controller speaking state
  useEffect(() => {
    const unsubscribe = teacherAudio.subscribeSpeakingChange((speaking) => {
      setIsSpeaking(speaking);
    });
    return () => {
      unsubscribe();
      teacherAudio.stopAll();
      if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
    };
  }, []);

  // Sync state if lesson changes
  useEffect(() => {
    teacherAudio.stopAll();
    setSteps(lesson.steps || []);
    setQuestionBoardText(lesson.questionTitle || (isTamil ? 'கணித வினா' : 'Mathematics Question'));
    setQuestionSpeechText(lesson.intro || (isTamil ? 'சரி பசங்களா, இப்போ இந்த கணக்கைப் பார்க்கலாம்.' : "Come students, let's look at today's question."));
    setPhase('question');
    setCurrentStepIndex(0);
    setIsWaitingForStudent(false);
    activeTriggerIdRef.current = '';
  }, [lesson, isTamil]);

  // Handwriting Typewriter Animation on chalkboard
  const startTypewriter = useCallback(
    (fullText: string, onComplete?: () => void) => {
      if (typewriterTimerRef.current) {
        clearInterval(typewriterTimerRef.current);
      }
      setDisplayedText('');
      setIsWriting(true);

      if (!fullText) {
        setIsWriting(false);
        onComplete?.();
        return;
      }

      let charIdx = 0;
      const baseInterval = Math.max(12, Math.min(28, Math.floor(1000 / (fullText.length || 1))));
      const interval = Math.max(8, Math.floor(baseInterval / playbackSpeed));

      typewriterTimerRef.current = setInterval(() => {
        charIdx += 2;
        if (charIdx >= fullText.length) {
          setDisplayedText(fullText);
          setIsWriting(false);
          if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
          onComplete?.();
        } else {
          setDisplayedText(fullText.slice(0, charIdx));
        }
      }, interval);
    },
    [playbackSpeed]
  );

  // Teach the current phase/step: Writes -> Speaks -> Waits for student
  const teachCurrent = useCallback(
    (targetPhase: 'question' | 'step' | 'finalAnswer', stepIdx: number) => {
      const triggerKey = `${targetPhase}-${stepIdx}-${Date.now()}`;
      activeTriggerIdRef.current = triggerKey;

      teacherAudio.stopAll();
      setIsWaitingForStudent(false);

      if (targetPhase === 'question') {
        startTypewriter(questionBoardText, () => {
          if (activeTriggerIdRef.current !== triggerKey) return;
          if (!isMuted) {
            void teacherAudio.speak(questionSpeechText, speechLang, playbackSpeed, () => {
              if (activeTriggerIdRef.current === triggerKey) {
                setIsWaitingForStudent(true);
              }
            });
          } else {
            setIsWaitingForStudent(true);
          }
        });
      } else if (targetPhase === 'step') {
        const stepData = steps[stepIdx];
        if (!stepData) {
          setPhase('finalAnswer');
          return;
        }

        // Prefetch next step's audio in background
        if (stepIdx + 1 < steps.length && steps[stepIdx + 1]?.speech) {
          void prefetchTeacherAudio(steps[stepIdx + 1].speech, speechLang);
        }

        startTypewriter(stepData.board, () => {
          if (activeTriggerIdRef.current !== triggerKey) return;
          if (!isMuted) {
            void teacherAudio.speak(stepData.speech, speechLang, playbackSpeed, () => {
              if (activeTriggerIdRef.current === triggerKey) {
                setIsWaitingForStudent(true);
              }
            });
          } else {
            setIsWaitingForStudent(true);
          }
        });
      } else if (targetPhase === 'finalAnswer') {
        const finalText = lesson.finalAnswer || (isTamil ? 'சரிபார்க்கப்பட்ட இறுதி விடை' : 'Verified Final Solution');
        startTypewriter(finalText, () => {
          if (activeTriggerIdRef.current !== triggerKey) return;
          const prompt = lesson.understoodPrompt || (isTamil ? 'சரி பசங்களா, இறுதி விடையை அடைந்துவிட்டோம். கணக்கு நல்லா புரிஞ்சுதா?' : 'Did you understand the full solution?');
          if (!isMuted) {
            void teacherAudio.speak(prompt, speechLang, playbackSpeed, () => {
              if (activeTriggerIdRef.current === triggerKey) {
                setIsWaitingForStudent(true);
              }
            });
          } else {
            setIsWaitingForStudent(true);
          }
        });
      }
    },
    [
      questionBoardText,
      questionSpeechText,
      steps,
      speechLang,
      playbackSpeed,
      isMuted,
      startTypewriter,
      lesson.finalAnswer,
      lesson.understoodPrompt,
      isTamil
    ]
  );

  // Trigger teaching when phase or step changes
  useEffect(() => {
    if (!isPaused) {
      teachCurrent(phase, currentStepIndex);
    }
  }, [phase, currentStepIndex, isPaused, teachCurrent]);

  // STUDENT CONTROLS: "Understood"
  const handleUnderstood = () => {
    teacherAudio.stopAll();
    setIsWaitingForStudent(false);

    if (phase === 'question') {
      // Question understood! Move to Step 1
      setPhase('step');
      setCurrentStepIndex(0);
    } else if (phase === 'step') {
      if (currentStepIndex < totalSteps - 1) {
        // Move to next step
        setCurrentStepIndex((prev) => prev + 1);
      } else {
        // All steps done! Move to Final Answer
        setPhase('finalAnswer');
      }
    } else if (phase === 'finalAnswer') {
      if (onUnderstood) onUnderstood();
    }
  };

  // STUDENT CONTROLS: "Explain again" (Erases board, calls simpler re-explanation)
  const handleExplainAgain = async () => {
    teacherAudio.stopAll();
    setIsErasing(true);
    setIsWaitingForStudent(false);
    setIsReExplaining(true);

    try {
      if (phase === 'question') {
        const result = await reExplainStep({
          questionTitle: questionBoardText,
          isQuestion: true,
          previousSpeech: questionSpeechText,
          language: speechLang,
          boardLanguage: boardLang
        });

        setTimeout(() => {
          setIsErasing(false);
          setIsReExplaining(false);
          setQuestionBoardText(result.board || questionBoardText);
          setQuestionSpeechText(result.speech || questionSpeechText);
          teachCurrent('question', 0);
        }, 1100);
      } else if (phase === 'step') {
        const currentStep = steps[currentStepIndex];
        const result = await reExplainStep({
          questionTitle: lesson.questionTitle,
          isQuestion: false,
          stepIndex: currentStepIndex,
          currentBoard: currentStep?.board || '',
          previousSpeech: currentStep?.speech || '',
          language: speechLang,
          boardLanguage: boardLang
        });

        setTimeout(() => {
          setIsErasing(false);
          setIsReExplaining(false);
          setSteps((prev) => {
            const copy = [...prev];
            copy[currentStepIndex] = {
              board: result.board || copy[currentStepIndex].board,
              speech: result.speech || copy[currentStepIndex].speech
            };
            return copy;
          });
          teachCurrent('step', currentStepIndex);
        }, 1100);
      } else {
        setTimeout(() => {
          setIsErasing(false);
          setIsReExplaining(false);
          setPhase('question');
          setCurrentStepIndex(0);
        }, 1100);
      }
    } catch (err) {
      console.warn('Explain again error:', err);
      setTimeout(() => {
        setIsErasing(false);
        setIsReExplaining(false);
        teachCurrent(phase, currentStepIndex);
      }, 1000);
    }
  };

  // Toolbar Actions
  const handlePausePlay = () => {
    if (isPaused) {
      setIsPaused(false);
      teacherAudio.resume();
    } else {
      setIsPaused(true);
      teacherAudio.pause();
    }
  };

  const handleReplay = () => {
    teacherAudio.stopAll();
    setIsPaused(false);
    teachCurrent(phase, currentStepIndex);
  };

  const handleSpeedCycle = () => {
    const options = [0.75, 1.0, 1.25];
    const next = options[(options.indexOf(playbackSpeed) + 1) % options.length];
    setPlaybackSpeed(next);
  };

  const hasStudentAnswer = !!lesson.userFeedback?.hasUserAnswer;
  const isStudentAnswerCorrect = !!lesson.userFeedback?.isCorrect;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
      
      {/* ─────────────────────────────────────────────────────────────
          1. REAL-TIME CLASSROOM BANNER & TEACHER STATUS
      ───────────────────────────────────────────────────────────── */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100/70 border border-emerald-200/90 p-4 sm:p-5 shadow-sm text-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                {isTamil ? 'கணித ஆசிரியை நேரலை வகுப்பறை:' : 'AI Maths Teacher Live Classroom:'}
              </span>
              {isSpeaking && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full animate-pulse flex items-center gap-1">
                  <Volume2 className="h-3 w-3" />
                  {isTamil ? 'பேசுகிறார்...' : 'Speaking...'}
                </span>
              )}
              {isWriting && (
                <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full animate-pulse flex items-center gap-1">
                  <span>✍️</span>
                  {isTamil ? 'எழுதுகிறார்...' : 'Writing...'}
                </span>
              )}
            </div>
            <p className="text-sm sm:text-base font-semibold text-slate-900 mt-1">
              {phase === 'question'
                ? (isTamil ? 'வினா அறிதல்: கேள்வி என்ன கேட்கிறது என்பதை முதலில் புரிந்து கொள்ளலாம்.' : 'Understanding the Question: Let us see what the problem asks.')
                : phase === 'step'
                ? (isTamil ? `படிமுறை தீர்வு: படி ${currentStepIndex + 1} / ${totalSteps}` : `Step-by-Step Solution: Step ${currentStepIndex + 1} of ${totalSteps}`)
                : (isTamil ? 'சரிபார்க்கப்பட்ட இறுதி விடை!' : 'Final Verified Answer!')}
            </p>
          </div>

          {/* Classroom Toolbar Controls */}
          <div className="flex items-center gap-1.5 self-end sm:self-center bg-white/95 backdrop-blur-sm border border-emerald-200 rounded-2xl p-1.5 shadow-xs">
            <button
              type="button"
              onClick={handlePausePlay}
              className="p-2 rounded-xl text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
              title={isPaused ? 'Play' : 'Pause'}
            >
              {isPaused ? <Play className="h-4 w-4 text-emerald-700" /> : <Pause className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="p-2 rounded-xl text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
              title="Replay step"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleSpeedCycle}
              className="px-2 py-1 text-xs font-bold text-slate-700 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer flex items-center gap-1"
              title="Change Speed"
            >
              <Gauge className="h-3.5 w-3.5" />
              <span>{playbackSpeed}x</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                if (next) teacherAudio.stopAll();
              }}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isMuted ? 'text-rose-600 bg-rose-50' : 'text-slate-700 hover:bg-emerald-50'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Student Written Answer Review (Case B) */}
        {hasStudentAnswer && (
          <div className="mt-3 pt-3 border-t border-emerald-200/80 flex items-start gap-2.5 text-xs sm:text-sm">
            <span className="text-base shrink-0">{isStudentAnswerCorrect ? '🎉' : '📝'}</span>
            <div>
              <span className="font-bold text-emerald-950">
                {isTamil ? 'ஆசிரியை உங்கள் விடையை பரிசீலித்தார்: ' : "Teacher's Review of Your Answer: "}
              </span>
              <span className="text-slate-800">
                {lesson.userFeedback?.feedback ||
                  (isStudentAnswerCorrect
                    ? (isTamil ? 'உங்கள் விடை மிகச் சரியானது! அருமை!' : 'Your answer is correct! Great job!')
                    : (isTamil ? 'உங்கள் விடையில் ஒரு சிறிய பிழை உள்ளது. கரும்பலகையில் சரியான வழியைப் பார்க்கலாம்!' : 'There is a small error in your working. Let us learn the correct method step-by-step!'))}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. CLASSROOM CHALKBOARD (BOARD FIRST) + ROUGH WORK PANEL
      ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

        {/* MAIN CHALKBOARD (8 Columns on Large Screens) */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="relative rounded-3xl p-3 sm:p-4 bg-gradient-to-b from-[#8B5A2B] via-[#654321] to-[#4A2F17] shadow-2xl border-4 border-[#5c3a1e] flex-1 flex flex-col justify-between">
            {/* Top Screws & Header */}
            <div className="flex items-center justify-between px-3 pb-2 text-[#d2b48c] text-[11px] font-mono select-none">
              <span className="flex items-center gap-1.5 font-bold">
                <span className="h-2 w-2 rounded-full bg-[#3e2714] inline-block shadow-inner" />
                {isTamil ? 'வகுப்பறை கரும்பலகை' : 'Classroom Chalkboard'}
              </span>
              <span className="font-bold tracking-widest uppercase text-amber-300">
                {phase === 'question'
                  ? (isTamil ? 'வினா அறிதல்' : 'Question Statement')
                  : phase === 'step'
                  ? (isTamil ? `படி ${currentStepIndex + 1} / ${totalSteps}` : `Step ${currentStepIndex + 1} of ${totalSteps}`)
                  : (isTamil ? 'இறுதி விடை' : 'Final Solution')}
              </span>
              <span className="h-2 w-2 rounded-full bg-[#3e2714] inline-block shadow-inner" />
            </div>

            {/* Green Slate */}
            <div className="relative min-h-[350px] sm:min-h-[400px] rounded-2xl p-5 sm:p-7 bg-gradient-to-b from-[#0c2417] via-[#0d281a] to-[#071910] text-[#fffdf0] shadow-inner overflow-hidden border border-emerald-950/80 flex flex-col justify-between flex-1">
              
              {/* Subtle Chalk Dust Texture */}
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

              {/* SPONGE ERASER WIPE ANIMATION (Runs ONLY when student taps 'Explain again') */}
              {isErasing && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm transition-all duration-700 animate-out fade-out">
                  <div className="flex flex-col items-center gap-2 p-5 rounded-3xl bg-amber-950/95 border border-amber-500/70 shadow-2xl animate-bounce">
                    <span className="text-4xl">🧹</span>
                    <span className="text-amber-200 font-bold font-sans text-sm sm:text-base">
                      {isTamil ? 'கரும்பலகை அழிக்கப்படுகிறது... எளிய விளக்கம் தயார்!' : 'Erasing board... preparing simpler explanation!'}
                    </span>
                  </div>
                </div>
              )}

              {/* Top Banner on Chalkboard */}
              <div className="relative z-10 flex items-center justify-between border-b border-emerald-800/60 pb-3">
                <span className="text-amber-300 font-bold font-serif text-sm sm:text-base tracking-wide flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-amber-400" />
                  {phase === 'question'
                    ? (isTamil ? 'வினா:' : 'QUESTION:')
                    : phase === 'step'
                    ? (isTamil ? `படி ${currentStepIndex + 1}: தீர்வு முறை` : `Step ${currentStepIndex + 1}: Working`)
                    : (isTamil ? 'இறுதி விடை:' : 'FINAL RESULT:')}
                </span>

                <span className="text-xs text-emerald-300/80 font-mono">
                  {isWriting ? (
                    <span className="inline-flex items-center gap-1.5 text-amber-300 font-sans">
                      <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                      {isTamil ? 'ஆசிரியை எழுதுகிறார்...' : 'Teacher writing...'}
                    </span>
                  ) : (
                    <span>✓ {isTamil ? 'எழுதியாச்சு' : 'Ready'}</span>
                  )}
                </span>
              </div>

              {/* Chalk Handwriting Text Area (Caveat / Patrick Hand font) */}
              {phase !== 'finalAnswer' ? (
                <div className="relative z-10 flex-1 py-4 font-['Caveat',_'Patrick_Hand',_cursive] text-2xl sm:text-3xl tracking-wide text-amber-100 leading-relaxed overflow-x-auto min-h-[160px]">
                  <RenderMathText text={displayedText} />
                  {isWriting && (
                    <span className="inline-block h-6 w-2 bg-amber-300 ml-1.5 animate-pulse align-middle" />
                  )}
                </div>
              ) : (
                <div className="relative z-10 flex-1 flex flex-col justify-center items-center py-4 min-h-[160px]">
                  <div className="w-full max-w-md p-5 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-950/60 text-center animate-in zoom-in-95 shadow-lg">
                    <span className="text-xs uppercase font-serif font-extrabold tracking-wider text-amber-300 block mb-2">
                      🎯 {isTamil ? 'இறுதி விடை:' : 'FINAL VERIFIED ANSWER:'}
                    </span>
                    <div className="text-3xl sm:text-4xl font-black font-['Caveat',_cursive] text-white my-1">
                      <RenderMathText text={lesson.finalAnswer} />
                    </div>
                    {isWriting && (
                      <span className="inline-block h-6 w-2 bg-amber-300 ml-1.5 animate-pulse align-middle" />
                    )}
                  </div>
                </div>
              )}

              {/* Chalkboard Step Navigation Controls: Both Previous and Next with step counter */}
              <div className="relative z-10 pt-3 border-t border-emerald-800/60 flex items-center justify-between flex-wrap gap-2 text-xs font-sans">
                <div className="flex items-center gap-2">
                  {/* PREVIOUS BUTTON */}
                  <button
                    type="button"
                    onClick={() => {
                      teacherAudio.stopAll();
                      if (phase === 'finalAnswer') {
                        if (totalSteps > 0) {
                          setPhase('step');
                          setCurrentStepIndex(totalSteps - 1);
                        } else {
                          setPhase('question');
                        }
                      } else if (phase === 'step' && currentStepIndex > 0) {
                        setCurrentStepIndex((p) => p - 1);
                      } else {
                        setPhase('question');
                      }
                    }}
                    disabled={phase === 'question'}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-950/90 text-emerald-200 border border-emerald-700/60 hover:bg-emerald-900/80 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>{isTamil ? 'முந்தையது' : 'Previous'}</span>
                  </button>

                  {/* NEXT BUTTON */}
                  <button
                    type="button"
                    onClick={() => {
                      teacherAudio.stopAll();
                      if (phase === 'question') {
                        if (totalSteps > 0) {
                          setPhase('step');
                          setCurrentStepIndex(0);
                        } else {
                          setPhase('finalAnswer');
                        }
                      } else if (phase === 'step') {
                        if (currentStepIndex < totalSteps - 1) {
                          setCurrentStepIndex((p) => p + 1);
                        } else {
                          setPhase('finalAnswer');
                        }
                      }
                    }}
                    disabled={phase === 'finalAnswer'}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-950/90 text-emerald-200 border border-emerald-700/60 hover:bg-emerald-900/80 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all active:scale-95"
                  >
                    <span>{isTamil ? 'அடுத்தது' : 'Next'}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Step Indicators */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      teacherAudio.stopAll();
                      setPhase('question');
                    }}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      phase === 'question' ? 'w-6 bg-amber-400' : 'w-2.5 bg-emerald-700/60 hover:bg-emerald-600'
                    }`}
                    title="Question"
                  />
                  {steps.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        teacherAudio.stopAll();
                        setPhase('step');
                        setCurrentStepIndex(idx);
                      }}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        phase === 'step' && idx === currentStepIndex
                          ? 'w-6 bg-amber-400'
                          : 'w-2.5 bg-emerald-700/60 hover:bg-emerald-600'
                      }`}
                      title={`Step ${idx + 1}`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      teacherAudio.stopAll();
                      setPhase('finalAnswer');
                    }}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      phase === 'finalAnswer' ? 'w-6 bg-amber-400' : 'w-2.5 bg-emerald-700/60 hover:bg-emerald-600'
                    }`}
                    title="Final Answer"
                  />
                </div>

                {/* Step Counter */}
                <div className="text-emerald-300 font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-700/60">
                  {phase === 'question'
                    ? `1 / ${totalSteps + 2}`
                    : phase === 'finalAnswer'
                    ? `${totalSteps + 2} / ${totalSteps + 2}`
                    : `${currentStepIndex + 2} / ${totalSteps + 2}`}
                </div>
              </div>

            </div>

            {/* Chalk Shelf / Tray */}
            <div className="mt-2 h-3 rounded-full bg-[#3e2714] shadow-inner flex items-center px-6 gap-3">
              <div className="h-1.5 w-6 rounded-full bg-[#fdfbf7] opacity-80 shadow" />
              <div className="h-1.5 w-4 rounded-full bg-amber-200 opacity-80 shadow" />
              <div className="h-1.5 w-5 rounded-full bg-cyan-200 opacity-80 shadow" />
            </div>
          </div>
        </div>

        {/* ROUGH WORK / CALCULATION PANEL (4 Columns on Large Screens) */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="rounded-3xl p-4 bg-amber-50/95 border-2 border-amber-300/80 shadow-md flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-amber-200">
                <span className="font-bold text-amber-950 text-xs sm:text-sm flex items-center gap-1.5">
                  <span>📝</span>
                  {isTamil ? 'ரஃப் ஒர்க் & கணக்கீடுகள்' : 'Rough Work & Working'}
                </span>
                <span className="text-[10px] bg-amber-200/80 text-amber-900 font-mono px-2 py-0.5 rounded-full font-semibold">
                  {phase === 'question' ? (isTamil ? 'அறிமுகம்' : 'Intro') : phase === 'step' ? (isTamil ? `படி ${currentStepIndex + 1}` : `Step ${currentStepIndex + 1}`) : (isTamil ? 'சரிபார்ப்பு' : 'Verify')}
                </span>
              </div>

              {/* Continuous Accumulating Rough Work Worksheet */}
              <div className="py-3 space-y-2.5 text-xs text-amber-950 font-sans leading-relaxed max-h-[360px] overflow-y-auto pr-1">
                {/* 1. Problem Statement Parameters (Always present at top) */}
                <div className={`p-2.5 rounded-xl border transition-all ${
                  phase === 'question'
                    ? 'bg-amber-100/90 border-2 border-amber-400 shadow-xs'
                    : 'bg-white/80 border-amber-200/70'
                }`}>
                  <div className="flex items-center justify-between pb-1">
                    <span className="font-bold text-amber-950 text-[11px]">
                      {isTamil ? '• வினாவின் மூலக் கூறுகள்:' : '• Problem Parameters:'}
                    </span>
                    {phase === 'question' && (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-200/80 px-1.5 py-0.5 rounded">
                        {isTamil ? 'தற்போது' : 'Active'}
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-xs text-amber-950">
                    <RenderMathText text={questionBoardText} />
                  </div>
                </div>

                {/* 2. Cumulative Steps List (Accumulating without erasing) */}
                {steps.map((step, idx) => {
                  // Show steps that have been reached so far; never erase on Previous/Next navigation
                  const hasBeenReached = (idx <= maxStepReached && phase !== 'question') || (idx <= maxStepReached && maxStepReached > 0);
                  if (!hasBeenReached) return null;

                  const isStepActive = phase === 'step' && currentStepIndex === idx;
                  const isStepPassed = (phase === 'step' && currentStepIndex > idx) || phase === 'finalAnswer' || idx < maxStepReached;

                  const rough = (step as any)?.roughWork;
                  const isRoughObj = rough && typeof rough === 'object';

                  return (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border transition-all ${
                        isStepActive
                          ? 'bg-amber-100/95 border-2 border-amber-400 shadow-xs'
                          : isStepPassed
                          ? 'bg-white/80 border-amber-200/70'
                          : 'bg-stone-50/60 border-stone-200 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-1 flex-wrap gap-1">
                        <span className="font-bold text-amber-950 text-[11px] flex items-center gap-1">
                          <span>•</span>
                          <span>{isTamil ? `படி ${idx + 1}:` : `Step ${idx + 1}:`}</span>
                          {isRoughObj && (rough.operation || rough.explanation) && (
                            <span className="text-[10px] font-semibold bg-amber-200/90 text-amber-900 px-1.5 py-0.5 rounded truncate max-w-[170px]">
                              {rough.operation || rough.explanation}
                            </span>
                          )}
                        </span>
                        {isStepActive ? (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-200/80 px-1.5 py-0.5 rounded">
                            {isTamil ? 'தற்போது' : 'Active'}
                          </span>
                        ) : isStepPassed ? (
                          <span className="text-[10px] text-emerald-700 font-bold">✓</span>
                        ) : null}
                      </div>

                      {/* Explicit step calculation, place values, carries, and intervals */}
                      {isRoughObj && (rough.detail || rough.calculation || rough.expression) ? (
                        <div className="space-y-1.5 my-1 text-xs font-mono">
                          {(rough.expression || (rough.calculation && rough.detail && rough.calculation !== rough.detail)) && (
                            <div className="text-[11px] text-stone-700">
                              <span className="text-[10px] text-stone-500 font-sans mr-1">{isTamil ? 'அமைப்பு:' : 'Expr:'}</span>
                              <RenderMathText text={rough.expression || rough.calculation} />
                            </div>
                          )}
                          {(rough.detail || rough.calculation) && (
                            <div className="text-amber-950 bg-white/70 p-2 rounded-lg border border-amber-200/80 leading-relaxed overflow-x-auto whitespace-pre-wrap">
                              <RenderMathText text={rough.detail || rough.calculation} />
                            </div>
                          )}
                          {rough.result && (
                            <div className="text-emerald-800 font-bold flex items-center gap-1 text-[11px]">
                              <span className="text-[10px] font-sans text-stone-500">{isTamil ? 'முடிவு:' : 'Result:'}</span>
                              <span>→</span>
                              <RenderMathText text={rough.result} />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="font-mono text-xs text-stone-900 overflow-x-auto bg-white/70 p-2 rounded-lg border border-amber-200/80">
                          <RenderMathText text={typeof rough === 'string' && rough ? rough : step.board} />
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* 3. Final Verification (Appended when finalAnswer reached) */}
                {phase === 'finalAnswer' && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border-2 border-emerald-400 shadow-xs transition-all">
                    <div className="flex items-center justify-between pb-1">
                      <span className="font-bold text-emerald-950 text-[11px]">
                        {isTamil ? '• இறுதி விடை சரிபார்ப்பு:' : '• Final Result Verification:'}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-200 px-1.5 py-0.5 rounded">
                        ✓ {isTamil ? 'சரிபார்க்கப்பட்டது' : 'Verified'}
                      </span>
                    </div>
                    <div className="font-mono text-xs font-bold text-emerald-950">
                      <RenderMathText text={lesson.finalAnswer || ''} />
                    </div>
                    <p className="text-[10px] text-emerald-800 mt-1">
                      {isTamil ? 'பெறப்பட்ட விடை சமன்பாட்டில் பிரதியிடப்பட்டு உறுதி செய்யப்பட்டுள்ளது.' : 'Verified by substitution; final boxed result holds true.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Math Tip */}
            <div className="pt-2 border-t border-amber-200 text-[10px] text-amber-800/90 flex items-center gap-1">
              <span>💡</span>
              <span>{isTamil ? 'தேர்வில் ரஃப் ஒர்க் விடைத்தாளின் வலதுபுறம் எழுதப்பட வேண்டும்.' : 'Rough work should always be shown neatly on the exam margin.'}</span>
            </div>
          </div>
        </div>

      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. TEACHER CHARACTER & SPOKEN EXPLANATION DOCK
      ───────────────────────────────────────────────────────────── */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-50 via-teal-50 to-emerald-50 border border-emerald-200/90 p-4 sm:p-5 shadow-md flex flex-col md:flex-row items-center gap-5">
        
        {/* Animated Teacher Character */}
        <div className="shrink-0 flex flex-col items-center">
          <TeacherCharacter
            isSpeaking={isSpeaking}
            isWriting={isWriting}
            isWaiting={isWaitingForStudent}
          />
        </div>

        {/* Teacher Speech and Ask Button */}
        <div className="flex-1 space-y-3 w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
                {phase === 'question'
                  ? (isTamil ? 'ஆசிரியை வாய்மொழி உரை (கேள்வி விளக்கம்):' : "Teacher's Spoken Explanation:")
                  : phase === 'step'
                  ? (isTamil ? `படி ${currentStepIndex + 1} - ஆசிரியை வாய்மொழி விளக்கம்:` : `Teacher's Spoken Explanation for Step ${currentStepIndex + 1}:`)
                  : (isTamil ? 'முடிவு உரை:' : 'Concluding Remark:')}
              </h4>
            </div>

            <button
              type="button"
              onClick={handleReplay}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-all active:scale-95"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{isTamil ? '🗣️ ஆசிரியை விளக்கம் கேட்க' : '🗣️ Ask Teacher to Explain'}</span>
            </button>
          </div>

          <p className="text-sm sm:text-base text-slate-800 font-sans leading-relaxed bg-white/80 p-3 rounded-2xl border border-emerald-100">
            {phase === 'question'
              ? questionSpeechText
              : phase === 'step'
              ? (steps[currentStepIndex]?.speech || (isTamil ? 'இது இப்படி வந்துச்சு பாருங்க.' : 'Here is how this step was derived.'))
              : (lesson.understoodPrompt || (isTamil ? 'சரி பசங்களா, இறுதி விடையை அடைந்துவிட்டோம். கணக்கு நல்லா புரிஞ்சுதா?' : 'Did you understand the full solution?'))}
          </p>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          4. STUDENT CONTROLS THE PACE:
             "புரிஞ்சுதா?" (UNDERSTOOD) & "மீண்டும் விளக்குங்கள்" (EXPLAIN AGAIN)
             The board NEVER moves on by itself; it WAITS for the student!
      ───────────────────────────────────────────────────────────── */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-md text-center space-y-4">
        <div>
          <p className="text-base sm:text-lg font-extrabold text-slate-800">
            {phase === 'question'
              ? (isTamil ? 'கேள்வி என்ன கேட்குதுனு புரிஞ்சுதா?' : 'Did you understand what the question is asking?')
              : phase === 'step'
              ? (isTamil ? `படி ${currentStepIndex + 1} உங்களுக்குப் புரிந்ததா?` : `Did you understand Step ${currentStepIndex + 1}?`)
              : (lesson.understoodPrompt || (isTamil ? 'மாணவர்களே, இந்த முழு கணக்கும் புரிந்ததா?' : 'Did you understand the complete solution?'))}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isTamil
              ? 'ஆசிரியை உங்கள் பதிலுக்காக காத்திருக்கிறார். புரிந்தால் "புரிந்தது" அழுத்தவும், இல்லையென்றால் "மீண்டும் விளக்குங்கள்" அழுத்தவும்.'
              : 'Teacher is waiting for you. Tap Understood to continue, or Explain again for a simpler explanation.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
          {/* UNDERSTOOD BUTTON */}
          <button
            type="button"
            onClick={handleUnderstood}
            disabled={isErasing || isReExplaining}
            className="py-3.5 px-7 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-sm sm:text-base transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/25 active:scale-95 disabled:opacity-50"
          >
            <CheckCircle className="h-5 w-5" />
            <span>
              {phase === 'question'
                ? (isTamil ? 'ஆம், புரிந்தது! தீர்வு கற்பியுங்கள் ➔' : 'Understood! Teach Solution ➔')
                : phase === 'step' && currentStepIndex === totalSteps - 1
                ? (isTamil ? 'ஆம், புரிந்தது! இறுதி விடை காண்க ➔' : 'Understood! View Final Answer ➔')
                : (isTamil ? 'ஆம், புரிந்தது ➔' : 'Understood ➔')}
            </span>
          </button>

          {/* EXPLAIN AGAIN BUTTON */}
          <button
            type="button"
            onClick={handleExplainAgain}
            disabled={isErasing || isReExplaining}
            className="py-3.5 px-6 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border-2 border-rose-300 font-extrabold text-sm sm:text-base transition-all flex items-center gap-2 cursor-pointer active:scale-95 shadow-sm disabled:opacity-50"
          >
            {isReExplaining || isErasing ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin text-rose-600" />
                <span>{isTamil ? 'கரும்பலகை அழிக்கப்பட்டு எளிய விளக்கம் தயாராகிறது...' : 'Erasing board... preparing simpler explanation...'}</span>
              </>
            ) : (
              <>
                <HelpCircle className="h-5 w-5 text-rose-600" />
                <span>{isTamil ? '🔄 புரியவில்லை, மீண்டும் விளக்குங்கள்' : '🔄 Explain again'}</span>
              </>
            )}
          </button>
        </div>

        <p className="text-[11px] text-slate-400">
          {isTamil
            ? '💡 "மீண்டும் விளக்குங்கள்" அழுத்தினால் மட்டுமே கரும்பலகை அழிக்கப்பட்டு, எளிய உதாரணங்களுடன் மீண்டும் கற்பிக்கப்படும்.'
            : '💡 Clicking "Explain again" erases the board and explains in an even simpler way with an easy example.'}
        </p>
      </div>

    </div>
  );
}
