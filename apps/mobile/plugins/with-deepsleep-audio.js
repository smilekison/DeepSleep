const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { withAndroidManifest, withAppBuildGradle, withDangerousMod } = require('@expo/config-plugins');

const AUDIO_TASKS_VERSION = '1.1.1';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/latest/yamnet.tflite';
const MODEL_SHA256 = '4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf';
const MODEL_BYTES = 4_126_810;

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
    return mod;
  });

  config = withAppBuildGradle(config, (mod) => {
    const dependency = "implementation 'com.google.mediapipe:tasks-audio:" + AUDIO_TASKS_VERSION + "'";
    if (!mod.modResults.contents.includes('com.google.mediapipe:tasks-audio')) {
      const dependencies = /dependencies\s*\{/;
      if (!dependencies.test(mod.modResults.contents)) {
        throw new Error('DeepSleep could not find the Android app dependencies block.');
      }
      mod.modResults.contents = mod.modResults.contents.replace(dependencies, (block) => block + '\n    ' + dependency);
    }
    return mod;
  });

  config = withDangerousMod(config, ['android', async (mod) => {
    const assetsDirectory = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets');
    const modelPath = path.join(assetsDirectory, 'yamnet.tflite');
    let existing;
    try {
      existing = await fs.readFile(modelPath);
    } catch {
      existing = null;
    }
    if (existing && existing.length === MODEL_BYTES &&
      crypto.createHash('sha256').update(existing).digest('hex') === MODEL_SHA256) {
      return mod;
    }

    const response = await fetch(MODEL_URL);
    if (!response.ok) throw new Error('DeepSleep could not download the YAMNet model (HTTP ' + response.status + ').');
    const model = Buffer.from(await response.arrayBuffer());
    const digest = crypto.createHash('sha256').update(model).digest('hex');
    if (model.length !== MODEL_BYTES || digest !== MODEL_SHA256) {
      throw new Error('DeepSleep rejected the YAMNet model: unexpected size or SHA-256 (' + digest + ').');
    }
    await fs.mkdir(assetsDirectory, { recursive: true });
    const temporary = modelPath + '.tmp';
    await fs.writeFile(temporary, model);
    await fs.rename(temporary, modelPath);
    return mod;
  }]);

  return config;
};
