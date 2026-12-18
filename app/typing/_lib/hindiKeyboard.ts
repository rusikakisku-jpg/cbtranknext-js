/**
 * Built-in Hindi Unicode (Devanagari) Keyboard Mappers
 * Allows candidates to practice Hindi Mangal InScript or Remington-style typing
 * directly in the browser on any OS (Windows / Mac / Linux / Android),
 * while also allowing "OS Native Keyboard" mode for Windows Mangal IME users.
 */

export type KeyboardLayoutMode = 'native' | 'inscript' | 'remington';

// Standard Government of India InScript Layout (QWERTY -> Devanagari Unicode)
export const INSCRIPT_MAP: Record<string, string> = {
  // Number row
  '`': '़', '~': 'ओ',
  '1': '1', '!': 'ऍ',
  '2': '2', '@': 'ॅ',
  '3': '3', '#': '्र',
  '4': '4', '$': 'र्',
  '5': '5', '%': 'ज्ञ',
  '6': '6', '^': 'त्र',
  '7': '7', '&': 'क्ष',
  '8': '8', '*': 'श्र',
  '9': '9', '(': '(',
  '0': '0', ')': ')',
  '-': '-', '_': 'ः',
  '=': 'ृ', '+': 'ऋ',

  // Top row (Q-P)
  'q': 'ौ', 'Q': 'औ',
  'w': 'ै', 'W': 'ऐ',
  'e': 'ा', 'E': 'आ',
  'r': 'ी', 'R': 'ई',
  't': 'ू', 'T': 'ऊ',
  'y': 'ब', 'Y': 'भ',
  'u': 'ह', 'U': 'ङ',
  'i': 'ग', 'I': 'घ',
  'o': 'द', 'O': 'ध',
  'p': 'ज', 'P': 'झ',
  '[': 'ड', '{': 'ढ',
  ']': '़', '}': 'ञ',

  // Home row (A-L)
  'a': 'ो', 'A': 'ओ',
  's': 'े', 'S': 'ए',
  'd': '्', 'D': 'अ',
  'f': 'ि', 'F': 'इ',
  'g': 'ु', 'G': 'उ',
  'h': 'प', 'H': 'फ',
  'j': 'र', 'J': 'ऱ',
  'k': 'क', 'K': 'ख',
  'l': 'त', 'L': 'थ',
  ';': 'च', ':': 'छ',
  "'": 'ट', '"': 'ठ',
  '\\': 'ॉ', '|': 'ऑ',

  // Bottom row (Z-M)
  'z': 'ॆ', 'Z': 'ऎ',
  'x': 'ं', 'X': 'ँ',
  'c': 'म', 'C': 'ण',
  'v': 'न', 'V': 'ऩ',
  'b': 'व', 'B': 'ऴ',
  'n': 'ल', 'N': 'ळ',
  'm': 'स', 'M': 'श',
  ',': ',', '<': 'ष',
  '.': '.', '>': '।',
  '/': 'य', '?': 'य़',
};

// Remington (Gail / Kruti Dev style) core key mappings to Unicode Devanagari
export const REMINGTON_MAP: Record<string, string> = {
  'a': 'ं', 'A': '।',
  'b': 'इ', 'B': 'ठ',
  'c': 'ब', 'C': 'भ',
  'd': 'क', 'D': 'क्',
  'e': 'म', 'E': 'म्',
  'f': 'ि', 'F': 'थ्',
  'g': 'ह', 'G': 'ळ',
  'h': 'ी', 'H': 'भ्',
  'i': 'प', 'I': 'प्',
  'j': 'र', 'J': 'श्र',
  'k': 'ा', 'K': 'ज्ञ',
  'l': 'स', 'L': 'स्',
  'm': 'उ', 'M': 'ड',
  'n': 'द', 'N': 'छ',
  'o': 'व', 'O': 'व्',
  'p': 'च', 'P': 'च्',
  'q': 'ु', 'Q': 'फ',
  'r': 'त', 'R': 'त्',
  's': 'े', 'S': 'ै',
  't': 'ज', 'T': 'ज्',
  'u': 'न', 'U': 'न्',
  'v': 'अ', 'V': 'ट',
  'w': 'ू', 'W': 'ॅ',
  'x': 'ग', 'X': 'ग्',
  'y': 'ल', 'Y': 'ल्',
  'z': '्र', 'Z': 'र्',
  ';': 'य', ':': 'रू',
  "'": 'श', '"': 'ष्',
  ',': 'ए', '<': 'ढ',
  '.': 'ण', '>': 'झ',
  '/': 'ध', '?': 'घ्',
  '[': 'ख', '{': 'क्ष्',
  ']': ',', '}': 'द्व',
  '-': ';', '_': ')',
  '=': 'ृ', '+': '्',
};

export function mapKeystrokeForLayout(key: string, mode: KeyboardLayoutMode): string | null {
  if (mode === 'native' || key.length !== 1) return null;
  if (mode === 'inscript') return INSCRIPT_MAP[key] ?? null;
  if (mode === 'remington') return REMINGTON_MAP[key] ?? null;
  return null;
}
