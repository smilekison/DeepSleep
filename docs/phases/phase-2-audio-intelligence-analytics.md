# Phase 2 — Audio Intelligence & Sleep Analytics

**Priority:** P1  
**Dependency:** Phase 1 exit gate passed.  
**Goal:** Add more reviewable sound categories and meaningful multi-night trends.

## Scope

### Expanded sound taxonomy
Candidate classes, only where representative labelled data supports them:
- Snoring (continue improving Phase 1).
- Coughing.
- Speech-like activity / possible sleep talking.
- Teeth-grinding-like sounds.
- Gasping-like sounds.
- General breathing-like sounds.
- Environmental categories such as traffic, television, fan, pet, door and other voices.
- Silence, unknown and low-confidence.

An audio category does not prove a behaviour or medical condition.

### Model and inference pipeline
- Versioned model registry and reproducible inference metadata.
- Shared model contract across supported platforms.
- Quantisation and device/runtime benchmarks.
- Per-class confidence and calibration evaluation.
- Multi-label classification for overlapping sounds.
- Unknown/out-of-distribution handling.
- Overlap-aware event grouping and boundary refinement.
- Fallback behaviour when inference is unsupported or fails.
- Rollback and historical model provenance.

### Noise and recording quality
- Ambient event frequency and duration.
- Clipping, silence, route changes and excessive-noise indicators.
- Optional relative loudness trends labelled device-relative.
- Do not claim calibrated dB/SPL unless microphone calibration is validated.
- Separate environmental noise from possible sleep-related sounds.

### Event review
- Filter by event type, time and confidence.
- Confirm, dismiss or mark uncertain.
- Show raw model predictions separately from user-confirmed labels.
- Consent-based feedback pipeline; explicit opt-in for research/training.
- Personal recordings never enter training automatically.

### Trends
- Nightly, weekly and monthly counts/durations.
- Distribution by time of night.
- Capture-coverage and recording-quality comparison.
- Compare eligible sessions and expose sample size.
- Avoid causal conclusions.
- User-readable export.

## Data additions
- `event_labels`: label, provenance and reviewer/user source.
- `model_registry`: version, checksum, supported runtime and release state.
- `inference_runs`: model version, device class and outcome.
- `audio_quality_metrics`: time-window quality.
- `nightly_analytics`: derived aggregates and calculation version.
- `trend_snapshots`: cached aggregates linked to source sessions.

Aggregates must be rebuildable from eligible source records.

## Acceptance criteria
- Each released class has held-out evaluation.
- Track precision, recall, F1, false positives/hour and boundary quality by environment/device.
- Unknown and overlapping audio are not forced into misleading classes.
- Corrections are traceable to the original prediction.
- Trends disclose inadequate coverage and sample size.
- Relative loudness is not presented as calibrated dB.
- Model updates can roll back; historic reports retain model provenance.
- Export/deletion includes labels, aggregates and optional cloud objects.

## Deliverables
1. Sound taxonomy and annotation guide.
2. Dataset governance and consent workflow.
3. Multi-class model and evaluation suite.
4. Noise and recording-quality analytics.
5. Event review and filtering.
6. Multi-night trends and export.
7. Model release/rollback process.

## Exit gate
All shipped classes meet approved per-class thresholds; correction and provenance work; trends disclose missingness; privacy and deletion cover new records.
