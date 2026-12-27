# Devpost submission draft — BenchGuard (ForgeHacks December 2026)

> Draft prepared 2026-12-22. Nothing here has been submitted yet.
> Paste-ready sections are marked; the final checklist at the bottom is internal only.

## Title

BenchGuard

## Tagline

A free, offline early-warning page for student workbenches: pre-flight checklist +
explainable anomaly detection, with hard guardrails that can overrule the model.

## Track

AI for Social Good

## About the project (paste-ready)

### The problem and who it's for

Student workbenches — 3D printers, soldering stations, desktop robots — cause
preventable damage and injuries for boring reasons: a print left unattended slowly
overheats, a workpiece was never clamped, nobody was watching the readings.
Professional monitoring is expensive, and cheap alarms beep without explaining
themselves, so they get ignored. BenchGuard is for students and makerspace users who
need the missing middle: something free, in a browser tab, that watches the bench and
always shows *why* it is worried.

### What it does

BenchGuard pairs a **pre-flight checklist** with a **lightweight anomaly detector**
over temperature, vibration, and current. It outputs one of three verdicts —
**Ready / Warning / Stop** — with a 0–100 risk score and a per-channel explanation
(current value, smoothed value, baseline, z-score, score contribution). Three preset
scenarios demonstrate the whole idea in under a minute:

- **Normal session** → Ready, score stays ≤ 1.2/100.
- **Overheating ramp** → the model warns at t = 32 s (score 41.5, ≈ 60 °C), long
  before the 85 °C hard limit forces a Stop at t = 54 s.
- **Vibration spike with a critical item unsecured** → the score stays moderate
  (ends at 34.1, peak 39.6 — below the Warning band), yet the verdict is Stop from
  the start, because a critical
  checklist item is unchecked.

A fourth scenario, the **offline fault pack**, runs 12 embedded fault-parameter
sets (overheat, vibration spike, current surge, sensor drift) through the same
detector — 11 of 12 reach Warning or Stop; only ad-06 (pure vibration) stays
Ready (37.1), because vibration alone cannot reach Warning.

Verdict changes and checklist actions go to an **event log** you can copy or download
for a lab notebook or incident review.

### How we built it — technology and AI use

One self-contained HTML file: no backend, no account, no network, no API keys; it runs
offline and on a phone. The AI in the product is a hand-written statistical anomaly
detector, not an LLM wrapper: per-channel baselines (mean ± std from the first 20 s,
with standard-deviation floors), EWMA smoothing (α = 0.35), z-scores, and a weighted
score (temperature 50, vibration 35, current 15; `<40` Ready, `40–70` Warning,
`>70` high risk). Only temperature (weight 50) can alone cross into Warning;
vibration (≤35) and current (≤15) cannot reach Warning on their own, and no single
channel can reach high risk — that needs corroboration. Two **hard guardrails** override the model:
temperature ≥ 85 °C, and any critical checklist item unchecked. That split is the
core design idea: statistics notice drift early; rules enforce the limits that must
never be negotiated.

All sensor data in the demo is **simulated** with a fixed seed for reproducibility,
and is labeled as such in the UI. BenchGuard is an early-warning aid, not a
certified safety device, and it does not actuate hardware. The detection logic
is pure functions, verified by 36 headless hand-checkable tests (`node test-logic.js`).

BenchGuard was also **built by a multi-agent team** with a human decision-maker: a
lead agent scoped the problem, wrote the spec with checkable acceptance criteria,
dispatched the build, and verifies the result independently; a coding subagent
implemented the page and tests; review is kept separate from implementation. The
human decided what to build and whether it was good enough — the same
"model proposes, guardrails dispose" split, applied to the build itself.

### Impact

Any student with a browser gets an explainable early-warning habit for free: check
before you start, watch drift instead of thresholds, and keep a log. The pattern —
checklist + baseline anomaly score + non-negotiable guardrails + reasons — transfers
to any bench, lab, or workshop where the expensive option is out of reach and the
cheap option is ignored.

### What's new

Built from scratch during the event window: the single-file app, the anomaly detector,
the three preset scenarios, the offline fault-parameter pack, the event log, and the
test harness. Nothing is carried over from a previous submission. (Best Use of Adaption: the fault-parameter pack was generated with Adaption
Adaptive Data — 100-row industrial fault-diagnosis export, 12 entries selected
and bench-scale mapped; Adaption generated the fault parameters, numeric
streams are synthesized in-page. 11/12 entries reach Warning or Stop.)

