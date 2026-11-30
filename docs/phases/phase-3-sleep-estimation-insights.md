# Phase 3 — Sleep Estimation & Personalised Insights

**Priority:** P1/P2  
**Dependency:** Phase 1 reliability; Phase 2 quality/event signals where used.  
**Goal:** Add qualified sleep/wake estimates and transparent advice without presenting consumer estimates as clinical measurements.

## Scope

### Sleep/wake estimation
- Start with sleep-versus-awake estimation, not four-stage scoring.
- Possible inputs: audio features, phone motion and optional supported wearable data.
- Validate device placement assumptions.
- Produce time-window estimates with confidence and source-quality metadata.
- Distinguish time in bed, recording duration, estimated sleep duration and unknown intervals.
- Account for missing sensors and capture gaps.

### Optional sensors
- Adapters for accelerometer/gyroscope and supported wearable APIs.
- Request only relevant OS permissions.
- Preserve source, unit, sample interval and missingness.
- A phone on a bedside table does not measure wrist movement or physiology.
- HR, HRV and SpO2 require supported external sensors; never infer them from ordinary microphone audio.

### Sleep stages — research-gated
- REM/light/deep estimates are not a default product promise.
- Proceed only with appropriately licensed representative PSG-labelled training and independent validation data.
- Use subject-separated evaluation and suitable epoch-level metrics.
- Display uncertainty and population/device limitations.
- Never claim equivalence to EEG or polysomnography.
- Defer the feature if evidence is insufficient.

### Metrics
Potential estimates: sleep onset latency, wake after sleep onset, estimated sleep duration, estimated efficiency, wake count and schedule regularity.
- Define each calculation and coverage eligibility.
- Never substitute recording time for sleep time.

### Personalised insights
- Start with transparent rules, not opaque generative claims.
- Require multiple nights and minimum evidence.
- Explain supporting observations.
- Avoid diagnosis, causal claims and medication advice.
- Offer neutral behavioural suggestions and professional-care guidance for persistent concerns.
- Let users dismiss and rate insights.

### Diary and baseline
- Bedtime/wake notes and optional subjective quality.
- Optional lifestyle/environment notes with clear user choice.
- Personal baseline and trends.
- Edit, delete and export diary data.

## Data additions
- Sensor sources/samples or aggregated records.
- `sleep_estimates`: interval, state, confidence, algorithm version and source coverage.
- `sleep_metrics`: value, unit, methodology version and eligibility.
- `sleep_diary_entries`.
- `insights`: explanation, supporting source references, generation date and algorithm version.
- `insight_feedback`.

Minimise raw sensor retention; retain provenance for derived values.

## Acceptance criteria
- Sleep/wake estimates validated against independent labelled data.
- Recording duration never silently substitutes for estimated sleep.
- Missingness and gaps are visible.
- Insights trace to source metrics and rules.
- No diagnostic language.
- Sleep stages remain gated on independent PSG validation and product/legal review.
- Sensor permission revocation and deletion are covered.

## Deliverables
1. Sleep/wake estimator and validation report.
2. Sensor abstraction and optional integrations.
3. Metric definitions and calculation tests.
4. Sleep diary and personal baseline.
5. Explainable insights/recommendation rules.
6. Medical-claims and product-language review.

## Exit gate
Validated estimates meet the agreed threshold, limitations are visible, insights are explainable and personal data is controllable.
