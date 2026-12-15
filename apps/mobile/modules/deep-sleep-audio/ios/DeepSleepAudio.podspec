Pod::Spec.new do |s|
  s.name           = 'DeepSleepAudio'
  s.version        = '0.1.0'
  s.summary        = 'DeepSleep on-device overnight audio capture, snore detection and response.'
  s.description    = 'Local Expo module: AVAudioEngine capture, YAMNet (TensorFlow Lite) sound classification, encrypted local storage.'
  s.author         = 'DeepSleep'
  s.homepage       = 'https://github.com/smilekison/DeepSleep'
  s.license        = { :type => 'UNLICENSED' }
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => 'https://github.com/smilekison/DeepSleep.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # Same YAMNet model as Android, run with the TensorFlow Lite interpreter (MediaPipe has no iOS audio task).
  s.dependency 'TensorFlowLiteSwift', '~> 2.17.0'

  s.swift_version  = '5.9'
  s.source_files   = '*.swift', 'Core/**/*.swift'
  # yamnet.tflite is downloaded and SHA-256 verified by plugins/with-deepsleep-audio.js at prebuild.
  s.resource_bundles = { 'DeepSleepAudioModel' => ['Resources/yamnet.tflite'] }
end
