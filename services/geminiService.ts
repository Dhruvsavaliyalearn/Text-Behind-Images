import { GoogleGenAI, Modality, Type } from "@google/genai";
import { GenerationOptions, FontPrompts, PositionPrompts, FontStyle, ImageAnalysisResult } from "../types";

// Helper to get the API key safely
const getApiKey = (): string => {
  const key = process.env.API_KEY;
  if (!key) {
    console.error("API_KEY is missing from the environment.");
    throw new Error("API Key not found");
  }
  return key;
};

/**
 * Generates an edited version of the image with text placed behind the subject.
 */
export const generateTextBehindImage = async (
  imageBase64: string,
  mimeType: string,
  options: GenerationOptions
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  const fontDesc = FontPrompts[options.fontStyle];
  const posDesc = PositionPrompts[options.position];
  const subjectTarget = options.subject && options.subject.trim() !== '' ? options.subject : "main foreground subject";
  
  // Construct a precise prompt for the editing task
  const prompt = `
    Edit this image to place the text "${options.text}" BEHIND the ${subjectTarget}. 
    It acts like a magazine cover or a poster where the ${subjectTarget} obscures part of the text.
    
    Style Details:
    - Font: Use a ${fontDesc}.
    - Color: The text color should be ${options.color}.
    - Position: ${posDesc}.
    - Depth: Ensure accurate segmentation so the ${subjectTarget} is clearly in front of the text. 
    - Lighting: Match the lighting of the text to the scene environment.
    
    Do not change the subject or the background scenery, only insert the text layer between them.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: imageBase64,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts && parts.length > 0) {
        // Check for inline data (standard for this model/sdk version for images)
        const part = parts[0];
        if (part.inlineData && part.inlineData.data) {
            return part.inlineData.data;
        }
    }
    
    throw new Error("No image data returned from Gemini.");

  } catch (error) {
    console.error("Gemini Image Generation Error:", error);
    throw error;
  }
};

/**
 * Analyzes the image to suggest subject, caption, style, and color.
 */
export const analyzeImage = async (
  imageBase64: string,
  mimeType: string
): Promise<ImageAnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: imageBase64,
              mimeType: mimeType,
            },
          },
          {
            text: `Analyze this image and suggest the best settings for a "Text Behind Image" design.
            1. Identify the main foreground subject (e.g., "woman in red dress", "sports car").
            2. Create a short, punchy 1-2 word caption (e.g., "VOGUE", "SPEED", "NATURE").
            3. Choose the most appropriate FontStyle from the provided list that matches the image vibe.
            4. Pick a hex color for the text that contrasts well with the background but complements the palette.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: {
              type: Type.STRING,
              description: "The specific main subject to layer text behind.",
            },
            caption: {
              type: Type.STRING,
              description: "A short, high-impact 1-2 word caption.",
            },
            fontStyle: {
              type: Type.STRING,
              enum: Object.values(FontStyle),
              description: "The best matching font style enum.",
            },
            color: {
              type: Type.STRING,
              description: "A contrasting hex color code (e.g. #FF0000).",
            },
          },
          required: ["subject", "caption", "fontStyle", "color"],
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No analysis returned");
    
    return JSON.parse(jsonText) as ImageAnalysisResult;
  } catch (error) {
    console.error("Image Analysis Error:", error);
    // Fallback default
    return {
      subject: "foreground subject",
      caption: "EPIC",
      fontStyle: FontStyle.MODERN_SANS,
      color: "#FFFFFF"
    };
  }
};

/**
 * Legacy: Analyzes the image to suggest a short, punchy caption.
 */
export const suggestCaption = async (
  imageBase64: string, 
  mimeType: string
): Promise<string> => {
  // This is kept for backward compatibility if needed, but analyzeImage is preferred.
  const result = await analyzeImage(imageBase64, mimeType);
  return result.caption;
};