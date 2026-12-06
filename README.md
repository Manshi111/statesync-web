StateSync Web
*Websites That Resume Themselves*

> **Solo Submission for SpectoV National Hackathon 2026**  
> **Problem Statement:** `01SNH-WD-01: StateSync Web` | **Track:** Web Development  
> **Developer:** Manshi

[![Live Demo](https://img.shields.io/badge/Demo-Live_on_Vercel-34d399?style=for-the-badge&logo=vercel&logoColor=black)](https://statesync-web.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Codebase-white?style=for-the-badge&logo=github&logoColor=black)](https://github.com/Manshi111/statesync-web)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

---

Overview

Ever had your browser crash or a tab accidentally close, losing all your unsaved work, complex filters, and calculations? 

**StateSync Web** solves this permanently. It is an autonomous, **local-first state continuity engine** that silently captures user activity in real time. If the app crashes, reloads, or changes devices, it resumes **100% of the exact application state** instantly with zero data loss.

---

 Key Highlights

 **Hard Crash Recovery:** Silent 4-second IndexedDB heartbeat detects browser kills and auto-restores state with an amber alert banner on reload.
 **97.8% Bandwidth Savings:** Uses RFC 6902 JSON micro-deltas (~120 bytes) instead of full 5KB snapshots. **Zero-Lag Multi-Tab Sync:** Synchronizes state across multiple browser tabs instantaneously via native     **`BroadcastChannel` with 0ms server latency.
 **Mobile QR Handoff:** Scan a dynamic QR code to seamlessly continue your desktop session on your mobile device.
**Time-Travel Inspector:** Scrub backward in history to inspect or roll back past application states deterministically.

---
 The 8 Operational States Captured

StateSync Web automatically recovers all 8 dimensions of user context:

1. **Viewport & Scroll:** Exact canvas zoom level and scroll position.
2. **Unsaved Work:** In-progress SQL queries and markdown drafts.
3. **Workflow Stage:** Active stage in multi-step deployment pipelines.
4. **Selected Components:** Multi-node cluster topology selections.
5. **In-Flight Calculations:** Real-time calculated Net ROI metrics.
6. **Navigation:** Active sub-workspace tabs and modal states.
7. **RBAC Roles:** Role permissions (Admin / Editor / Viewer) & State-Locks.
8. **Partially Done Actions:** Rollout slider percentage and pre-flight security gates.

---

Tech Stack

* **Frontend:** Next.js 16 (App Router), React 19, TypeScript
* **Local Storage:** Dexie.js (IndexedDB — 1GB+ storage, non-blocking)
* **State Management:** Zustand (Ultra-fast atomic store)
* **Realtime Sync:** Native `BroadcastChannel` (Local) + Supabase Realtime (Mobile QR)
* **Delta Diffing:** `fast-json-patch` (RFC 6902 micro-diffs)
* **Design:** Tailwind CSS (Custom Nordic Sage & Frosted Glass aesthetic)
* **Hosting:** Vercel Global Edge Network

---

Quick Start

Run the project locally in 3 simple commands:
