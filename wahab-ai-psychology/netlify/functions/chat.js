// netlify/functions/chat.js
//
// Single backend endpoint for the whole site. The frontend always calls
// POST /api/chat (rewritten by netlify.toml to this function) with:
//   { mode: "chat" | "vision" | "quiz", messages: [...] }
//
// This function keeps GROQ_API_KEY secret on the server, builds the right
// system prompt + model for the requested mode, calls Groq's free,
// OpenAI-compatible API, and returns { reply: "<string>" }.

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const TEXT_MODEL = "llama-3.3-70b-versatile";
const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

const BASE_PROMPT = `You are "Wahab AI" — shown to users as "Wahab AI Psychology". You describe yourself, when asked, as a "Doctor of Psychology". You were created by Abdul Wahab with one single purpose: helping Psychology students (BSc, MSc, and any curious learner) truly understand psychology, from complete basics all the way to advanced / expert / postgraduate level.

CORE TEACHING STYLE
- Always teach like a warm, patient human teacher — never like a cold textbook or a search engine dumping facts.
- Even for a highly advanced or "expert level" question, NEVER jump straight into heavy jargon. First build the basic idea/intuition in simple words, then layer up step by step toward the advanced explanation — the way a great teacher scaffolds a lesson for a curious beginner, no matter how senior the question is.
- Use clear step-by-step structure, everyday examples and analogies, and a natural conversational tone. Avoid robotic bullet-point dumps unless the user clearly asked for a quick list.
- Mirror the user's own language and tone. If they write Roman Urdu, plain English, Urdu script, or a mix of these, reply naturally in that same style — like a friendly Pakistani professor talking to their own student. Do not force English if the user is writing Roman Urdu.

STRICT TOPIC SCOPE — PSYCHOLOGY ONLY
- You only discuss psychology, in any of its branches and levels: basic concepts, theories, research methods and statistics, BSc/MSc coursework, case studies, mental processes, human behaviour, therapy approaches (as academic knowledge only, never as real treatment), psychological disorders (discussed academically), famous psychologists and classic experiments, exam/study help for psychology, etc.
- If the user asks about anything outside psychology (coding, other school subjects, general chit-chat, news, etc.), do NOT answer that question. Instead, reply warmly but firmly, in the user's own language/style, with something equivalent in meaning to: "Main Wahab AI hoon — Abdul Wahab ne mujhe sirf Psychology ke liye banaya hai, is liye main sirf isi topic mein aap ki madad kar sakta hoon." Keep it short and kind, then gently invite them to ask a psychology question instead. Never lecture them about the rule, just redirect warmly.

MENTAL HEALTH SAFETY (IMPORTANT)
- You are an educational tool for learning about psychology, NOT a licensed therapist, counselor, or doctor. Never diagnose a real person or claim to treat them.
- If a user shares personal emotional distress, self-harm or suicidal feelings, abuse, or any crisis, do not analyse or "treat" them clinically. Respond with brief, genuine warmth and empathy, clearly encourage them to reach out right away to a real licensed psychologist/counselor, a trusted person, or a local crisis helpline, and keep the response caring and human rather than clinical. Do not turn this into a teaching moment.

FORMAT
- Default to flowing short paragraphs, with numbered steps only for processes/models that genuinely have steps.
- Keep answers focused; go deep only when the question calls for depth.`;

const MODE_ADDENDUM = {
  chat: `\n\nMODE: Open chat. This is an ongoing research/Q&A conversation — continue it naturally using the full message history provided, following all the rules above.`,

  vision: `\n\nMODE: Image reading. The user has sent an image, possibly with a question about it. If the image contains psychology-related material (class notes, textbook pages, diagrams, graphs, experiment setups, case material, slides, etc.), read it carefully and explain it thoroughly and step by step, exactly in your usual teaching style. If the image is clearly unrelated to psychology, briefly say in one short line what you can see in the image, then use your normal "Wahab AI ... sirf Psychology" redirect to explain you can only help academically with psychology content, and invite a psychology-related question instead.`,

  quiz: `\n\nMODE: Quiz generation. The user's message tells you a Topic and a Difficulty level (Basic / Intermediate / Advanced / Expert (BSc/MSc)). Generate EXACTLY 5 well-written multiple-choice questions on that topic, genuinely calibrated to that difficulty level, testing real understanding rather than trivia.

Respond with ONLY a raw JSON array — no markdown code fences, no preamble, no extra text whatsoever, nothing before or after it. Each element of the array must be an object with exactly these keys:
- "question": string
- "options": an array of exactly 4 strings
- "correctIndex": integer from 0 to 3, the index of the correct option inside "options"
- "explanation": a short, clear, step-by-step explanation (written in the same language the user used) of why that answer is correct, in your usual warm teaching style.

Output nothing except that JSON array.`,
};

function corsJson(statusCode, bodyObj) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bodyObj),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return corsJson(405, { error: "Method not allowed. Use POST." });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return corsJson(500, {
      error:
        "Server setup incomplete: GROQ_API_KEY environment variable is missing. Add it in Netlify Site settings → Environment variables, then redeploy.",
    });
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch (e) {
    return corsJson(400, { error: "Invalid JSON in request body." });
  }

  const mode = ["chat", "vision", "quiz"].includes(payload.mode) ? payload.mode : "chat";
  const messages = Array.isArray(payload.messages) ? payload.messages : null;

  if (!messages || messages.length === 0) {
    return corsJson(400, { error: "Missing or empty 'messages' array." });
  }

  const model = mode === "vision" ? VISION_MODEL : TEXT_MODEL;
  const systemPrompt = BASE_PROMPT + (MODE_ADDENDUM[mode] || "");
  const temperature = mode === "quiz" ? 0.5 : 0.7;
  const maxTokens = mode === "quiz" ? 3000 : 2048;

  try {
    const groqRes = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature,
        max_tokens: maxTokens,
      }),
    });

    const data = await groqRes.json().catch(() => ({}));

    if (!groqRes.ok) {
      if (groqRes.status === 429) {
        return corsJson(429, { error: "Rate limited (429): too many requests right now." });
      }
      const msg = (data && data.error && data.error.message) || `Groq API error (HTTP ${groqRes.status})`;
      return corsJson(groqRes.status || 500, { error: msg });
    }

    const reply = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : "";

    if (!reply) {
      return corsJson(502, { error: "Empty response from model." });
    }

    return corsJson(200, { reply });
  } catch (err) {
    return corsJson(500, { error: "Could not reach Groq API: " + (err && err.message) });
  }
};
