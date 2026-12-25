import { registerRootComponent } from 'expo';

// Builds made with EXPO_PUBLIC_SHOW_ALL_CARDS=1 get a button that shows every card, for testing.
// All other builds leave that code out.
if (process.env.EXPO_PUBLIC_SHOW_ALL_CARDS === '1') {
  registerRootComponent(require('./src/dev/TestApp').TestApp);
} else {
  registerRootComponent(require('./src/App').App);
}