## Built with

- HTML / CSS / vanilla JavaScript (single file, no dependencies, no CDN)
- Canvas sparklines for per-channel trends
- Hand-written statistical anomaly detection (baseline mean/std, EWMA, z-score,
  weighted risk score, rule guardrails)
- Seeded PRNG (mulberry32) for reproducible simulated sensor streams
- Node.js for the headless logic test harness
- AI coding agents under human direction (lead agent + coding subagent, separate review)
- Adaption Adaptive Data (synthetic industrial fault-diagnosis dataset driving the offline fault pack)

## Demo video script (target 2:30, hard limit 3:00)

Record the page full-screen; narrate or caption in English. Playback runs a simulated
minute in ~10 seconds, so let scenarios play and pause on the verdict changes.

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:20 | Title + scenario buttons | "Student benches fail for boring reasons: a print overheats unattended, a workpiece was never clamped. Pro monitoring is expensive; cheap alarms beep without explaining. BenchGuard is a free, offline page that watches your bench — and shows its reasons." |
| 0:20–0:50 | Click **Normal session**, let it play; point at checklist, score, reasons table | "Pre-flight checklist complete, sensors near their baselines. Risk score stays near zero — verdict: Ready. Every number behind that verdict is on screen: current, smoothed, baseline, z-score." |
| 0:50–1:40 | Click **Overheating ramp**; pause at the Warning (~t = 32 s), then resume to the Stop | "Now temperature climbs. At about 60 degrees the model warns — score 41 — while every hard limit is still fine. That's the point of a baseline model: it notices drift early. Keep going… at 85 degrees the guardrail takes over: Stop. The model proposes; the guardrail disposes." |
| 1:40–2:10 | Click **Vibration spike**, let it finish (t = 59 s, score 34); highlight unchecked critical item | "Here vibration spikes, but the score is only moderate — 34, below the Warning band. Still Stop, from second zero, because 'workpiece secured' is unchecked. No sensor reading overrides a missing safety step." |
| 2:10–2:30 | Download/copy the event log; end on title | "Every verdict change lands in an exportable event log for your lab notebook. One offline HTML file, any browser, no account. Sensor data in this demo is simulated — the habit it teaches is real." |

---

## Internal checklist before submitting (do not paste)

- [x] Video recorded. Yu chose the candidate cut 2026-12-24 evening: original demo
      + 12s Adaption evidence card, 2:36 total
      (`../benchguard-video-2026-12-24/benchguard-demo-adaption-candidate.mp4`,
      verified 155.7s on 2026-12-25). Upload publicly and paste link only after
      Yu's 2026-12-27 confirmation; fall back to the original 2:24 cut only if the
      2026-12-26 freeze check fails.
- [ ] Publish the GitHub repo with `index.html`, `README.md`, `test-logic.js`, `fault-pack.json`, `FAULT-PACK.md`, `LICENSE`, `adaption-industrial_fault_diagnosis.csv`; confirm public. (Push only after Yu's 2026-12-27 confirmation.)
- [ ] Optional: deploy `index.html` anywhere static and add the live link (works offline as a file too).
- [ ] Screenshots: Ready / Warning / Stop states for the Devpost gallery
      (frame-120s is clean; 20s/70s frames need clean re-shots at freeze).
- [ ] Re-check track = AI for Social Good; one project only; submit well before
      2026-12-28 01:00 Beijing time; save the submission receipt.
- [ ] Special prizes: Vixentio multi-agent narrative is in the About text and README
      (honest version). Adaption leg is REAL as of 2026-12-24: Adaptive Data
      generated `industrial_fault_diagnosis` (100 rows, CSV in repo), 12 entries
      bench-scale mapped into the fault pack, tests 36/36 (re-run 2026-12-25).
      DO claim Best Use of Adaption and keep Adaption Adaptive Data in Built with.
      Honest wording stays: Adaption generated the fault parameters; numeric
      streams are synthesized in-page.
- [ ] LICENSE copyright line currently "Evo Yu" — confirm name with Yu on 2026-12-27.
- [ ] Final human approval before pressing submit (planned: Yu confirms daytime
      2026-12-27, team executes with Yu doing zero operations).
