/**
 * Editable Pronunciation Dictionary for EduMind AI Text-To-Speech (TTS)
 * Maps difficult, technical, or mispronounced terms to phonetically smooth pronunciations.
 * Edit this dictionary to add or refine pronunciations.
 */
export const PRONUNCIATION_DICTIONARY: Record<string, string> = {
  // Common Technical & Science Acronyms
  "AI": "ஏ ஐ",
  "PDF": "பி டி எஃப்",
  "CPU": "சி பி யு",
  "RAM": "ரேம்",
  "ROM": "ரோம்",
  "DNA": "டி என் ஏ",
  "RNA": "ஆர் என் ஏ",
  "ATP": "ஏ டி பி",
  "KaTeX": "கே டெக்",
  "LaTeX": "லா டெக்",
  "SQL": "சீக்குவல்",
  "HTML": "ஹெச் டி எம் எல்",
  "CSS": "சி எஸ் எஸ்",
  "JS": "ஜே எஸ்",
  "Python": "பைத்தான்",
  "Java": "ஜாவா",
  "C++": "சி பிளஸ் பிளஸ்",

  // Everyday Classroom Math & Physics Terms
  "Equation": "ஈக்குவேஷன்",
  "Formula": "ஃபார்முலா",
  "Step": "ஸ்டெப்",
  "Unit": "யூனிட்",
  "Value": "வேல்யூ",
  "Total": "டோட்டல்",
  "Answer": "ஆன்சர்",
  "Matrix": "மேட்ரிக்ஸ்",
  "Vector": "வெக்டார்",
  "Thermodynamics": "தெர்மோடைனமிக்ஸ்",
  "Acceleration": "ஆக்சிலரேஷன்",
  "Velocity": "வெலாசிட்டி",
  "Force": "ஃபோர்ஸ்",
  "Energy": "எனர்ஜி",
  "Power": "பவர்",
  "Pressure": "பிரஷர்",
  "Volume": "வால்யூம்",
  "Temperature": "டெம்பரேச்சர்",
  "Newton": "நியூட்டன்",
  "Joule": "ஜூல்",
  "Watt": "வாட்",
  "Volt": "வோல்ட்",
  "Ampere": "ஆம்பியர்",
  "Ohm": "ஓம்",
  "Pascal": "பாஸ்கல்",
  "Hertz": "ஹெர்ட்ஸ்",
  "Elasticity": "எலாஸ்டிசிட்டி",
  "Stress": "ஸ்ட்ரெஸ்",
  "Strain": "ஸ்ட்ரெய்ன்",
  "Modulus": "மாடுலஸ்",
  "Viscosity": "விஸ்காசிட்டி",
};

/**
 * Cleans text and applies phonetic replacements before sending to speech synthesis.
 */
export function applyPronunciationDict(text: string): string {
  if (!text || typeof text !== 'string') return '';
  let cleaned = text;

  // Clean markdown formatting and brackets
  cleaned = cleaned.replace(/\*\*/g, '').replace(/\*/g, '');
  cleaned = cleaned.replace(/\[DEFINITION BOX:[^\]]*\]/gi, '');
  cleaned = cleaned.replace(/\[Diagram Description:[^\]]*\]/gi, '');
  cleaned = cleaned.replace(/\[[^\]]+\]/g, ''); // strip any remaining bracketed tags

  // Convert KaTeX formulas to spoken phonetic equivalents
  cleaned = cleaned.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 divide by $2');
  cleaned = cleaned.replace(/\\times/g, ' into ');
  cleaned = cleaned.replace(/\\pm/g, ' plus or minus ');
  cleaned = cleaned.replace(/\\sqrt\{([^}]+)\}/g, ' square root of $1 ');
  cleaned = cleaned.replace(/\$/g, '');

  // Apply pronunciation dictionary replacements
  for (const [word, phonetic] of Object.entries(PRONUNCIATION_DICTIONARY)) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    cleaned = cleaned.replace(regex, phonetic);
  }

  return cleaned.trim();
}
