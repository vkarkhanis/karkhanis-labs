/** @type {import('eslint').Linter.Config} */
module.exports = {
  extends: [
    './base.js',
  ],
  env: {
    browser: true,
  },
  settings: {
    react: {
      version: 'detect',
    },
  },
  rules: {
    'no-console': 'warn',
  },
};
