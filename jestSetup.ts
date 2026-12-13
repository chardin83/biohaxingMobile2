// jestSetup.ts
// Mock for AsyncStorage in Jest environment

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated/src/initializers.native', () => ({ initializeReanimatedModule: jest.fn() }));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);


jest.mock('react-native-popup-menu', () => {
  const React = require('react');
  return {
    MenuProvider: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
    Menu: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
    MenuOptions: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
    MenuOption: ({ children }: any) => React.createElement(React.Fragment, null, children),
    MenuTrigger: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: jest.fn(() => ({ bottom: 0 })),
}));
