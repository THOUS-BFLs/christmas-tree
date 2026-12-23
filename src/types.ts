export type TreeMode = 'tree' | 'galaxy';

export type GestureType = 'none' | 'fist' | 'open_palm' | 'pinch' | 'one' | 'two' | 'three';

export type ParticleTextChar = '小' | '泽' | '宝' | null;

export interface GreetingCardData {
  title: string;
  message: string;
  signature: string;
}

export interface PhotoItem {
  id: string;
  url: string;
  caption: string;
  isCustom?: boolean;
  isGreetingCard?: boolean;
  cardData?: GreetingCardData;
}

export interface GestureState {
  type: GestureType;
  label: string;
  handX: number; // normalized -1 (left) to +1 (right)
  handY: number;
  hasHand: boolean;
}

export type CameraStatus = 'idle' | 'loading' | 'active' | 'denied' | 'error';
