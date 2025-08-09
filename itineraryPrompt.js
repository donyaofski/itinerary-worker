// itineraryPrompt.js
// prompt builder and LLM caller.
// Uses OpenAI Chat Completions (v1/chat/completions) — replace model as needed.

const OPENAI_API_KEY = OPENAI_API_KEY_ENV();

export async function callLLMForItinerary({ destination, durationDays, jobId }) {
  const prompt = buildPrompt(destination, durationDays, jobId);

  const body = {
    model: 'gpt-4o-mini', // change if you prefer other model
    messages: [
      { role: 'system', content: 'You are an assistant that outputs strict JSON following the schema described.' },
      { role: 'user', content: prompt }
    ],
    temperature: 0.2,
    max_tokens: 1200
  };

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`LLM call failed: ${res.status} ${txt}`);
  }
  const json = await res.json();
  // Expect the assistant to return a message with itinerary JSON
  const assistant = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
  if (!assistant) throw new Error('LLM returned no content');

  // try parse JSON out of assistant content (robustly)
  const parsed = extractFirstJson(assistant);
  if (!parsed) {
    throw new Error('Failed to parse JSON from LLM response');
  }

  // optional: you could validate the structure here (Zod etc). For now return parsed.
  return parsed;
}

function buildPrompt(destination, durationDays, jobId) {
  return `
Generate a travel itinerary for "${destination}" for ${durationDays} days.
Return EXACTLY a single JSON object and nothing else, matching this schema:

{
  "status": "completed",
  "destination": "destination string",
  "durationDays": integer,
  "createdAt": "ISO timestamp string",
  "completedAt": "ISO timestamp string (or null)",
  "itinerary": [
    {
      "day": 1,
      "theme": "Short theme text",
      "activities": [
        { "time": "Morning|Afternoon|Evening", "description": "text", "location": "text" }
      ]
    }
    // ... for each day
  ],
  "error": null
}

Constraints:
- Use short, clear descriptions.
- For each day include 3 activities (Morning, Afternoon, Evening).
- Use real-sounding locations and brief tips where appropriate.
- Keep JSON valid: no trailing commas, no extra text.
- createdAt should be current ISO timestamp; completedAt should be ISO timestamp or null.
- Do not include markdown or explanation. Only the JSON object.

Job metadata: ${jobId}
Destination: ${destination}
Days: ${durationDays}
  `;
}

// small utility to find first JSON object in text
function extractFirstJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  const maybe = text.slice(start, end + 1);
  try {
    return JSON.parse(maybe);
  } catch (e) {
    // if parse fails, try a safer extraction — but for now return null
    return null;
  }
}

function OPENAI_API_KEY_ENV() {
  const v = GLOBALS.OPENAI_API_KEY;
  if (!v) throw new Error('Missing OPENAI_API_KEY env/secret.');
  return v;
}

// same approach as firestore to read globals
const GLOBALS = (typeof GLOBAL_THIS !== 'undefined' && GLOBAL_THIS.__env__) ? GLOBAL_THIS.__env__ : (self.__env__ || {});
