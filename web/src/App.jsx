import { useEffect, useState } from "react";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db, ensureAnonymousUser } from "./firebase";
import {
  Anchor,
  Wifi,
  WifiOff,
  AlertTriangle,
  Cpu,
  Send,
  Sparkles,
} from "lucide-react";

// Fast on-device coastal safety & harvest analyzer (works 100% offline, zero API setup)
function analyzeNoteLocally(text) {
  const lower = text.toLowerCase();

  // Extract clean catch quantity + item (e.g., "20 kg seaweed", "12 kg fish")
  const catchMatch = text.match(/(\d+\s*(?:kg|tons?|crates?|baskets?)\s+[a-zA-Z]+)/i);
  const catchSummary = catchMatch
    ? catchMatch[1].trim()
    : lower.includes("seaweed") || lower.includes("fish") || lower.includes("catch")
    ? "Harvest noted (check log details)"
    : "None";
 
  // Detect hazard keywords
  const highRiskWords = ["storm", "engine", "heating", "leak", "sinking", "cyclone", "sos", "fire", "stranded"];
  const medRiskWords = ["wind", "wave", "swell", "rain", "fog", "current", "tide", "low fuel"];

  let dangerLevel = "LOW";
  let safetyTip = "Conditions normal. Continue routine check-ins with harbor.";

  if (highRiskWords.some((w) => lower.includes(w))) {
    dangerLevel = "HIGH";
    safetyTip = "Reduce speed immediately, secure gear, and head toward nearest safe cove/harbor.";
  } else if (medRiskWords.some((w) => lower.includes(w))) {
    dangerLevel = "MEDIUM";
    safetyTip = "Monitor wind and swell closely; stay within coastal radio/signal range.";
  }

  return { catchSummary, dangerLevel, safetyTip };
}

