<div align="center">

# ⚓ KadalAI
### Offline-to-Harbor Coastal Safety & Harvest Intelligence System

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://kadalai-web.vercel.app/)
[![Built with React](https://img.shields.io/badge/Frontend-React_19_+_Vite-0284c7?style=for-the-badge&logo=react)](https://react.dev/)
[![Firebase](https://img.shields.io/badge/Backend-Firebase_Firestore_+_Auth-f59e0b?style=for-the-badge&logo=firebase)](https://firebase.google.com/)
[![Offline First](https://img.shields.io/badge/Architecture-Offline--First_Edge_Sync-16a34a?style=for-the-badge)](#offline-to-harbor-architecture)

**Zero-signal maritime safety triage and seaweed/catch logging for small-scale coastal fishing and harvesting vessels.**

[🚀 Try the Live Demo](https://kadalai-web.vercel.app/)

</div>

---

## 🌊 The Problem

Small-scale coastal boats and seaweed harvesters operate in **zero-connectivity dead zones** kilometers off the coast. When sudden squalls, engine overheating, or hull leaks occur at sea, crews cannot rely on cloud-dependent apps to log hazards, quantify harvest yields, or alert harbor coordinators before returning to signal range.

## 💡 The Solution

**KadalAI** bridges the coastal connectivity gap with a dual-mode **Offline-to-Harbor** workflow:

1. **Boat Crew App (On-Device Edge Mode):** Crew members log quick sea and harvest notes in plain language. KadalAI immediately parses catch quantities (e.g., `20 kg seaweed`, `12 kg fish`), classifies operational risk (`LOW`, `MEDIUM`, `HIGH`), and surfaces actionable safety protocols on-device with **zero network latency**.
2. **Offline Local Persistence Queue:** Reports created without cellular or Wi-Fi signal are persisted locally via **Firebase Firestore IndexedDB Multi-Tab Cache** (`⏳ Queued Offline`) so no field log is ever lost at sea.
3. **Harbor Command Dashboard (Auto-Sync & Fleet Triage):** The instant a vessel re-enters coastal network coverage, queued reports synchronize automatically to Cloud Firestore (`✅ Synced to Harbor`), updating the **Harbor Fleet Summary** with active vessel alerts and aggregated harvest totals.

---

## 🏗️ Offline-to-Harbor Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        BOAT CREW DEVICE (AT SEA)                        │
│                                                                         │
│  [Raw Sea / Harvest Note]                                               │
│            │                                                            │
│            ▼                                                            │
│  ┌───────────────────────────────┐      ┌────────────────────────────┐  │
│  │  On-Device Edge Analyzer      │─────▶│  Instant Safety & Catch    │  │
│  │  • Catch Regex Extraction     │      │  Card (LOW / MED / HIGH)   │  │
│  │  • Hazard Keyword Triage      │      └────────────────────────────┘  │
│  └───────────────┬───────────────┘                                      │
│                  │                                                      │
│                  ▼                                                      │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  Firestore Persistent Local Cache (IndexedDB)                     │  │
│  │  Status: ⏳ Queued Offline (hasPendingWrites === true)            │  │
│  └───────────────────────────────────┬───────────────────────────────┘  │
└──────────────────────────────────────┼──────────────────────────────────┘
                                       │
                        📡 Vessel Enters Signal Range
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      HARBOR COMMAND (CLOUD SYNCED)                      │
│                                                                         │
│  ┌───────────────────────────────┐      ┌────────────────────────────┐  │
│  │  Cloud Firestore (`field_logs`)│─────▶│  Harbor Fleet Summary      │  │
│  │  Status: ✅ Synced to Harbor  │      │  • High-Risk Vessel Alerts │  │
│  │  Auth: Anonymous Device UID   │      │  • Fleet Harvest Overview  │  │
│  └───────────────────────────────┘      └────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 📄 Firestore Document Schema (`field_logs`)

Each boat report submitted in [App.jsx](web/src/App.jsx) is stored in the `field_logs` collection (queued locally in IndexedDB when offline and synced automatically when online):

```json
{
  "boatName": "Boat-04 (Vallikavu)",
  "rawNote": "20 kg seaweed collected near south reef, strong wind starting and engine heating up",
  "catchSummary": "20 kg seaweed",
  "dangerLevel": "HIGH",
  "safetyTip": "Reduce speed immediately, secure gear, and head toward nearest safe cove/harbor.",
  "inferenceSource": "ON_DEVICE_LOCAL",
  "createdAt": "<Firestore serverTimestamp>"
}
```
