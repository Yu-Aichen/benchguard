# BenchGuard

**A free, offline early-warning page for student workbenches** — 3D printers, soldering stations, desktop robots. BenchGuard combines a pre-flight checklist with a lightweight anomaly-detection model over temperature, vibration, and current, explains every verdict in plain numbers, and lets hard guardrails force a Stop verdict even when the model is calm. (It does not actuate hardware.)

Built for **ForgeHacks December 2026** (AI for Social Good track). Demo video: https://youtu.be/sfowEiNgojQ

> **Simulated data:** every sensor stream in this demo is generated in-page with a fixed seed. No real hardware is connected, and BenchGuard is an early-warning aid, not a certified safety device.

## Run it
Open `index.html` in any modern browser. One self-contained file, no build step, no account, no backend, no network, no API keys. Works offline and on a phone.

## The 60-second tour
1. **Normal session** — checklist complete, sensors near baseline, Ready (risk score stays at most 1.2/100).
2. **Overheating ramp** — model Warning at t=32s (score 41.5, about 60C), well before 85C hard limit forces Stop at t=54s.
3. **Vibration spike, item unsecured** — score ends 34.1 (peak 39.6, below Warning), verdict still Stop from t=0 because critical item "workpiece secured" is unchecked.
4. **Offline fault pack** — 12 embedded fault-parameter sets; 11 of 12 reach Warning or Stop; only ad-06 (pure vibration) stays Ready (37.1).

## How it works
Baseline (mean/std, first 20s) + EWMA smoothing (alpha=0.35) + z-scores + weighted risk score (temperature 50, vibration 35, current 15; under 40 Ready, 40-70 Warning, over 70 high risk). Hard guardrails override: temperature at least 85C, or any critical checklist item unchecked, forces Stop. Verdict panel shows current, smoothed, baseline, z-score, contribution per channel; verdict changes go to an exportable event log. Logic verified by 36 headless tests (node test-logic.js).

## AI disclosure
In product: hand-written statistical anomaly detector, no LLM, no API call at runtime. In build: AI coding agents under human direction — lead agent scoped/spec/dispatched/verified, coding subagent implemented, review separate from implementation. Human decided what to build and whether it was good enough.

## Best Use of Adaption
Offline fault-parameter pack generated with Adaption Adaptive Data: 100-row industrial fault-diagnosis export, 12 entries selected and bench-scale mapped. Adaption generated fault parameters; numeric streams synthesized in-page. 11/12 entries drive detector to Warning or Stop.

## Files
index.html (whole app), fault-pack.json, FAULT-PACK.md, adaption-industrial_fault_diagnosis.csv, test-logic.js, SUBMISSION-draft.md, LICENSE (MIT).
