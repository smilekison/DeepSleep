# What users dislike in comparable apps, and our response

Source: a web search on 2026-12-15 of App Store, Google Play and Trustpilot reviews and one third-party blog analysis (anecdotal; percentages from that blog are unverified). Apps named in reviews: SnoreLab, Sleep Cycle, Pillow, ShutEye, SleepWatch, SleepScore.

| Recurring complaint | What DeepSleep does | Status |
|---|---|---|
| Recording silently stops overnight; "no record" in the morning | Capture-health panel: plain-language state, flags audio that stopped saving for over 60 s, gap count, coverage so far (`capture-health.ts`). Reports show gaps, never fill them. | Implemented in UI; overnight reliability still needs device soak tests |
| Battery drain | "Plug in your phone" guidance before starting. No battery measurement is claimed. | Guidance only; real drain unmeasured |
| Paywalls on history and data; confusing subscriptions | No account, no subscription, no ads in the product boundaries; history and export are local and free. | By design |
| False snore flags | Candidates are reviewable; scores are labelled as model estimates; configurable strictness and confirmation windows. | Implemented; accuracy not yet validated on held-out recordings |
| Privacy fears ("they listen and sell your info") | Audio never leaves the device, retention is enforced, consent is separate from OS permission. | Implemented |
| Audio storage growth | Default is process-only; retention cleanup deletes old audio and keeps events. | Implemented |
| Sleep claims that do not match reality | Recorded time is never presented as sleep time. | Implemented |
| Updates break tracking | Not addressed yet; needs OS-update regression testing on devices. | Open |
