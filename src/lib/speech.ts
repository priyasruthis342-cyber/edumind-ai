import { supabase } from '@/lib/supabase';
import type { LanguageCode } from '@/types';
import { applyPronunciationDict } from '@/lib/pronunciationDict';

function sentenceChunks(text: string): string[] {
  // Clean using the editable pronunciation dictionary and math cleaners
  const cleaned = applyPronunciationDict(text);
  // Split into individual clean single-sentence chunks for natural flow without hesitation
  const sentences = cleaned.split(/(?<=[.!?\n])\s+/).map((s) => s.trim()).filter((s) => s.length > 0);
  return sentences.length > 0 ? sentences : [cleaned];
}

export function findVoice(speechTag: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const normalizedTag = speechTag.replace('_', '-').toLowerCase();
  const base = normalizedTag.split('-')[0];

  // Candidates matching exact language tag or starting with base language
  const candidates = voices.filter((v) => {
    const lang = v.lang.replace('_', '-').toLowerCase();
    return lang === normalizedTag || lang.startsWith(base);
  });

  if (candidates.length === 0) return null;

  // Prioritize female high-fidelity voices (Pallavi, Jenny, Zira, Swara, Shruti, etc.)
  const femaleVoice = candidates.find((v) =>
    /female|pallavi|jenny|zira|swara|shruti|sobhana|sapna|samantha/i.test(v.name)
  );
  if (femaleVoice) return femaleVoice;

  // Prioritize modern Neural / Natural / Google high-fidelity voices
  const naturalVoice = candidates.find((v) =>
    /natural|neural|online|google|wavenet/i.test(v.name)
  );
  if (naturalVoice) return naturalVoice;

  // Next prioritize exact language match
  const exact = candidates.find((v) => v.lang.replace('_', '-').toLowerCase() === normalizedTag);
  return exact || candidates[0];
}

