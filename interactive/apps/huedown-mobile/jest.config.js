module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.js'],
  testMatch: ['<rootDir>/src/__tests__/**/*.test.{ts,tsx}'],
  // pnpm keeps packages in node_modules/.pnpm, so the second node_modules/ in the path decides.
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm|(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?|@expo-google-fonts|@react-navigation|react-navigation)[/-]?)',
  ],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/__tests__/**', '!src/navigation/types.ts'],
  coverageThreshold: {
    global: { statements: 85, branches: 85, functions: 85, lines: 85 },
  },
};
