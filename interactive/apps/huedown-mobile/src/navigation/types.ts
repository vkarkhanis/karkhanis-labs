import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Home: undefined;
  /** Without a game, it sets up Classic. */
  Setup: { game: string } | undefined;
  Game: undefined;
  /** Which rule book to read. */
  HowToPlay: undefined;
  /** Without a game, it is the Classic book. */
  Rules: { game: string } | undefined;
};

export type ScreenProps<Name extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  Name
>;
