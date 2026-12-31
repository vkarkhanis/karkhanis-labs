import { RuleBook } from '../components/RuleBook';
import type { ScreenProps } from '../navigation/types';

/** A rule book opened from Home. During a game, the book opens on top of the table instead. */
export function RulesScreen({ navigation, route }: ScreenProps<'Rules'>) {
  return (
    <RuleBook
      game={route.params?.game}
      closeTitle="Back"
      // Unlike goBack, a second fast tap does nothing
      onClose={() => navigation.popTo('HowToPlay')}
    />
  );
}
