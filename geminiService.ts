
import { GoogleGenAI, Type } from "@google/genai";
import { CampaignConfig, GeneratedCampaign, OptimizationAdvice } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCampaignContent = async (config: CampaignConfig): Promise<GeneratedCampaign> => {
  const isNewsletter = config.campaignType === 'newsletter';
  
  const prompt = `
    You are an expert marketing copywriter specializing in the Construction and Home Services industry (Trade: ${config.industry}).
    
    Task: Create a ${isNewsletter ? 'single high-converting email/newsletter' : '3-part email drip sequence'} for the following business.
    
    Business Name: ${config.clientName}
    Location/Service Area: ${config.location}
    Target Audience: ${config.audience}
    Service/Topic: ${config.topic}
    Tone: ${config.tone}
    
    Requirements:
    - Output MUST be valid JSON matching the provided schema.
    - The 'body' field MUST be formatted as HTML (using <div>, <p>, <ul>, <li>, <strong>, etc.).
    - Use inline CSS in the HTML for basic styling (e.g., style="color: #333; line-height: 1.6;").
    - Make the design clean, trustworthy, and professional, suitable for a contractor or tradesperson.
    - Focus on reliability, local expertise, quality of workmanship, and solving specific homeowner/business headaches.
    - Mention the location (${config.location}) naturally to boost local relevance (Local SEO).
    - Do NOT include <html>, <head>, or <body> tags in the 'body' field, just the inner content structure.
    
    ${isNewsletter ? `
    For the Newsletter/Blast:
    - Provide 1 strong subject line that drives open rates (e.g., questions, urgency, local relevance).
    - Provide a catchy preheader text.
    - Body should include: Friendly Greeting, Problem/Pain Point, The Solution (Your Service), Social Proof (mentioning satisfied neighbors in ${config.location} or quality guarantee), and a Clear Call to Action (e.g., "Book a Free Estimate").
    ` : `
    For the Drip Sequence:
    - Email 1: The Hook/Introduction (Focus on the problem they might be facing and your local presence in ${config.location}).
    - Email 2: The Value/Education (Why this maintenance/service matters, tips to avoid disaster).
    - Email 3: The Offer/Close (Limited time slot, seasonal discount, or urgent call to action).
    `}
  `;

  try {
    // Generate marketing campaign content using the recommended gemini-3-flash-preview model.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.8,
        topK: 40,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ['newsletter', 'drip_sequence'] },
            emails: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  subject: { type: Type.STRING },
                  preheader: { type: Type.STRING },
                  body: { type: Type.STRING }
                },
                required: ['subject', 'preheader', 'body']
              }
            }
          },
          required: ['type', 'emails']
        }
      }
    });

    if (!response.text) {
      throw new Error("No content generated");
    }

    return JSON.parse(response.text) as GeneratedCampaign;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate campaign content.");
  }
};

export const generateOptimizationAdvice = async (industry: string, location: string, challenge: string): Promise<OptimizationAdvice[]> => {
  const prompt = `
    You are a senior business consultant and efficiency expert specializing in the ${industry} industry.
    
    The business is located in ${location}.
    
    Current Challenge / Goal: "${challenge || "General operational improvement and efficiency audit"}"
    
    Task: Provide 3 strategic, actionable improvement ideas to help this business scale, save money, or save time.
    
    Requirements:
    - Return a JSON array of 3 objects.
    - Each idea must be specific to ${industry} (e.g., software suggestions, workflow changes, hiring tips).
    - Categorize them as 'Operations', 'Marketing', 'Financial', or 'Technology'.
    - Assign an impact level (High, Medium, Low).
    - Provide a brief description and 3 specific bullet points for action items.
  `;

  try {
    // Generate business optimization advice using the recommended gemini-3-flash-preview model.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING, enum: ['Operations', 'Marketing', 'Financial', 'Technology'] },
              impact: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
              description: { type: Type.STRING },
              actionItems: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ['title', 'category', 'impact', 'description', 'actionItems']
          }
        }
      }
    });

    if (!response.text) {
      throw new Error("No advice generated");
    }
    
    return JSON.parse(response.text) as OptimizationAdvice[];
  } catch (error) {
    console.error("Gemini Optimization API Error:", error);
    throw new Error("Failed to generate optimization advice.");
  }
};
