// ─────────────────────────────────────────────────────────────
// teacherAudio.ts — Central Audio Controller for AI Maths Teacher
// Guarantees ONE voice only: stops all previous audio, prevents
// duplicate playback in React StrictMode/re-renders, handles
// backend neural TTS with fallback to browser SpeechSynthesis.
// ─────────────────────────────────────────────────────────────

import { fetchTeacherAudioUrl } from './geminiApi';
import { findVoice } from './speech';

class CentralTeacherAudioController {
  private currentRequestId = 0;
  private currentAudio: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isCurrentlySpeaking = false;
  private onSpeakingChangeCallbacks: Set<(speaking: boolean) => void> = new Set();

  public subscribeSpeakingChange(callback: (speaking: boolean) => void): () => void {
    this.onSpeakingChangeCallbacks.add(callback);
    callback(this.isCurrentlySpeaking);
    return () => {
      this.onSpeakingChangeCallbacks.delete(callback);
    };
  }

  private setSpeaking(speaking: boolean) {
    this.isCurrentlySpeaking = speaking;
    this.onSpeakingChangeCallbacks.forEach((cb) => cb(speaking));
  }

  /**
   * Completely stops all running audio, cancels speech synthesis,
   * and invalidates any in-flight TTS network requests.
   */
  public stopAll(): void {
    this.currentRequestId++; // Invalidate any pending async network requests

    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.onended = null;
        this.currentAudio.onerror = null;
        this.currentAudio.src = '';
      } catch (e) {
        // Ignore pause errors
      }
      this.currentAudio = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // Ignore cancel errors
      }
      this.currentUtterance = null;
    }

    this.setSpeaking(false);
  }

  /**
   * Plays female teacher speech aloud.
   * Tries backend Neural TTS (Azure ta-IN-PallaviNeural / en-US-JennyNeural).
   * Falls back to browser SpeechSynthesis ONLY if backend TTS fails.
   * Never plays both together.
   */
  public async speak(
    text: string,
    language = 'ta',
    playbackRate = 1.0,
    onEnd?: () => void
  ): Promise<void> {
    if (!text || !text.trim()) {
      onEnd?.();
      return;
    }

    // 1. Synchronously stop anything currently playing
    this.stopAll();

    const reqId = ++this.currentRequestId;

    const safeEnd = () => {
      if (reqId === this.currentRequestId) {
        this.setSpeaking(false);
        this.stopAll();
        onEnd?.();
      }
    };

    // 2. Clean text from LaTeX / formulas so spoken voice reads naturally
    const spokenText = text
      .replace(/\$\$[\s\S]*?\$\$/g, ' ')
      .replace(/\$[^\$]*?\$/g, (m) => m.replace(/[\$\\]/g, ''))
      .replace(/[*_#`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // 3. Try Backend Neural TTS
    try {
      const audioUrl = await fetchTeacherAudioUrl(spokenText, language);

      // Check if a newer request came in while waiting for the network
      if (reqId !== this.currentRequestId) {
        return;
      }

      if (audioUrl) {
        const audio = new Audio(audioUrl);
        this.currentAudio = audio;
        audio.playbackRate = playbackRate;

        // Accurate Lip-Sync: Animate mouth ONLY when audio is actively playing sound
        audio.onplay = () => {
          if (reqId === this.currentRequestId) {
            this.setSpeaking(true);
          }
        };

        audio.onpause = () => {
          if (reqId === this.currentRequestId) {
            this.setSpeaking(false);
          }
        };

        audio.onended = () => {
          if (reqId === this.currentRequestId) {
            this.setSpeaking(false);
            safeEnd();
          }
        };

        audio.onerror = () => {
          if (reqId === this.currentRequestId) {
            this.setSpeaking(false);
            this.fallbackBrowserSpeech(spokenText, language, playbackRate, reqId, safeEnd);
          }
        };

        await audio.play();
        return;
      }
    } catch (err) {
      console.warn('Backend TTS failed, falling back to browser voice:', err);
    }

    // 4. Browser SpeechSynthesis Fallback (ONLY if backend TTS was unavailable)
    if (reqId === this.currentRequestId) {
      this.fallbackBrowserSpeech(spokenText, language, playbackRate, reqId, safeEnd);
    }
  }

  private fallbackBrowserSpeech(
    text: string,
    language: string,
    rate: number,
    reqId: number,
    onEnd: () => void
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.setSpeaking(false);
      onEnd();
      return;
    }

    try {
      window.speechSynthesis.cancel();

      const isTamil = language === 'ta';
      const langTag = isTamil ? 'ta-IN' : 'en-US';
      const voice = findVoice(langTag);

      const utterance = new SpeechSynthesisUtterance(text);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = langTag;
      }

      utterance.rate = Math.max(0.7, Math.min(1.4, rate * 0.92));
      utterance.pitch = 1.08; // Pleasant female pitch

      // Lip-Sync onstart and onend
      utterance.onstart = () => {
        if (reqId === this.currentRequestId) {
          this.setSpeaking(true);
        }
      };

      utterance.onpause = () => {
        if (reqId === this.currentRequestId) {
          this.setSpeaking(false);
        }
      };

      utterance.onend = () => {
        if (reqId === this.currentRequestId) {
          this.setSpeaking(false);
          onEnd();
        }
      };

      utterance.onerror = () => {
        if (reqId === this.currentRequestId) {
          this.setSpeaking(false);
          onEnd();
        }
      };

      this.currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      onEnd();
    }
  }

  public pause(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
    this.setSpeaking(false);
  }

  public resume(): void {
    if (this.currentAudio) {
      this.currentAudio.play().catch(() => {});
      this.setSpeaking(true);
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      this.setSpeaking(true);
    }
  }
}

export const teacherAudio = new CentralTeacherAudioController();
