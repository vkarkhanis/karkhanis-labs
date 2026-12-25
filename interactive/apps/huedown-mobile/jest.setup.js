// There is no native side in unit tests, so use the library's own stand-in for the screen edges.
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
