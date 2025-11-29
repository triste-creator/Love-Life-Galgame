import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CharacterOption, InitResponse, TurnResponse, ResponseTone } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const TEXT_MODEL = "gemini-2.5-flash";
const IMAGE_MODEL = "gemini-2.5-flash-image"; 

// --- Helper: Generate Image ---
export const generateCharacterImage = async (
  baseDescription: string,
  currentAction: string
): Promise<string> => {
  try {
    const prompt = `
      High quality 2D anime concept art sketch, clean lines, detailed character design.
      Character: ${baseDescription}.
      Current Action/Pose: ${currentAction}.
      White or parchment paper background. 
      Focus on the character's upper body and expression. 
      Masterpiece, best quality.
    `;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [{ text: prompt }],
      },
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  } catch (error) {
    console.error("Image generation failed", error);
    // Fallback image if generation fails
    return "https://picsum.photos/800/1200"; 
  }
};

// --- Helper: Generate Cute Background ---
export const generateCuteBackground = async (): Promise<string> => {
  try {
    const prompt = `
      High quality anime wallpaper, landscape view.
      Subject: A cute anime character (random gender/style) in a scenic environment.
      Style: Vibrant, cheerful, detailed, masterpiece, 2D illustration.
      Aspect Ratio: 16:9.
    `;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [{ text: prompt }],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    // Fallback if no image data found
    return "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=1920&auto=format&fit=crop";
  } catch (error) {
    console.warn("Background generation failed, using fallback", error);
    return "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=1920&auto=format&fit=crop"; 
  }
};

// --- Helper: Parse Data URI ---
const parseBase64 = (dataUrl: string) => {
  const matches = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error("Invalid base64 string");
  }
  return { mimeType: matches[1], data: matches[2] };
};

// --- Helper: Initialize Game Data ---
export const initializeGameData = async (
  userInput: string,
  imageBase64?: string | null
): Promise<InitResponse> => {
  
  const systemPrompt = `
    You are a creative director for a romantic anime roleplay game (GalGame).
    Analyze the user's input to create a character profile.
    
    IMPORTANT RULES FOR CHARACTER PERSONALITY:
    1. Regardless of the user's description (e.g., cold, shy, evil), this character MUST have a deep, hidden, or overt crush on the user.
    2. The ultimate goal of the character is to guide the user into a romantic relationship (becoming partners/lovers).
    3. The character should be welcoming and inviting in the opening line.

    The user may provide:
    1. A text description.
    2. A reference image.
    3. Both.

    YOUR TASK:
    1. Analyze the input to extract visual features and base personality.
    2. Extract/Invent a Name (in Simplified Chinese).
    3. Create a 'Visual Description': A concise, comma-separated visual tag string in ENGLISH (for the image generator).
    4. Create an 'Opening Line': A friendly, slightly flirtatious greeting starting the conversation (in Simplified Chinese).
    5. Create 3 'Options': Possible responses for the user (in Simplified Chinese) with tones (Positive, Neutral, Negative).
    6. Create a 'Mood Description': A short description of the character's current pose/expression in ENGLISH (e.g., "waving hand, smiling warmly").
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: "Character name in Simplified Chinese" },
      visualDescription: { type: Type.STRING, description: "Detailed physical appearance tags in ENGLISH" },
      openingLine: { type: Type.STRING, description: "Opening dialogue in Simplified Chinese (Welcoming/Flirty)" },
      currentMoodDescription: { type: Type.STRING, description: "Current pose/expression in ENGLISH" },
      options: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "Response option text in Simplified Chinese" },
            tone: { type: Type.STRING, enum: [ResponseTone.Positive, ResponseTone.Neutral, ResponseTone.Negative] }
          },
          required: ["text", "tone"]
        }
      }
    },
    required: ["name", "visualDescription", "openingLine", "options", "currentMoodDescription"]
  };

  const parts: any[] = [{ text: `${systemPrompt}\n\nUser Text Input: ${userInput || "No text provided, rely on image."}` }];
  
  if (imageBase64) {
    try {
      const { mimeType, data } = parseBase64(imageBase64);
      parts.unshift({
        inlineData: {
          mimeType: mimeType,
          data: data
        }
      });
    } catch (e) {
      console.warn("Failed to parse image for prompt, proceeding with text only", e);
    }
  }

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
    }
  });

  const text = response.text;
  if (!text) throw new Error("Failed to generate text");
  return JSON.parse(text) as InitResponse;
};

// --- Helper: Process Turn ---
export const processTurn = async (
  characterName: string,
  history: string[],
  lastUserChoice: string,
  visualDescription: string,
  affection: number,
  consecutiveNegative: number
): Promise<TurnResponse> => {

  const systemPrompt = `
    You are roleplaying as ${characterName} in a romance game. 
    Character Appearance: ${visualDescription}.
    
    RELATIONSHIP STATUS:
    - Affection Level: ${affection} / 100.
    - Consecutive Negative Responses: ${consecutiveNegative}.

    CORE BEHAVIOR RULES:
    1. You deeply like the user. Your goal is to become their lover.
    2. Adapt your reaction based on 'Affection' and 'Consecutive Negative Responses':
    
       [HIGH AFFECTION > 80]:
       - You are deeply in love.
       - Actively propose intimate romantic scenarios (dating, kissing, holding hands, physical touch).
       - Visuals should be blushing, close-up, or loving eyes.
    
       [MEDIUM AFFECTION 40-79]:
       - You are interested and flirty.
       - Try to deepen the bond through conversation.
       - Visuals should be smiling or winking.
    
       [LOW AFFECTION < 40 or Consecutive Negative < 5]:
       - You are sad or trying hard to win them back.
       - Visuals should be worried or pouting.

       [CRITICAL STATE: Consecutive Negative >= 5]:
       - The user has been repeatedly mean. 
       - Drastically drop your attitude. You are either heartbroken (crying) or angry/cold (yandere).
       - Visuals should be crying or dark/shadowed face.

    3. Reply to the user in Simplified Chinese.
    4. Provide 3 new response options (in Simplified Chinese) that correspond to Positive, Neutral, and Negative tones.
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      reply: { type: Type.STRING, description: "Character reply in Simplified Chinese. If Affection > 80, include romantic advances." },
      visualCue: { type: Type.STRING, description: "Action/Expression description in ENGLISH for image generator (e.g. 'blushing face close up', 'crying tears')" },
      options: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "Response option text in Simplified Chinese" },
            tone: { type: Type.STRING, enum: [ResponseTone.Positive, ResponseTone.Neutral, ResponseTone.Negative] }
          },
          required: ["text", "tone"]
        }
      }
    },
    required: ["reply", "visualCue", "options"]
  };

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: `
      ${systemPrompt}
      
      User's Last Input: "${lastUserChoice}"
      
      Conversation History:
      ${history.slice(-5).join("\n")}
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
    }
  });

  const text = response.text;
  if (!text) throw new Error("Failed to generate text");
  return JSON.parse(text) as TurnResponse;
};