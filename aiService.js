const { GoogleGenerativeAI } = require("@google/generative-ai");

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("[ai] No GEMINI_API_KEY set. Will fall back to heuristic.");
}

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// small, deterministic fallback for when key is missing
function heuristic(profile, job) {
  const p = profile.toLowerCase();
  const j = job.toLowerCase();
  const terms = ["react", "typescript", "node", "frontend", "manager"];
  let score = 0;
  terms.forEach(t => {
    if (p.includes(t) && j.includes(t)) score += 20;
  });
  score = Math.max(0, Math.min(100, score));
  return {
    match_score: score,
    reasons: [
      score >= 40 ? "Profile keywords overlap job needs" : "Limited overlap found",
      "Fallback heuristic used (no LLM)",
      "Short demo justification"
    ],
    answers: {
      why_company: "I'm excited by the mission and the chance to improve auto-apply workflows responsibly.",
      relevant_experience: "Built frontend systems with React/TypeScript and led small engineering teams.",
      impact_example: "Shipped features that improved application throughput and reduced time-to-apply."
    }
  };
}

function safeJsonPick(text) {
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) throw new Error("no-json");
    const picked = text.slice(start, end + 1);
    return JSON.parse(picked);
  } catch (e) {
    return null;
  }
}

async function scoreAndGenerate({ profile, job }) {
  const maxChars = 3000;
  const prunedProfile = profile.slice(0, maxChars);
  const prunedJob = job.slice(0, maxChars);

  if (!genAI) return heuristic(prunedProfile, prunedJob);

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

  const system = `You are a strict job-fit evaluator.
Return ONLY JSON with this shape:
{
  "match_score": number (0..100),
  "reasons": string[3],
  "answers": {
    "why_company": string,
    "relevant_experience": string,
    "impact_example": string
  }
}
Rules:
- Be truthful. Do not invent credentials or employers.
- Keep each answer <= 600 characters.
- No markdown, no commentary, just JSON.`;

  const user = `PROFILE:
${prunedProfile}

JOB:
${prunedJob}`;

  try {
    const resp = await model.generateContent([
      { role: "system", parts: [{ text: system }] },
      { role: "user", parts: [{ text: user }] },
    ]);
    const text = resp.response.text() || "";
    const parsed = safeJsonPick(text);
    if (!parsed || typeof parsed.match_score !== "number") throw new Error("bad-json");

    // Ssanitize
    parsed.match_score = Math.max(0, Math.min(100, Math.round(parsed.match_score)));
    ["why_company", "relevant_experience", "impact_example"].forEach(k => {
      if (parsed.answers && typeof parsed.answers[k] === "string") {
        parsed.answers[k] = parsed.answers[k].slice(0, 600);
      }
    });
    return parsed;
  } catch (e) {
    // Fallback
    return heuristic(prunedProfile, prunedJob);
  }
}

async function generateApplicationSummary({ profile, job, matchScore }) {
  const maxChars = 3000;
  const prunedProfile = profile.slice(0, maxChars);
  const prunedJob = job.slice(0, maxChars);

  if (!genAI) {
    // Enhanced fallback summaries with actionable advice
    if (matchScore >= 80) {
      return "✨ Excellent match! Your profile strongly aligns with this role. Your skills and experience are well-suited for their requirements. To stand out further, consider highlighting 2-3 specific achievements that directly relate to their key responsibilities. This is a high-potential opportunity.";
    } else if (matchScore >= 60) {
      return "💪 Strong match. Your profile meets most key requirements. To improve: emphasize your experience with their core tech stack, quantify your achievements with metrics (e.g., 'improved performance by 40%'), and add any relevant certifications. Consider tailoring your summary to mirror their job description language.";
    } else if (matchScore >= 40) {
      return "⚠️ Moderate match. You have transferable skills but gaps exist. Recommended improvements: add projects demonstrating missing technical skills, highlight soft skills like leadership or collaboration, consider online courses in their required technologies. Focus your application on growth mindset and quick learning ability.";
    } else {
      return "📚 Limited match detected. Your profile needs strengthening for this role. Action items: 1) Build 2-3 portfolio projects using their tech stack, 2) Earn certifications in key missing skills, 3) Gain experience through freelance or open-source work, 4) Target junior-level roles first to build foundation. Consider roles better aligned with current experience.";
    }
  }

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

  const system = `You are an expert career coach providing actionable feedback on job applications.

Provide a 5-8 line evaluation that MUST include:
1. Clear assessment with emoji indicator (✨ excellent 80+, 💪 strong 60-79, ⚠️ moderate 40-59, 📚 needs work <40)
2. Specific strengths matching the role
3. Concrete gaps identified (name specific skills, technologies, or qualifications missing)
4. Actionable improvement recommendations (e.g., "add experience with Python and AWS", "highlight leadership projects", "earn certification in X")

Be direct, honest, and ACTIONABLE. Provide specific skills/technologies to add, not vague advice.
Keep under 600 characters. Return ONLY the summary text, no JSON, no extra formatting.`;

  const user = `PROFILE:
${prunedProfile}

JOB:
${prunedJob}

MATCH SCORE: ${matchScore}/100

Evaluate this application with specific, actionable improvement advice.`;

  try {
    const resp = await model.generateContent([
      { role: "system", parts: [{ text: system }] },
      { role: "user", parts: [{ text: user }] },
    ]);
    const text = (resp.response.text() || "").trim();
    
    // Sanitize and limit length
    const summary = text.slice(0, 600);
    return summary || "Application submitted. Evaluation pending.";
  } catch (e) {
    console.warn("[ai] Summary generation failed:", e.message);
    // Enhanced fallback with actionable advice
    if (matchScore >= 80) {
      return "✨ Excellent match! Your profile strongly aligns. To stand out: highlight 2-3 quantified achievements matching their key needs.";
    } else if (matchScore >= 60) {
      return "💪 Strong match. Improve by: emphasizing relevant tech stack experience, adding metrics to achievements, and mirroring job description keywords.";
    } else if (matchScore >= 40) {
      return "⚠️ Moderate match. Action items: add projects with missing technologies, highlight transferable skills, consider relevant online courses.";
    } else {
      return "📚 Limited match. Build skills through: portfolio projects in their tech stack, relevant certifications, freelance experience. Consider junior roles first.";
    }
  }
}

module.exports = { scoreAndGenerate, generateApplicationSummary };