export enum Emotion {
  Neutral = 'neutral',
  Happy = 'happy',
  Shy = 'shy',
  Surprised = 'surprised',
  Serious = 'serious',
  Angry = 'angry',
  Sad = 'sad'
}

export enum ResponseTone {
  Positive = 'positive',
  Neutral = 'neutral',
  Negative = 'negative'
}

export interface CharacterOption {
  text: string;
  tone: ResponseTone;
}

export interface GameState {
  screen: 'start' | 'loading' | 'game' | 'error';
  characterImage: string | null; // URL or Base64
  characterName: string;
  dialogue: string;
  options: CharacterOption[];
  history: string[]; // Keep track of conversation for context
  visualDescription: string; // The persistent visual tag for the character
  loadingMessage?: string;
  
  // Relationship Stats
  affection: number; // 0-100+
  consecutiveNegative: number;
}

export interface InitResponse {
  name: string;
  visualDescription: string;
  openingLine: string;
  options: CharacterOption[];
  currentMoodDescription: string;
}

export interface TurnResponse {
  reply: string;
  visualCue: string; // How the character looks now (e.g., "blushing and looking away")
  options: CharacterOption[];
}