const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Helper to get client only when needed (Lazy Loading)
// This prevents the app from crashing on startup if the key is missing
const getClient = () => {
    const apiKey = process.env.OPENAI_API_KEY;
    
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is missing in .env file");
    }
    
    return new OpenAI({ apiKey });
  };

/**
 * Master AI Handler
 * @param {string} mode - 'PRICING_STRATEGY' | 'LEAD_SCORING' | 'MARKETING_COPY'
 * @param {object} dataContext - The raw data needed for the prompt
 */
exports.getAiRecommendation = async (mode, dataContext) => {
  let systemPrompt = '';
  let userPrompt = '';

  // --------------------------------------
  // MODE 1: PRICING STRATEGY
  // --------------------------------------
  if (mode === 'PRICING_STRATEGY') {
    systemPrompt = `
      You are an expert Real Estate Revenue Manager. 
      Output strictly in JSON format: 
      { "recommendedAction": String, "suggestedPriceAdjustment": Number, "confidenceScore": Number, "reasoning": String, "inventoryStrategy": String }
    `;
    
    userPrompt = `
      Project: ${dataContext.projectName}
      Current Price: ${dataContext.currentPrice}
      Sales (30d): ${dataContext.unitsSoldLast30Days}
      Inventory Left: ${dataContext.percentSold ? (100 - dataContext.percentSold).toFixed(1) : 0}%
      Leads (30d): ${dataContext.newLeadsCount}
      
      Competitors: ${JSON.stringify(dataContext.competitors || [])}
      
      Analyze velocity and scarcity. Recommend price action.
    `;
  } 

  // --------------------------------------
  // MODE 2: LEAD SCORING
  // --------------------------------------
  else if (mode === 'LEAD_SCORING') {
    systemPrompt = `
      You are a Sales Psychologist. Analyze the interaction history. 
      Output strictly in JSON format: 
      { "score": Number (0-100), "buyingIntent": String, "primaryObjection": String, "suggestedNextAction": String }
    `;
    
    userPrompt = `
      Lead Name: ${dataContext.leadName}
      Source: ${dataContext.source}
      
      Timeline:
      ${dataContext.timeline ? dataContext.timeline.map(t => `- ${t.action}: ${t.description}`).join('\n') : 'No history'}
      
      Is this customer serious?
    `;
  }

  // --------------------------------------
  // MODE 3: MARKETING COPY
  // --------------------------------------
  else if (mode === 'MARKETING_COPY') {
    systemPrompt = `
      You are a luxury Real Estate Copywriter. Write a short WhatsApp message (max 50 words). 
      Output strictly in JSON format: { "message": String }
    `;
    
    userPrompt = `
      Customer: ${dataContext.leadName}
      Unit: ${dataContext.unitNumber} (${dataContext.type})
      Features: ${JSON.stringify(dataContext.attributes)}
      
      Tone: Professional, Urgent, Personalized. End with a question.
    `;
  }

  // --------------------------------------
  // EXECUTE
  // --------------------------------------
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview", // Ensure your OpenAI account has access to this, else use gpt-3.5-turbo
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    return JSON.parse(completion.choices[0].message.content);
  } catch (error) {
    console.error(`OpenAI Error [${mode}]:`, error);
    throw new Error("AI Service Failed to generate response");
  }
};