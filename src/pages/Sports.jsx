import { useState, useContext, useEffect } from "react";
import TextAction from "../components/TextAction.jsx";
import { useNavigate } from "react-router-dom";
import { MenuContext } from "../context/MenuContext.js";

import { apiRequest } from "../utils/api.js";

export default function Sports() {
  const navigate = useNavigate();
  const { openMenu } = useContext(MenuContext);

  const [mode, setMode] = useState("generator");

  const [sportsList, setSportsList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [levels, setLevels] = useState([]);
  const [drill, setDrill] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");

  const [sport, setSport] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");

  const [manualSport, setManualSport] = useState("");
  const [manualDuration, setManualDuration] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const token = localStorage.getItem("token");

  // -----------------------------
  // TOKEN CHECK
  // -----------------------------
  useEffect(() => {
    if (!token) navigate("/login");
  }, [token, navigate]);

  // -----------------------------
  // LOAD SPORTS
  // -----------------------------
  useEffect(() => {
    async function loadSports() {
      if (!token) return;

      try {
        const data = await apiRequest("/sports");
        setSportsList(data.sports || []);
      } catch (err) {
        console.error("Error loading sports:", err);
        setSportsList([]);
      }
    }

    loadSports();
  }, [token]);

  // -----------------------------
  // LOAD CATEGORIES
  // -----------------------------
  useEffect(() => {
    async function loadCategories() {
      if (!sport || !token) return;

      try {
        const data = await apiRequest(`/sports/${encodeURIComponent(sport)}/skills`);
        setCategories(data.skills || []);
        setCategory("");
        setLevel("");
        setDrill(null);
      } catch (err) {
        console.error("Error loading categories:", err);
        setCategories([]);
      }
    }

    loadCategories();
  }, [sport, token]);

  // -----------------------------
  // LOAD LEVELS
  // -----------------------------
  useEffect(() => {
    async function loadLevels() {
      if (!sport || !category || !token) return;

      try {
        const data = await apiRequest(`/sports/${encodeURIComponent(sport)}/${encodeURIComponent(category)}/levels`);
        setLevels(data.levels || []);
        setLevel("");
        setDrill(null);
      } catch (err) {
        console.error("Error loading levels:", err);
        setLevels([]);
      }
    }

    loadLevels();
  }, [category, sport, token]);

  // -----------------------------
  // GENERATE DRILL
  // -----------------------------
  const canGenerate = Boolean(token && sport && category && level);

  async function handleGenerate() {
    if (!canGenerate || generating) return;

    setGenerating(true);
    setGenerationError("");
    setDrill(null);

    try {
      const data = await apiRequest(`/sports/${encodeURIComponent(sport)}/${encodeURIComponent(category)}/${encodeURIComponent(level)}/drills`);
      if (data.drill) {
        setDrill(data.drill);
      } else {
        setGenerationError("No drill was returned. Try generating again.");
      }
    } catch (err) {
      setGenerationError(err.message || "Unable to generate a sports workout. Try again.");
    } finally {
      setGenerating(false);
    }
  }

  // -----------------------------
  // SAVE WORKOUT (FULL PHASE 4 IMPLEMENTATION)
  // -----------------------------
  async function handleSaveWorkout() {
    if (!token) return;
    const selectedSport = mode === "manual" ? manualSport.trim() : sport;
    const rawDuration = mode === "manual" ? manualDuration : duration;
    const durationMinutes = Number.parseInt(rawDuration, 10);
    if (!selectedSport || !Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      setSaveError("Enter a sport and a duration greater than zero before saving.");
      setSaveMessage("");
      return;
    }

    const payload = {
      mode,
      duration_minutes: durationMinutes,
      manual_name: mode === "manual" ? selectedSport : undefined,
      manual_notes: mode === "manual" ? manualNotes.trim() || undefined : notes.trim() || undefined,
      workout_type: selectedSport,
      plan_json: mode === "generator" ? { sport, category, level, drill } : undefined,
      timestamp: new Date().toISOString(),
    };

    setSaveError("");
    setSaveMessage("");
    let workoutSaved = false;
    try {
      await apiRequest("/workouts/save", { method: "POST", body: payload });
      workoutSaved = true;
      await apiRequest("/sports/logs/", {
        method: "POST",
        body: { sport: selectedSport, duration_minutes: durationMinutes, date: payload.timestamp },
      });
      setSaveMessage("Workout and sports session saved to your account.");
    } catch (error) {
      setSaveError(workoutSaved
        ? `Workout details saved, but leaderboard session logging failed: ${error.message}`
        : error.message || "Unable to save workout.");
    }
  }

  // -----------------------------
  // UI COLORS
  // -----------------------------
  const BACKGROUND = "#000000";
  const TEXT = "#FFFFFF";
  const ACCENT = "#B3FF00";

  // -----------------------------
  // RETURN UI
  // -----------------------------
  return (
    <div
      style={{
        backgroundColor: BACKGROUND,
        minHeight: "100vh",
        padding: "20px",
        color: TEXT,
        fontFamily: "sans-serif",
        position: "relative",
      }}
    >
      {/* MODE TOGGLE */}
      <div style={{ display: "flex", marginBottom: "20px" }}>
        <div
          onClick={() => setMode("manual")}
          style={{
            flex: 1,
            padding: "10px",
            backgroundColor: mode === "manual" ? ACCENT : "#111",
            color: mode === "manual" ? BACKGROUND : ACCENT,
            border: `1px solid ${ACCENT}`,
            borderRadius: "6px 0 0 6px",
            fontWeight: "bold",
            textAlign: "center",
            cursor: "pointer",
          }}
        >
          Manual
        </div>

        <div
          onClick={() => setMode("generator")}
          style={{
            flex: 1,
            padding: "10px",
            backgroundColor: mode === "generator" ? ACCENT : "#111",
            color: mode === "generator" ? BACKGROUND : ACCENT,
            border: `1px solid ${ACCENT}`,
            borderRadius: "0 6px 6px 0",
            fontWeight: "bold",
            textAlign: "center",
            cursor: "pointer",
          }}
        >
          Generator
        </div>
      </div>

      {/* ----------------------------- */}
      {/* MANUAL MODE (A) */}
      {/* ----------------------------- */}
      {mode === "manual" && (
        <div
          style={{
            padding: "15px",
            backgroundColor: "#111",
            borderRadius: "6px",
            border: `1px solid ${ACCENT}`,
          }}
        >
          <label style={{ color: ACCENT }}>Sport Performed</label>
          <input
            type="text"
            value={manualSport}
            onChange={(e) => setManualSport(e.target.value)}
            placeholder="e.g., Basketball Shooting Drills"
            style={{
              width: "100%",
              padding: "10px",
              marginTop: "8px",
              backgroundColor: "#000",
              color: ACCENT,
              border: `1px solid ${ACCENT}`,
              borderRadius: "6px",
            }}
          />

          <label style={{ color: ACCENT, marginTop: "15px", display: "block" }}>
            Duration (minutes)
          </label>
          <input
            type="number"
            value={manualDuration}
            onChange={(e) => setManualDuration(e.target.value)}
            placeholder="e.g., 45"
            style={{
              width: "100%",
              padding: "10px",
              marginTop: "8px",
              backgroundColor: "#000",
              color: ACCENT,
              border: `1px solid ${ACCENT}`,
              borderRadius: "6px",
            }}
          />

          <label style={{ color: ACCENT, marginTop: "15px", display: "block" }}>
            Notes
          </label>
          <textarea
            value={manualNotes}
            onChange={(e) => setManualNotes(e.target.value)}
            placeholder="Optional notes about the workout"
            style={{
              width: "100%",
              padding: "10px",
              marginTop: "8px",
              backgroundColor: "#000",
              color: ACCENT,
              border: `1px solid ${ACCENT}`,
              borderRadius: "6px",
              minHeight: "80px",
            }}
          />
        </div>
      )}

      {/* ----------------------------- */}
      {/* GENERATOR MODE (C) */}
      {/* ----------------------------- */}
      {mode === "generator" && (
        <>
          {/* SPORT SELECTOR */}
          <div style={{ marginBottom: "20px" }}>
            <label htmlFor="sports-sport" style={{ color: ACCENT }}>Sport</label>
            <select
              id="sports-sport"
              disabled={generating}
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                marginTop: "8px",
                backgroundColor: "#111",
                color: ACCENT,
                border: `1px solid ${ACCENT}`,
                borderRadius: "6px",
              }}
            >
              <option value="">Select Sport</option>
              {sportsList.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* CATEGORY SELECTOR */}
          {sport && (
            <div style={{ marginBottom: "20px" }}>
              <label htmlFor="sports-category" style={{ color: ACCENT }}>Category</label>
              <select
                id="sports-category"
                disabled={generating}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  marginTop: "8px",
                  backgroundColor: "#111",
                  color: ACCENT,
                  border: `1px solid ${ACCENT}`,
                  borderRadius: "6px",
                }}
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* LEVEL SELECTOR */}
          {category && (
            <div style={{ marginBottom: "20px" }}>
              <label htmlFor="sports-level" style={{ color: ACCENT }}>Skill Level</label>
              <select
                id="sports-level"
                disabled={generating}
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  marginTop: "8px",
                  backgroundColor: "#111",
                  color: ACCENT,
                  border: `1px solid ${ACCENT}`,
                  borderRadius: "6px",
                }}
              >
                <option value="">Select Level</option>
                {levels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={!canGenerate || generating}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: ACCENT,
              color: BACKGROUND,
              borderRadius: "6px",
              fontWeight: "bold",
              marginTop: "10px",
              cursor: canGenerate && !generating ? "pointer" : "not-allowed",
              opacity: canGenerate && !generating ? 1 : 0.65,
            }}
          >
            {generating ? "Generating…" : "Generate Sports Workout"}
          </button>
          {!canGenerate && <p>Select a sport, category, and skill level to generate a workout.</p>}
          {generationError && <p role="alert" style={{ color: "#ff8b8b" }}>{generationError}</p>}

          {/* DRILL RESULT */}
          {drill && (
            <div
              style={{
                marginTop: "20px",
                padding: "15px",
                backgroundColor: "#111",
                borderRadius: "6px",
                border: `1px solid ${ACCENT}`,
              }}
            >
              <p style={{ color: ACCENT, marginBottom: "8px" }}>Drill</p>
              <p>{drill}</p>
            </div>
          )}

          {/* DURATION */}
          {drill && (
            <div style={{ marginTop: "20px" }}>
              <label style={{ color: ACCENT }}>Duration (minutes)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g., 30"
                style={{
                  width: "100%",
                  padding: "10px",
                  marginTop: "8px",
                  backgroundColor: "#000",
                  color: ACCENT,
                  border: `1px solid ${ACCENT}`,
                  borderRadius: "6px",
                }}
              />
            </div>
          )}

          {/* NOTES */}
          {drill && (
            <div style={{ marginTop: "20px" }}>
              <label style={{ color: ACCENT }}>Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes about the workout"
                style={{
                  width: "100%",
                  padding: "10px",
                  marginTop: "8px",
                  backgroundColor: "#000",
                  color: ACCENT,
                  border: `1px solid ${ACCENT}`,
                  borderRadius: "6px",
                  minHeight: "80px",
                }}
              />
            </div>
          )}
        </>
      )}

      {/* SAVE WORKOUT (BOTTOM LEFT) */}
      {saveError && <p role="alert" style={{ color: "#ff8b8b" }}>{saveError}</p>}
      {saveMessage && <p role="status" style={{ color: ACCENT }}>{saveMessage}</p>}
      <button
        type="button"
        onClick={handleSaveWorkout}
        style={{
          position: "fixed",
          bottom: "20px",
          left: "20px",
          color: ACCENT,
          cursor: "pointer",
          textDecoration: "underline",
          fontSize: "18px",
        }}
      >
        Save Workout
      </button>

      {/* RETURN TO MENU (BOTTOM RIGHT) */}
      <TextAction plain
        onClick={openMenu}
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          color: ACCENT,
          cursor: "pointer",
          textDecoration: "underline",
          fontSize: "18px",
        }}
      >Return to Menu</TextAction>
    </div>
  );
}
