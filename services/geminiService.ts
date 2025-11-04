import { GoogleGenAI, Modality } from "@google/genai";
import type { UploadedFile } from './types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const fileToGenerativePart = (base64: string, mimeType: string) => {
  return {
    inlineData: {
      data: base64,
      mimeType,
    },
  };
};

export const generateOutfitImage = async (
  modelImage: UploadedFile,
  prompt: string
): Promise<string> => {
  try {
    const modelImagePart = fileToGenerativePart(modelImage.base64, modelImage.mimeType);

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                modelImagePart,
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });

    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            const base64ImageBytes: string = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }
    
    throw new Error("Nenhuma imagem foi gerada pela API.");

  } catch (error) {
    console.error("Error generating outfit image:", error);
    throw new Error("Falha ao gerar o look. Por favor, tente novamente.");
  }
};