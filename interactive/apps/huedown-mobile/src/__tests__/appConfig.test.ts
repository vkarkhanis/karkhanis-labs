import { BOARD_COLORS } from '@ki/huedown-theme';
import { expo } from '../../app.json';
import { DISPLAY_FONT } from '../theme/fonts';

/** app.json cannot import code, so these keep its copies the same as the app's. */
describe('app.json', () => {
  it('uses the permanent app ID on both platforms', () => {
    expect(expo.ios.bundleIdentifier).toBe('com.interactive.huedown');
    expect(expo.android.package).toBe('com.interactive.huedown');
  });

  it('opens on the same purple as the screens', () => {
    expect(expo.backgroundColor).toBe(BOARD_COLORS.felt);
    expect(expo.plugins).toContainEqual([
      'expo-splash-screen',
      { backgroundColor: BOARD_COLORS.felt },
    ]);
  });

  it('builds the title font under the name the app uses', () => {
    expect(JSON.stringify(expo.plugins)).toContain(`"fontFamily":"${DISPLAY_FONT}"`);
  });
});
