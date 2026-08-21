module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((@)?react-native|@react-navigation|@react-native-async-storage|react-native-safe-area-context|react-native-screens)/)',
  ],
};
