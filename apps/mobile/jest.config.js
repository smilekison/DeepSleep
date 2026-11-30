module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  // The app and workspace root each install React; force tests and renderer to
  // resolve the same React module to prevent invalid hook calls.
  moduleNameMapper: {
    '^react$': '<rootDir>/../../node_modules/react',
    '^react/(.*)$': '<rootDir>/../../node_modules/react/$1',
  },
  clearMocks: true,
  restoreMocks: true,
};
