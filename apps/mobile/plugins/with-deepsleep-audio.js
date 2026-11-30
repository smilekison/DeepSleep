const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withDeepSleepAudio(config) {
  return withAndroidManifest(config, (mod) => {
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
};
