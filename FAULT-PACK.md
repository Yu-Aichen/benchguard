# Offline fault-parameter pack — format `benchguard.fault-pack/1`

BenchGuard's fourth scenario is driven by an embedded **fault-parameter pack**:
12 text-friendly parameter sets that the in-page deterministic generator turns
into numeric sensor streams. The page itself stays a single offline file with
no network and no API keys at runtime; the pack is data, validated before use.

## Source status

- **Current pack: generated with Adaption Adaptive Data.** 100-row export
  `adaption-industrial_fault_diagnosis.csv` (included), 12 selected (3 each overheat/combined, vibration,
  overcurrent, sensor_drift; normal excluded). `source.kind` is
  `adaption-invent`, `source.adaption_dataset_id` is
  `industrial_fault_diagnosis`.
- Bench-scale mapping (industrial values -> bench ranges, documented, not
  hidden): `temp_ramp = clamp((temperature_c-45)/45, 0, 2)`,
  `vibration_peak = clamp(vibration_mm_s, 0.8, 4)`,
  `current_peak = clamp(2+log10(current_a), 2, 4)`; onset/duration derived
  deterministically. Operator notes carry the original equipment id and
  readings. Adaption generated the fault parameters; numeric streams are
  synthesized in-page.
- Measured 2026-12-24: 11/12 entries reach Warning or Stop.

## Format

Top level (`fault-pack.json` mirrors the pack embedded in `index.html`;
a test asserts they are identical):

```json
{
  "schema": "benchguard.fault-pack/1",
  "source": {
    "kind": "adaption-invent",
    "adaption_dataset_id": "industrial_fault_diagnosis",
    "generated_on": "2026-12-24",
    "note": "Adaption Adaptive Data export, 12 entries selected and bench-scale mapped."
  },
  "entries": [ { "...": "see below" } ]
}
```

Each entry:

| Field | Type | Valid range / rule |
|---|---|---|
| `id` | string | non-empty, unique within the pack |
| `fault_type` | enum | `overheat` \| `vibration_spike` \| `current_surge` \| `sensor_drift` |
| `onset_s` | number | 20–50 (at/after the 20 s baseline window, so the baseline stays clean) |
| `duration_s` | number | 5–40 (ramp-in envelope length) |
| `temp_ramp_c_per_s` | number | 0–2 |
| `vibration_peak_mm_s` | number | 0.8–4 |
| `current_peak_a` | number | 2–4 |
| `critical_unchecked_id` | string \| null | null, or a critical checklist id (`estop`, `secured`, `ppe`, `exting`) |
| `operator_note` | string | required, ≤140 chars, plain-language fault story |

`validateFaultPack()` in `index.html` enforces all of the above, plus one
provenance rule: `source.kind === "adaption-invent"` is rejected unless
`source.adaption_dataset_id` is present — the claim requires the evidence.
Invalid entries are reported, never silently repaired.

Generation: `generateFaultScenario(entry)` seeds a mulberry32 PRNG from the
entry id (deterministic per entry), replays the same normal opening as the
preset scenarios, then applies the entry's ramp/peaks through a
`duration_s` envelope from `onset_s`. Same detector, same guardrails.