export async function loadVoices(): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (window.speechSynthesis.getVoices().length > 0) return;
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, 1500);
    window.speechSynthesis.addEventListener(
      'voiceschanged',
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

export type SpeakResult = 'playing' | 'unsupported' | 'no-voice';

export function speakInLanguage(
  text: string,
  speechTag: string,
  onEnd: () => void,
  isStory: boolean = false
): SpeakResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return 'unsupported';
  const voice = findVoice(speechTag);
  if (!voice) return 'no-voice';

  const synth = window.speechSynthesis;
  synth.cancel();
  const chunks = sentenceChunks(text);
  let index = 0;

  const speakNext = () => {
    if (index >= chunks.length) {
      onEnd();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    // Calibrated natural pacing & pitch for human tutor / engaging story
    utterance.rate = isStory ? 0.88 : 0.92;
    utterance.pitch = 1.05;
    utterance.onend = () => {
      index += 1;
      speakNext();
    };
    utterance.onerror = () => onEnd();
    synth.speak(utterance);
  };

  speakNext();
  return 'playing';
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function translateForAudio(text: string, target: LanguageCode): Promise<string> {
  const { data, error } = await supabase.functions.invoke<{ translated?: string; error?: string }>(
    'translate-text',
    { body: { text, target } },
  );
  if (error) throw new Error(error.message);
  if (!data?.translated) throw new Error(data?.error ?? 'Translation returned no text');
  return data.translated;
}

export function toSpokenMath(text: string): string {
  if (!text || typeof text !== 'string') return '';

  let out = text;

  // 1. Remove LaTeX enclosing dollar delimiters
  out = out.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  out = out.replace(/\$([^\$]*?)\$/g, '$1');

  // 2. Normalize LaTeX formatting & common commands
  out = out.replace(/\\text\{([^}]+)\}/g, '$1');
  out = out.replace(/\\mathbf\{([^}]+)\}/g, '$1');
  out = out.replace(/\\mathit\{([^}]+)\}/g, '$1');
  out = out.replace(/\\rm\{([^}]+)\}/g, '$1');

  // 3. Roots:
  // e.g. \sqrt[3]{2} or \sqrt[n]{x}
  out = out.replace(/\\sqrt\[3\]\{([^}]+)\}/g, 'cube root of $1');
  out = out.replace(/\\sqrt\[4\]\{([^}]+)\}/g, 'fourth root of $1');
  out = out.replace(/\\sqrt\[(\d+)\]\{([^}]+)\}/g, '$1-th root of $2');
  out = out.replace(/\\sqrt\{([^}]+)\}/g, 'square root of $1');
  out = out.replace(/√\s*\(?([^)\s]+)\)?/g, 'square root of $1');

  // 4. Fractions:
  // \frac{a}{b} -> a by b
  out = out.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 by $2)');
  // Clean single-number fractions e.g. 1/4 -> 1 by 4
  out = out.replace(/(\d+)\s*\/\s*(\d+)/g, '$1 by $2');

  // 5. Exponents / Powers:
  // e.g. x^{1/3} or 2^{1/3} -> 2 power 1 by 3
  out = out.replace(/([a-zA-Z0-9]+)\^\{([^}]+)\}/g, (_match, base, exp) => {
    if (exp === '2') return `${base} square`;
    if (exp === '3') return `${base} cube`;
    return `${base} power ${exp}`;
  });
  out = out.replace(/([a-zA-Z0-9]+)\^2\b/g, '$1 square');
  out = out.replace(/([a-zA-Z0-9]+)\^3\b/g, '$1 cube');
  out = out.replace(/([a-zA-Z0-9]+)\^([a-zA-Z0-9]+)/g, '$1 power $2');

  // 6. Operators and Relations:
  out = out.replace(/\\times\b|×|\*/g, ' multiplied by ');
  out = out.replace(/\\div\b|÷/g, ' divided by ');
  out = out.replace(/\\pm\b|±/g, ' plus or minus ');
  out = out.replace(/\\neq\b|!=/g, ' not equal to ');
  out = out.replace(/\\leq\b|\\le\b|<=/g, ' less than or equal to ');
  out = out.replace(/\\geq\b|\\ge\b|>=/g, ' greater than or equal to ');
  out = out.replace(/\\approx\b|≈/g, ' approximately equals ');
  out = out.replace(/\\in\b|∈/g, ' in ');
  out = out.replace(/\\subset\b|⊂/g, ' subset of ');
  out = out.replace(/\\cup\b|∪/g, ' union ');
  out = out.replace(/\\cap\b|∩/g, ' intersection ');

  // 7. Math symbols:
  out = out.replace(/\\pi\b|π/g, ' pi ');
  out = out.replace(/\\theta\b|θ/g, ' theta ');
  out = out.replace(/\\alpha\b|α/g, ' alpha ');
  out = out.replace(/\\beta\b|β/g, ' beta ');
  out = out.replace(/\\delta\b|Δ|δ/g, ' delta ');
  out = out.replace(/\\infty\b|∞/g, ' infinity ');

  // 8. Equality & basic signs with surrounding spaces
  out = out.replace(/\s*=\s*/g, ' equals ');
  out = out.replace(/\s*\+\s*/g, ' plus ');
  out = out.replace(/([0-9a-zA-Z])\s*-\s*([0-9a-zA-Z])/g, '$1 minus $2');

  // 9. Avoid archaic "Kanitha Tamil" words in speech - replace with modern classroom Tamil & English math terms
  out = out
    .replace(/வர்க்கமூலம்/g, 'square root')
    .replace(/வர்க்கம்/g, 'square')
    .replace(/கனமூலம்/g, 'cube root')
    .replace(/கனம்/g, 'cube')
    .replace(/பகுத்தல்/g, 'divided by')
    .replace(/வகுத்தல்/g, 'divided by')
    .replace(/வகுக்க/g, 'divide பண்ண')
    .replace(/பெருக்கல்/g, 'multiplied by')
    .replace(/பெருக்க/g, 'multiply பண்ண')
    .replace(/கூட்டல்/g, 'addition')
    .replace(/கழித்தல்/g, 'subtraction')
    .replace(/தொகுதி/g, 'numerator')
    .replace(/பகுதி/g, 'denominator')
    .replace(/மீ\.பொ\.வ/g, 'HCF')
    .replace(/மீ\.பொ\.ம|மீ\.சி\.ம/g, 'LCM')
    .replace(/காரணி/g, 'factor')
    .replace(/காரணிப்படுத்த/g, 'factorize பண்ண')
    .replace(/வரிசை/g, 'order')
    .replace(/படிநிலை/g, 'step')
    .replace(/படிநிலைகள்/g, 'steps')
    .replace(/சமன்பாடு/g, 'equation')
    .replace(/சூத்திரம்/g, 'formula')
    .replace(/விடை/g, 'answer')
    .replace(/மதிப்பு/g, 'value');

  // Clean extra spaces & punctuation
  out = out.replace(/\s+/g, ' ').trim();

  return out;
}

export function cleanTeacherSpeechForClassroom(text: string): string {
  if (!text || typeof text !== 'string') return text;
  return toSpokenMath(text);
}
