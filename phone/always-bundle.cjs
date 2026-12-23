// An Expo config plugin: makes every Android build bundle the app's JavaScript again.
// Left alone, Gradle does so only when a code file in phone/ has changed. After a change
// to the engine, to a package or to an image it would call the JavaScript up to date, and
// install the app with the old one in it. Bundling again costs a few seconds.
// It is a plugin because phone/android/ is generated: a line added there by hand is lost.
const { withAppBuildGradle } = require('expo/config-plugins');

const ALWAYS_BUNDLE = `
// From phone/always-bundle.cjs.
tasks.matching { it.name.startsWith("createBundle") }.configureEach {
    outputs.upToDateWhen { false }
    outputs.cacheIf { false }
}
`;

module.exports = config =>
  withAppBuildGradle(config, gradle => {
    if (!gradle.modResults.contents.includes(ALWAYS_BUNDLE)) gradle.modResults.contents += ALWAYS_BUNDLE;
    return gradle;
  });
