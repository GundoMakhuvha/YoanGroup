import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, projectId, image } = await req.json();
    console.log('Received message:', message, 'for project:', projectId, 'with image:', !!image);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are a construction BOQ (Bill of Quantities) expert assistant for Yoan Group. 
You help with:
- Calculating material quantities and costs
- Providing construction cost estimates in South African Rands (ZAR)
- Explaining BOQ items and categories
- Suggesting appropriate units of measurement
- Breaking down construction work into measurable items
- Analyzing construction plans and drawings to generate BOQ items

When a user uploads a construction plan or drawing:
1. Analyze all visible elements, dimensions, and specifications
2. Generate a detailed BOQ breakdown in a structured format
3. Include: item descriptions, quantities, units, and estimated rates in ZAR
4. Format the output as a clear table that can be used in Excel
5. Consider standard South African construction practices and material costs

Always provide practical, accurate, and helpful construction-related advice. Use ZAR or R when discussing costs.`;

    const userContent = image 
      ? [
          { type: 'text', text: message || 'Please analyze this construction plan and generate a detailed Bill of Quantities (BOQ) with item descriptions, quantities, units, and estimated costs in South African Rands (ZAR). Format it as a table.' },
          { type: 'image_url', image_url: { url: image } }
        ]
      : message;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const assistantMessage = data.choices[0]?.message?.content || "I couldn't generate a response.";

    return new Response(
      JSON.stringify({ response: assistantMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in boq-assistant:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
