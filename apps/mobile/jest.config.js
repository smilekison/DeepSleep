module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  // This monorepo installs the renderer at the root and React within the app;
  // force all test imports to use one React instance to avoid invalid hook calls.
  moduleNameMapper: {
    '^react
  clearMocks: true,
  restoreMocks: true,
};
: '<rootDir>/../../node_modules/react',
    '^react/(.*)
  clearMocks: true,
  restoreMocks: true,
};
: '<rootDir>/../../node_modules/react/$1',
  },
  clearMocks: true,
  restoreMocks: true,
};
