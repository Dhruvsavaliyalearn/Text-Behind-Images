export enum FontStyle {
  MODERN_SANS = 'MODERN_SANS',
  CLASSIC_SERIF = 'CLASSIC_SERIF',
  HANDWRITTEN = 'HANDWRITTEN',
  NEON = 'NEON',
  GRAFFITI = 'GRAFFITI',
  CINEMATIC = 'CINEMATIC',
  RETRO_70S = 'RETRO_70S',
  GOTHIC = 'GOTHIC',
  MINIMALIST = 'MINIMALIST',
  COMIC = 'COMIC',
  GLITCH = 'GLITCH',
  BOLD_SLAB = 'BOLD_SLAB'
}

export enum TextPosition {
  CENTER = 'CENTER',
  UPPER_THIRD = 'UPPER_THIRD',
  LOWER_THIRD = 'LOWER_THIRD',
  HUGE_BACKGROUND = 'HUGE_BACKGROUND'
}

export interface GenerationOptions {
  text: string;
  fontStyle: FontStyle;
  color: string;
  position: TextPosition;
  subject?: string;
}

export interface ImageState {
  original: string | null; // base64
  generated: string | null; // base64
  mimeType: string;
}

export interface ImageAnalysisResult {
  subject: string;
  caption: string;
  fontStyle: FontStyle;
  color: string;
}

// Mapping enums to Gemini prompt descriptions
export const FontPrompts: Record<FontStyle, string> = {
  [FontStyle.MODERN_SANS]: "clean, bold, geometric sans-serif font like Futura or Helvetica",
  [FontStyle.CLASSIC_SERIF]: "elegant, high-contrast luxury serif font like Didot or Bodoni",
  [FontStyle.HANDWRITTEN]: "artistic, flowing brush script or handwritten font",
  [FontStyle.NEON]: "glowing, vibrant cyberpunk neon sign style font",
  [FontStyle.GRAFFITI]: "urban, edgy street art graffiti style lettering",
  [FontStyle.CINEMATIC]: "wide, spaced-out, epic cinematic movie poster font",
  [FontStyle.RETRO_70S]: "funky, bubbly, vintage 70s retro typography with swashes",
  [FontStyle.GOTHIC]: "sharp, medieval, blackletter old english gothic typography",
  [FontStyle.MINIMALIST]: "ultra-clean, thin weight, modern minimalist typography",
  [FontStyle.COMIC]: "bold, outlined, superhero comic book style typography",
  [FontStyle.GLITCH]: "futuristic, corrupted data, digital glitch effect typography",
  [FontStyle.BOLD_SLAB]: "massive, thick, industrial block slab serif typography"
};

export const PositionPrompts: Record<TextPosition, string> = {
  [TextPosition.CENTER]: "centered in the image, ensuring it is strictly behind the main subject",
  [TextPosition.UPPER_THIRD]: "placed in the upper third of the image like a magazine header, behind the subject's head/shoulders",
  [TextPosition.LOWER_THIRD]: "placed in the lower third of the image, behind the foreground elements",
  [TextPosition.HUGE_BACKGROUND]: "filling the entire background with very large text, heavily obscured by the subject"
};