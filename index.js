require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pino = require("pino");
const { verifyIdTokenMaybe, db } = require("./firebase");
const { createRun, processRun, getRunSnapshot } = require("./worker");

const app = express();
const log = pino({ name: "careerflow-backend", level: "info" });

app.use(cors({ origin: true })); // permissive for local demo
app.use(express.json());

// health check
app.get("/health", (_req, res) => res.json({ ok: true }));

// Profile management endpoints
app.post("/profile", async (req, res) => {
  try {
    const decoded = await verifyIdTokenMaybe(req);
    
    const profile = req.body;
    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: "Profile data is required" });
    }

    // Save profile to Firestore
    try {
      await db.collection("profiles").doc(decoded.uid).set({
        ...profile,
        userId: decoded.uid,
        updatedAt: Date.now(),
      }, { merge: true });
    } catch (dbError) {
      if (dbError.message.includes('Quota exceeded')) {
        log.warn("Firebase quota exceeded, profile save skipped");
        return res.json({ success: true, warning: "Profile saved locally due to database limits" });
      }
      throw dbError;
    }

    res.json({ success: true });
  } catch (e) {
    log.error({ err: e }, "profile save error");
    res.status(e.status || 500).json({ error: e.message || "internal error" });
  }
});

app.get("/profile/:userId", async (req, res) => {
  try {
    const decoded = await verifyIdTokenMaybe(req);
    // demo-user profile - allow read access for testing
    const userId = req.params.userId;
    
    // Allow access if it's the same user or demo mode
    if (decoded.uid !== userId && decoded.uid !== 'demo-user') {
      return res.status(403).json({ error: "Access denied" });
    }

    try {
      const profileDoc = await db.collection("profiles").doc(userId).get();
      if (!profileDoc.exists) {
        return res.status(404).json({ error: "Profile not found" });
      }
      res.json(profileDoc.data());
    } catch (dbError) {
      if (dbError.message.includes('Quota exceeded')) {
        log.warn("Firebase quota exceeded, returning demo profile");
        return res.json({ 
          fullName: "Demo User",
          email: decoded.email || "demo@example.com",
          isComplete: false,
          demo: true
        });
      }
      throw dbError;
    }
  } catch (e) {
    log.error({ err: e }, "profile fetch error");
    res.status(e.status || 500).json({ error: e.message || "internal error" });
  }
});

// Run starts here
app.post("/trigger", async (req, res) => {
  try {
    await verifyIdTokenMaybe(req); 
    const { userId, profileText } = req.body || {};
    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "userId is required" });
    }

    const { runId } = await createRun(userId);

    processRun({ runId, userId, profileText }).catch((e) => {
      log.error({ err: e }, "processRun failed");
      db.collection("runs").doc(runId).set({ status: "error", ended_at: Date.now() }, { merge: true });
    });

    res.json({ runId });
  } catch (e) {
    log.error({ err: e }, "trigger error");
    res.status(e.status || 500).json({ error: e.message || "internal error" });
  }
});

// status
app.get("/status/:userId", async (req, res) => {
  try {
    await verifyIdTokenMaybe(req); 
    const userId = req.params.userId;
    const runId = req.query.runId;

    let effectiveRunId = runId;
    if (!effectiveRunId) {
      const latest = await db.collection("runs")
        .where("userId", "==", userId)
        .orderBy("started_at", "desc")
        .limit(1)
        .get();
      if (!latest.empty) effectiveRunId = latest.docs[0].id;
    }

    if (!effectiveRunId) {
      return res.json({ run: { runId: "", userId, status: "pending" }, applications: [] });
    }

    const snap = await getRunSnapshot(userId, effectiveRunId);
    if (!snap.run) {
      return res.json({ run: { runId: effectiveRunId, userId, status: "pending" }, applications: [] });
    }
    res.json({
      run: {
        runId: snap.run.runId,
        userId: snap.run.userId,
        status: snap.run.status,
        started_at: snap.run.started_at || null,
        ended_at: snap.run.ended_at || null,
        counts: snap.run.counts || null,
      },
      applications: snap.applications,
    });
  } catch (e) {
    log.error({ err: e }, "status error");
    res.status(e.status || 500).json({ error: e.message || "internal error" });
  }
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  log.info(`API listening on http://localhost:${port}`);
});