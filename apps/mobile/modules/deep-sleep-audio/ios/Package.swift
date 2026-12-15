// swift-tools-version:5.9
// Test-only manifest for the pure-Swift core (no AVFoundation / Expo / TensorFlow dependencies).
// Run on macOS: `swift test` from this directory. The CocoaPods podspec is what ships the module.
import PackageDescription

let package = Package(
  name: "DeepSleepCore",
  platforms: [.macOS(.v13), .iOS(.v16)],
  targets: [
    .target(name: "DeepSleepCore", path: "Core"),
    .testTarget(name: "DeepSleepCoreTests", dependencies: ["DeepSleepCore"], path: "Tests"),
  ]
)
