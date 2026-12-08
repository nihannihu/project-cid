export type VoiceProfileId =
  | 'dispatch'
  | 'kavita'
  | 'devendra'
  | 'suresh'
  | 'rohan'
  | 'nikhil'
  | 'nair'
  | 'qureshi'
  | 'informant'
  | 'stinger';

interface ProfileTuning {
  pitch: number;
  rate: number;
  preferFemale: boolean;
}

const PROFILE_TUNING: Record<VoiceProfileId, ProfileTuning> = {
  dispatch: { pitch: 0.94, rate: 0.96, preferFemale: false },
  kavita: { pitch: 1.08, rate: 0.92, preferFemale: true },
  devendra: { pitch: 0.78, rate: 0.88, preferFemale: false },
  suresh: { pitch: 0.96, rate: 1.08, preferFemale: false },
  rohan: { pitch: 0.88, rate: 1.04, preferFemale: false },
  nikhil: { pitch: 1.0, rate: 1.02, preferFemale: false },
  nair: { pitch: 1.12, rate: 1.02, preferFemale: true },
  qureshi: { pitch: 0.86, rate: 1.0, preferFemale: false },
  informant: { pitch: 0.84, rate: 0.98, preferFemale: false },
  stinger: { pitch: 0.72, rate: 0.84, preferFemale: false },
};

const FEMALE_NAME_HINTS = ['female', 'zira', 'neerja', 'heera', 'hazel', 'susan', 'samantha', 'karen', 'moira', 'aria', 'sonia', 'libby'];
const MALE_NAME_HINTS = ['male', 'prabhat', 'ravi', 'david', 'mark', 'george', 'daniel', 'ryan', 'alex', 'guy'];

class VoiceDramaEngine {
  private activeUtterance: SpeechSynthesisUtterance | null = null;

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  private pickVoice(preferFemale: boolean): SpeechSynthesisVoice | null {
    if (!this.isSupported()) return null;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) return null;

    const langRank = (v: SpeechSynthesisVoice): number => {
      const l = v.lang.toLowerCase();
      if (l === 'en-in' || l.startsWith('en-in')) return 3;
      if (l === 'en-gb' || l.startsWith('en-gb')) return 2;
      if (l.startsWith('en')) return 1;
      return 0;
    };

    const genderMatch = (v: SpeechSynthesisVoice): number => {
      const name = v.name.toLowerCase();
      const hints = preferFemale ? FEMALE_NAME_HINTS : MALE_NAME_HINTS;
      return hints.some((h) => name.includes(h)) ? 2 : 0;
    };

    const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = englishVoices.length > 0 ? englishVoices : voices;

    return (
      [...pool].sort((a, b) => {
        const scoreA = langRank(a) * 10 + genderMatch(a);
        const scoreB = langRank(b) * 10 + genderMatch(b);
        return scoreB - scoreA;
      })[0] ?? null
    );
  }

  public speak(text: string, profile: VoiceProfileId, onEnd?: () => void): void {
    if (!this.isSupported()) {
      onEnd?.();
      return;
    }

    this.stop();

    const tuning = PROFILE_TUNING[profile] ?? PROFILE_TUNING.dispatch;
    const cleanText = text.replace(/[“”]/g, '"').replace(/—/g, ', ');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const chosenVoice = this.pickVoice(tuning.preferFemale);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else {
      utterance.lang = 'en-IN';
    }
    utterance.pitch = tuning.pitch;
    utterance.rate = tuning.rate;
    utterance.volume = 0.92;

    utterance.onend = () => {
      if (this.activeUtterance === utterance) {
        this.activeUtterance = null;
      }
      onEnd?.();
    };
    utterance.onerror = () => {
      if (this.activeUtterance === utterance) {
        this.activeUtterance = null;
      }
      onEnd?.();
    };

    this.activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  public stop(): void {
    if (!this.isSupported()) return;
    this.activeUtterance = null;
    window.speechSynthesis.cancel();
  }
}

export const voiceDrama = new VoiceDramaEngine();
