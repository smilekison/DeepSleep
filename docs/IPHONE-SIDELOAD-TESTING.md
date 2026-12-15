# Testing on your own iPhone without a paid developer account

Status: **untested path.** The workflow compiles in CI only if it succeeds; whether the app then installs and runs on a phone is exactly what this test finds out. Do not describe iOS as supported until the checks in `DEVICE-TESTING-PLAN.md` pass on a physical iPhone.

## Limits of a free Apple ID
- Signed apps stop opening after 7 days; re-sign weekly.
- Up to 3 sideloaded apps at a time; some capabilities are unavailable.
- Expo Go cannot run DeepSleep (it has a custom native audio module).

## Steps (from Windows)
1. In GitHub, open **Actions → iOS unsigned IPA (for sideloading) → Run workflow** on `main`. Wait for it to finish (about 30-60 minutes) and download the `deepsleep-ios-unsigned-ipa` artifact; unzip it to get `DeepSleep-unsigned.ipa`.
2. Install iTunes and iCloud from Apple's website (not the Microsoft Store versions, per Sideloadly's guidance), then install Sideloadly or AltStore.
3. Connect the iPhone by USB and trust the computer. Enable Developer Mode on the phone (Settings → Privacy & Security).
4. In Sideloadly, choose the IPA, enter your Apple ID and install. Use an Apple ID you are comfortable with; do not share its password with anyone else.
5. On the phone: Settings → General → VPN & Device Management → trust your Apple ID profile, then open DeepSleep.

## What to check first
- Does it launch, and does the consent screen appear?
- Does the microphone prompt appear and does recording start?
- Lock the screen for 10 minutes while charging: is the Session screen still showing recent audio when you return, with no gap warning?
- Settings → Snore response → "Test this response now": do you hear the cue? (Vibration while locked is expected to be limited on iOS.)
- Delete a session and confirm it disappears from History.

Note anything that fails with the exact on-screen text (or the Sideloadly log) so it can be fixed. Sideloading tools re-sign the app and may change its bundle id, which can affect Keychain access to the audio encryption key.
