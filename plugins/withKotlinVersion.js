const { withProjectBuildGradle } = require('expo/config-plugins');

const PLUGIN = 'org.jetbrains.kotlin:kotlin-gradle-plugin';

// android.kotlinVersion from expo-build-properties does not reach the compiler by itself: React Native's 2.1.20 is used,
// and it cannot read the Google ads library. This puts the version from app.json on the compiler too.
module.exports = (config) =>
  withProjectBuildGradle(config, (gradle) => {
    const line = `classpath('${PLUGIN}')`;
    if (!gradle.modResults.contents.includes(line)) throw new Error('withKotlinVersion: the Kotlin line in android/build.gradle has changed');
    gradle.modResults.contents = gradle.modResults.contents.replace(line, `classpath("${PLUGIN}:\${findProperty('android.kotlinVersion')}")`);
    return gradle;
  });
