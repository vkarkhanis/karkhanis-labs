import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Card } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import { cardName } from '../theme/names';
import { ruleBookFor, type RuleBlock, type RulePicture, type RuleTopic } from '../theme/ruleBooks';
import { BackButton } from './BackButton';
import { CardFace } from './CardFace';
import { Heading } from './Heading';
import { Arrow } from './game/GameTable';
import { Robot } from './game/PlayerIcon';
import { Crown, Ghost, ShieldBadge, Token } from './game/RuthlessIcon';

const CARD_SIZE = { width: 44, height: 66 };

interface RuleBookProps {
  /** The engine's name for the game. Without one, it is Classic. */
  game?: string;
  /** Says where closing the book leads. */
  closeTitle: string;
  onClose: () => void;
}

/** The rules of one game, as topics that open and close when they are tapped. */
export function RuleBook({ game, closeTitle, onClose }: RuleBookProps) {
  const { title, topics } = ruleBookFor(game);
  const { top, bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState<readonly string[]>([topics[0]!.title]);

  const toggle = (name: string) =>
    setOpen((names) =>
      names.includes(name) ? names.filter((other) => other !== name) : [...names, name],
    );

  return (
    <View style={[styles.screen, { paddingTop: top }]}>
      <BackButton title={closeTitle} onPress={onClose} />
      <ScrollView
        testID="rule-book"
        indicatorStyle="white"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}
      >
        <Heading fontSize={36}>{title}</Heading>
        {topics.map((topic) => (
          <Topic
            key={topic.title}
            topic={topic}
            open={open.includes(topic.title)}
            onPress={() => toggle(topic.title)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

interface TopicProps {
  topic: RuleTopic;
  open: boolean;
  onPress: () => void;
}

function Topic({ topic, open, onPress }: TopicProps) {
  return (
    <View style={styles.topic}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={topic.title}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.topicButton, pressed && styles.pressed]}
        onPress={onPress}
      >
        <Text style={[styles.topicTitle, open && styles.openTitle]}>{topic.title}</Text>
        <Text style={[styles.sign, open && styles.openTitle]} maxFontSizeMultiplier={1.5}>
          {open ? '−' : '+'}
        </Text>
      </Pressable>
      {open && (
        <View style={styles.blocks}>
          {topic.blocks.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </View>
      )}
    </View>
  );
}

function Block({ block }: { block: RuleBlock }) {
  if (typeof block === 'string') return <Text style={styles.text}>{block}</Text>;
  if ('example' in block) return <Example parts={block.example} />;
  if ('cards' in block) {
    return (
      <View style={styles.row}>
        {block.cards.map((card) => (
          <CardFace key={card.id} card={card} size={CARD_SIZE} />
        ))}
        <Text style={[styles.text, styles.beside]}>
          {block.text}
          {block.points !== undefined && (
            <Text style={styles.name}>{`\n${block.points} points`}</Text>
          )}
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.row}>
      {block.picture && (
        <View style={styles.picture}>
          <Picture name={block.picture} />
        </View>
      )}
      <Text style={[styles.text, styles.beside]}>
        <Text style={styles.name}>{block.name}: </Text>
        {block.text}
      </Text>
    </View>
  );
}

/** Screen readers read an example as one sentence. */
function Example({ parts }: { parts: (string | Card)[] }) {
  const words = parts.map((part) => (typeof part === 'string' ? part : cardName(part)));
  return (
    <View accessible accessibilityLabel={`Example: ${words.join(' ')}`} style={styles.example}>
      {parts.map((part, i) =>
        typeof part === 'string' ? (
          <Text key={i} style={styles.text}>
            {part}
          </Text>
        ) : (
          <CardFace key={i} card={part} size={CARD_SIZE} />
        ),
      )}
    </View>
  );
}

function Picture({ name }: { name: RulePicture }) {
  switch (name) {
    case 'arrow':
      return <Arrow pointsRight width={40} />;
    case 'crown':
      return <Crown size={30} />;
    case 'ghost':
      return <Ghost color={PAPER} size={28} />;
    case 'robot':
      return <Robot color={PAPER} size={28} />;
    case 'shield':
      return <ShieldBadge />;
    case 'token':
      return <Token size={26} />;
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  pressed: { opacity: 0.6 },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 16, gap: 10 },
  topic: { borderRadius: 14, backgroundColor: BOARD_COLORS.feltLight },
  topicButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  topicTitle: { flex: 1, color: PAPER, fontSize: 19, fontWeight: '700' },
  openTitle: { color: CARD_COLORS.YELLOW },
  sign: { color: PAPER, fontSize: 24, fontWeight: '700' },
  blocks: { gap: 14, paddingHorizontal: 16, paddingBottom: 16 },
  text: { color: PAPER, fontSize: 17, lineHeight: 25 },
  name: { color: CARD_COLORS.YELLOW, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  beside: { flex: 1 },
  picture: { width: 40, alignItems: 'center' },
  example: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: BOARD_COLORS.feltDark,
  },
});
