const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod, withInfoPlist } = require('@expo/config-plugins');

const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite';
const MODEL_SHA256 = '4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf';
const MODEL_BYTES = 4_126_810;

async function ensureVerifiedModel(modelPath) {
  let existing;
  try {
    existing = await fs.readFile(modelPath);
  } catch {
    existing = null;
  }
  if (existing && existing.length === MODEL_BYTES &&
    crypto.createHash('sha256').update(existing).digest('hex') === MODEL_SHA256) {
    return;
  }
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error('DeepSleep could not download the YAMNet model (HTTP ' + response.status + ').');
  const model = new Uint8Array(await response.arrayBuffer());
  const digest = crypto.createHash('sha256').update(model).digest('hex');
  if (model.length !== MODEL_BYTES || digest !== MODEL_SHA256) {
    throw new Error('DeepSleep rejected the YAMNet model: unexpected size or SHA-256 (' + digest + ').');
  }
  await fs.mkdir(path.dirname(modelPath), { recursive: true });
  const temporary = modelPath + '.tmp';
  await fs.writeFile(temporary, model);
  await fs.rename(temporary, modelPath);
}

module.exports = function withDeepSleepAudio(config) {
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const application = manifest.application?.[0];
    if (!application) throw new Error('DeepSleep requires an Android application manifest.');

    const serviceName = 'expo.modules.deepsleepaudio.DeepSleepAudioService';
    application.service = application.service ?? [];
    const existing = application.service.find((item) => item.$?.['android:name'] === serviceName);
    const service = {
      $: {
        'android:name': serviceName,
        'android:enabled': 'true',
        'android:exported': 'false',
        'android:foregroundServiceType': 'microphone',
      },
    };
    if (existing) Object.assign(existing.$, service.$);
    else application.service.push(service);

    // Normal (install-time) permission used by the optional vibration snore response.
    manifest['uses-permission'] = manifest['uses-permission'] ?? [];
    if (!manifest['uses-permission'].some((item) => item.$?.['android:name'] === 'android.permission.VIBRATE')) {
      manifest['uses-permission'].push({ $: { 'android:name': 'android.permission.VIBRATE' } });
    }
    return mod;
  });


  config = withDangerousMod(config, ['android', async (mod) => {
    const assetsDirectory = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets');
    await ensureVerifiedModel(path.join(assetsDirectory, 'yamnet.tflite'));
    return mod;
  }]);

  // iOS: the same verified model is bundled by the DeepSleepAudio pod (resource bundle
  // `DeepSleepAudioModel`). It is fetched into the module's ignored Resources folder before `pod install`.
  config = withDangerousMod(config, ['ios', async (mod) => {
    const modulePath = path.join(mod.modRequest.projectRoot, 'modules', 'deep-sleep-audio', 'ios', 'Resources', 'yamnet.tflite');
    await ensureVerifiedModel(modulePath);
    return mod;
  }]);

  // Overnight capture while the screen is locked needs the `audio` background mode. Declared
  // idempotently here as well as by expo-audio so the requirement is explicit in one place.
  config = withInfoPlist(config, (mod) => {
    const modes = new Set(mod.modResults.UIBackgroundModes ?? []);
    modes.add('audio');
    mod.modResults.UIBackgroundModes = [...modes];
    return mod;
  });

  return config;
};
