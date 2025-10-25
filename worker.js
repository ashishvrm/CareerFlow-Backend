const { scoreAndGenerate, generateApplicationSummary } = require("./aiService");
const { loadMockJobs } = require("./mockJobs");
const { db } = require("./firebase");

async function createRun(userId) {
  const { nanoid } = await import("nanoid");
  const runId = `run_${Date.now()}_${nanoid(6)}`;
  
  try {
    const ref = db.collection("runs").doc(runId);
    await ref.set({
      userId,
      status: "running",
      started_at: Date.now(),
      counts: { total: 0, success: 0, failed: 0 },
    });
    return { runId, ref };
  } catch (error) {
    console.warn("Firebase quota exceeded, using in-memory run:", error.message);
    // Return a mock run object for demo purposes
    return { runId, ref: null };
  }
}

async function updateRunSummary(runId, patch) {
  try {
    await db.collection("runs").doc(runId).set(patch, { merge: true });
  } catch (error) {
    console.warn("Firebase quota exceeded, skipping run update:", error.message);
  }
}

async function upsertApplication(doc) {
  try {
    const ref = db.collection("applications").doc(doc.applicationId);
    await ref.set(doc, { merge: true });
    return ref;
  } catch (error) {
    console.warn("Firebase quota exceeded, skipping application update:", error.message);
    return null;
  }
}

async function getRunSnapshot(userId, runId) {
  let run;
  let appsSnap;
  
  try {
    const runDoc = await db.collection("runs").doc(runId).get();
    run = runDoc.exists ? { runId, ...runDoc.data() } : null;

    try {
      appsSnap = await db
        .collection("applications")
        .where("userId", "==", userId)
        .where("runId", "==", runId)
        .orderBy("timestamps.updated", "desc")
        .limit(50)
        .get();
    } catch (indexError) {
      // Fallback: query without orderBy if index doesn't exist
      console.warn('[Firestore] Composite index not found, using fallback query:', indexError.message);
      appsSnap = await db
        .collection("applications")
        .where("userId", "==", userId)
        .where("runId", "==", runId)
        .limit(50)
        .get();
    }
  } catch (quotaError) {
    console.warn("Firebase quota exceeded, returning demo data:", quotaError.message);
    // Return mock data for demo purposes
    run = {
      runId,
      userId,
      status: "running",
      started_at: Date.now() - 30000, // 30 seconds ago
      counts: { total: 5, success: 2, failed: 1 }
    };
    appsSnap = { docs: [] }; // Empty applications for now
  }

  const applications = appsSnap.docs.map(d => {
    const a = d.data();
    return {
      jobId: a.jobId,
      title: a.title,
      company: a.company,
      status: a.status,
      match_score: a.match_score,
      updatedAt: a.timestamps?.updated || a.timestamps?.created || null,
      error: a.error || null,
      summary: a.summary || null, // Include AI-generated summary
    };
  });

  return { run, applications };
}

async function processRun({ runId, userId, profileText }) {
  const jobs = loadMockJobs();
  await updateRunSummary(runId, { counts: { total: jobs.length, success: 0, failed: 0 } });

  for (const job of jobs) {
    const applicationId = `${runId}_${job.jobId}`;
    // pending
    await upsertApplication({
      applicationId,
      runId,
      userId,
      jobId: job.jobId,
      title: job.title,
      company: job.company,
      status: "pending",
      timestamps: { created: Date.now(), updated: Date.now() },
    });

    // scoring
    await upsertApplication({
      applicationId,
      status: "scoring",
      timestamps: { updated: Date.now() },
    });

    let ai;
    try {
      ai = await scoreAndGenerate({ profile: profileText || "", job: job.jd_text || "" });
    } catch (e) {
      ai = { match_score: 0, reasons: ["AI error"], answers: {} };
    }

    // generating
    await upsertApplication({
      applicationId,
      status: "generating",
      match_score: ai.match_score,
      reasons: ai.reasons,
      answers: ai.answers,
      timestamps: { updated: Date.now() },
    });

    // Generate AI summary evaluation
    let summary = "";
    try {
      summary = await generateApplicationSummary({
        profile: profileText || "",
        job: job.jd_text || "",
        matchScore: ai.match_score
      });
    } catch (e) {
      console.warn("Summary generation failed:", e.message);
      summary = "Application submitted. Evaluation pending.";
    }

    // simulate applying
    await new Promise(r => setTimeout(r, 500));

    const success = Math.random() > 0.08; 
    await upsertApplication({
      applicationId,
      status: success ? "success" : "failure",
      error: success ? null : "Network/connector error (simulated)",
      summary: summary, // Add the AI-generated short summary - for demo only, can be improvised alot
      timestamps: { updated: Date.now() },
    });

    try {
      await db.runTransaction(async (tx) => {
        const ref = db.collection("runs").doc(runId);
        const snap = await tx.get(ref);
        const data = snap.data();
        const counts = data.counts || { total: jobs.length, success: 0, failed: 0 };
        if (success) counts.success += 1; else counts.failed += 1;
        tx.set(ref, { counts }, { merge: true });
      });
    } catch (txError) {
      console.warn("Firebase transaction failed (offline mode), skipping counter update:", txError.message);
      // testing testing .. fixing errors
    }
  }

  await updateRunSummary(runId, { status: "done", ended_at: Date.now() });
}

module.exports = {
  createRun,
  processRun,
  getRunSnapshot,
};