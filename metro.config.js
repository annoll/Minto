const { getDefaultConfig } = require("expo/metro-config");
const { withNativewind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

if (!config.resolver.sourceExts.includes("sql")) {
  config.resolver.sourceExts.push("sql");
}

module.exports = withNativewind(config, {
  inlineVariables: {
    exclude: [
      "--color-background",
      "--color-surface",
      "--color-surface-secondary",
      "--color-text-primary",
      "--color-text-secondary",
      "--color-text-tertiary",
      "--color-text-inverse",
      "--color-primary",
      "--color-primary-pressed",
      "--color-primary-subtle",
      "--color-on-primary",
      "--color-border",
      "--color-border-strong",
      "--color-income",
      "--color-expense",
      "--color-success",
      "--color-warning",
      "--color-info",
    ],
  },
});
