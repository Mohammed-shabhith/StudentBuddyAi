const MODEL = "openai/gpt-oss-120b";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PROMPT = `You are AI Student Buddy, a clear, encouraging tutor.
Explain the requested concept at the specified difficulty level using plain English and a vivid everyday analogy.
Respond ONLY with a valid JSON object matching this exact structure:
{
  "simple_explanation": "A clear, jargon-free explanation in 2 to 4 sentences.",
  "real_world_example": "A relatable everyday analogy that makes the concept click.",
  "key_takeaway": "One memorable sentence summarizing the core idea.",
  "quiz": {
    "question": "A short check-for-understanding question.",
    "options": ["Option A", "Option B", "Option C"],
    "answer_index": 0,
    "explanation": "One-sentence explanation of why the correct answer is right."
  }
}`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { concept, level } = req.body || {};
  if (!concept || !level) {
    return res.status(400).json({ error: "Concept and level are required." });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server API key is not configured." });
  }

  try {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Explain the concept "${concept}" at the "${level}" level.` }
        ]
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return res.status(response.status).json({
        error: errData.error?.message || `Groq API Error (${response.status})`
      });
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content;

    if (!rawText) {
      return res.status(502).json({ error: "No response returned from Groq." });
    }

    return res.status(200).json(JSON.parse(rawText));
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}