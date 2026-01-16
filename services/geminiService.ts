
import { GoogleGenAI } from "@google/genai";
import { SearchParams } from "../types.ts";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const identifyComponent = async (params: SearchParams) => {
  const { marking, packageType, image } = params;

  const prompt = `
    Identify this electronic component based on the following information:
    - Markings: ${marking || 'Not provided'}
    - Package Type: ${packageType || 'Not provided'}
    ${image ? 'An image of the component is also provided.' : ''}

    Please provide:
    1. Exact Manufacturer Part Number (MPN).
    2. Manufacturer name.
    3. Component Category.
    4. Functional description.
    5. Key specs.
    6. Datasheet link if available.
  `;

  const contents: any = { parts: [{ text: prompt }] };
  
  if (image) {
    const matches = image.match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (matches) {
      contents.parts.push({
        inlineData: {
          mimeType: matches[1],
          data: matches[2],
        },
      });
    }
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contents,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const text = response.text || "No data.";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri,
      }));

    return { text, sources };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