export default function App() {
  const [tab, setTab] = useState("boat");
  const [boatName, setBoatName] = useState("Boat-04 (Vallikavu)");
  const [note, setNote] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastResult, setLastResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [harborBrief, setHarborBrief] = useState("");

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  useEffect(() => {
    ensureAnonymousUser().catch(console.error);
    const q = query(collection(db, "field_logs"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          pendingSync: doc.metadata.hasPendingWrites,
        }));
        setLogs(items);
      }
    );
    return () => unsub();
  }, []);

  function handleBoatSubmit(e) {
    e.preventDefault();
    if (!note.trim()) return;

    const parsed = analyzeNoteLocally(note);
    const entry = {
      boatName,
      rawNote: note,
      ...parsed,
      inferenceSource: "ON_DEVICE_LOCAL",
      createdAt: serverTimestamp(),
    };

    setLastResult(entry);
    setNote("");
    // Saves offline automatically and syncs to Firestore when online
    addDoc(collection(db, "field_logs"), entry).catch(console.error);
  }

  function generateHarborSummary() {
    if (logs.length === 0) return;
    const highRiskBoats = logs.filter((l) => l.dangerLevel === "HIGH").map((l) => l.boatName);
    const medRiskBoats = logs.filter((l) => l.dangerLevel === "MEDIUM").map((l) => l.boatName);
    const catches = logs.filter((l) => l.catchSummary !== "None").map((l) => `${l.boatName}: ${l.catchSummary}`);

    setHarborBrief(
      `• Immediate Hazards: ${
        highRiskBoats.length > 0
          ? `HIGH ALERT on ${[...new Set(highRiskBoats)].join(", ")}.`
          : "No critical emergencies reported."
      } ${medRiskBoats.length > 0 ? `Caution advisory for ${[...new Set(medRiskBoats)].join(", ")}.` : ""}\n` +
      `• Harvest Overview: ${catches.length > 0 ? catches.join(" | ") : "No catch weights logged yet."}\n` +
      `• Recommended Action: Keep harbor channel open for flagged vessels and verify queued offline logs upon return.`
    );
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Anchor size={28} color="#0284c7" />
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>KadalAI</h1>
            <small style={{ color: "#64748b" }}>Offline-to-Harbor Coastal Safety & Harvest AI</small>
          </div>
        </div>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 600,
            background: isOnline ? "#dcfce7" : "#fee2e2",
            color: isOnline ? "#166534" : "#991b1b",
          }}
        >
          {isOnline ? <Wifi size={15} /> : <WifiOff size={15} />}
          {isOnline ? "Online (Firestore Sync Active)" : "Offline (Local Cache Mode)"}
        </span>
      </header>

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <button
          onClick={() => setTab("boat")}
          style={{
            flex: 1,
            padding: 12,
            borderRadius: 8,
            border: "none",
            fontWeight: 600,
            cursor: "pointer",
            background: tab === "boat" ? "#0284c7" : "#e2e8f0",
            color: tab === "boat" ? "#fff" : "#1e293b",
          }}
        >
          1. Boat Crew App (On-Device)
        </button>
        <button
          onClick={() => setTab("harbor")}
          style={{
            flex: 1,
            padding: 12,
            borderRadius: 8,
            border: "none",
            fontWeight: 600,
            cursor: "pointer",
            background: tab === "harbor" ? "#0284c7" : "#e2e8f0",
            color: tab === "harbor" ? "#fff" : "#1e293b",
          }}
        >
          2. Harbor Command ({logs.length} Logs)
        </button>
      </div>

      {tab === "boat" && (
        <div>
          <form onSubmit={handleBoatSubmit} style={{ background: "#f8fafc", padding: 20, borderRadius: 12, border: "1px solid #cbd5e1", color: "#0f172a" }}>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>Boat ID / Sector</label>
            <input
              value={boatName}
              onChange={(e) => setBoatName(e.target.value)}
              style={{ width: "100%", padding: 10, marginBottom: 14, borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
            />

            <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
              Quick Sea / Catch Note (Works Offline!)
            </label>
            <textarea
              rows={3}
              placeholder="e.g., 20 kg seaweed collected near south reef, strong wind starting and engine heating up"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              style={{ width: "100%", padding: 10, marginBottom: 14, borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
            />

            <button
              type="submit"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "12px 20px",
                background: "#0284c7",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Send size={16} />
              Analyze & Log Report
            </button>
          </form>

          {lastResult && (
            <div style={{ marginTop: 20, padding: 18, borderRadius: 12, background: "#f0f9ff", border: "1px solid #7dd3fc", color: "#0f172a" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <strong>Latest Safety & Catch Card</strong>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, color: "#0369a1" }}>
                  <Cpu size={14} />
                  {lastResult.inferenceSource}
                </span>
              </div>
              <p style={{ margin: "6px 0" }}>
                <strong>Danger Level:</strong>{" "}
                <span style={{ color: lastResult.dangerLevel === "HIGH" ? "#dc2626" : lastResult.dangerLevel === "MEDIUM" ? "#d97706" : "#16a34a", fontWeight: 700 }}>
                  {lastResult.dangerLevel}
                </span>
              </p>
              <p style={{ margin: "6px 0" }}><strong>Catch Logged:</strong> {lastResult.catchSummary}</p>
              <p style={{ margin: "6px 0" }}><strong>Immediate Tip:</strong> {lastResult.safetyTip}</p>
            </div>
          )}
        </div>
      )}

      {tab === "harbor" && (
        <div>
          <div style={{ background: "#f8fafc", padding: 20, borderRadius: 12, border: "1px solid #cbd5e1", marginBottom: 20, color: "#0f172a" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Harbor Fleet Summary</h3>
              <button
                onClick={generateHarborSummary}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 16px",
                  background: "#0f172a",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Sparkles size={16} />
                Generate Fleet Brief
              </button>
            </div>

            {harborBrief && (
              <div style={{ marginTop: 14, padding: 14, background: "#fff", borderRadius: 8, whiteSpace: "pre-line", border: "1px solid #e2e8f0" }}>
                {harborBrief}
              </div>
            )}
          </div>

          <h3>Synced Boat Logs</h3>
          {logs.map((item) => (
            <div key={item.id} style={{ padding: 14, borderRadius: 10, border: "1px solid #e2e8f0", marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{item.boatName}</strong>
                <span style={{ fontSize: 12, color: item.pendingSync ? "#d97706" : "#16a34a", fontWeight: 600 }}>
                  {item.pendingSync ? "⏳ Queued Offline (Waiting for Signal)" : "✅ Synced to Harbor"}
                </span>
              </div>
              <p style={{ margin: "6px 0" }}>{item.rawNote}</p>
              <div style={{ fontSize: 13, opacity: 0.85 }}>
                <AlertTriangle size={13} style={{ verticalAlign: "middle" }} /> Danger: <strong>{item.dangerLevel}</strong> | Catch: {item.catchSummary} | Tip: {item.safetyTip}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}