# Huedown Game Rules

The exact rules of the three Huedown games, for building and testing them. The rule books that players read in the app are written from this page. Their text is in `apps/huedown-mobile/src/theme/ruleBooks.ts`, so change both together.

| Game | In short | Status |
|---|---|---|
| Huedown Classic | Match the color, number or symbol, and empty your hand | ✅ Built |
| Huedown Ruthless | Penalties grow, but you can borrow, block and come back as a ghost | ✅ Built |
| Huedown Two-Face | Every card has two sides, and you can't see your own backs | ⏳ Pending (KI-51, KI-52) |

The numbers for Ruthless and Two-Face are a starting point: cards in the deck, debt size, the 15-card limit for ghosts, the bounty of 4, the 4 cards in a row and how often computer players lie. Simulated rounds test them before any screens are built, and the user approves changes.

## 1. Rules for all three games

- One person plays against 1 to 9 computer players. Everyone starts a round with 7 cards.
- The person starts round 1, Computer 1 starts round 2, and so on.
- On your turn, play a card that matches the current color, the number or the symbol, or draw one card. You can draw even if you could play. If the drawn card can be played, you may play any card that can be played, or pass. If the drawn card can't be played, your turn ends.
- The first card of a round is always a number card in Ruthless and Two-Face. If another card is turned over, it goes back and the pile is shuffled. In Classic, only Wild cards go back, and a Skip, Reverse or Draw Two takes effect as if the player before the starting player had played it.
- When you are down to one card, call Huedown within 4 seconds and before the next player moves, or draw 2 cards. If a move leaves you on the one card you already had, you don't call again.
- In the app, a computer player forgets to call 1 time in 5. You can catch them within 4 seconds and before the next player moves, and they draw 2 cards. If nobody catches them, nothing happens. The next computer player waits for the 4 seconds.
- When the draw pile is empty, the discard pile is shuffled into it, except for the top card. If there are still too few cards, a player draws what is left.
- With 2 players, Reverse works as a Skip.
- The first player to empty their hand wins the round at once. The effect of their last card does not happen.
- The round winner scores the points in every other hand. The first to 500 points wins the game.
- Number cards are worth their number. Other points are in each game's table.

## 2. Huedown Classic

| Card | In the deck | Effect | Points |
|---|---|---|---|
| 0 to 9 | 76: one 0 and two of each other number per color | None | Face value |
| Skip | 8 | The next player loses their turn | 20 |
| Reverse | 8 | Play changes direction | 20 |
| Draw Two | 8 | The next player draws 2 and loses their turn | 20 |
| Wild | 4 | You choose the color | 50 |
| Wild Draw Four | 4 | You choose the color. The next player draws 4 and loses their turn. Only playable when you have no card of the current color | 50 |

Total: 108 cards. Draw cards do not stack.

## 3. Huedown Ruthless

### 3.1 Cards

| Card | In the deck | Effect | Points |
|---|---|---|---|
| 0 to 9 | 80: two of each number per color | A 0 charges interest on debt. Any number can be a Shield | Face value |
| Skip | 12 | The next player loses their turn | 20 |
| Reverse | 12 | Play changes direction | 20 |
| Draw Two | 12 | Starts or grows a penalty by 2 | 20 |
| Draw Three | 8 | Starts or grows a penalty by 3 | 20 |
| Wild | 8 | You choose the color | 50 |
| Wild Draw Five | 4 | You choose the color, and start or grow a penalty by 5 | 50 |
| Wild Draw Ten | 4 | You choose the color, and start or grow a penalty by 10 | 50 |

Total: 140 cards. Wild draw cards can be played at any time.

### 3.2 Growing penalties

A draw card starts a penalty for the next player. That player can:

1. **Pass it on:** play a draw card of the same size or bigger, in any color. The sizes add up, and the next player faces the total.
2. **Take it:** use a Shield, then debt, then draw what is left, in that order. Their turn then ends, and the next player plays normally.

*Example: a Draw Two, then a Draw Three, then a Wild Draw Five make a penalty of 10. A Draw Two can't be added after the Draw Three.*

### 3.3 Shield

Play one number card of the current color to make the penalty smaller by that number.

- Only one Shield for each penalty. A number bigger than the penalty brings it to nothing, and the rest is lost.
- The Shield becomes the top card.
- If the Shield was your last card and the penalty is now nothing, you win the round. If some of it is left, you draw it, and can't use debt.
- You can't use your last card as a Shield while you hold a debt token (3.4).

*Example: you face 10 and the color is blue. You play a blue 6 and take 4.*

### 3.4 Debt

Instead of drawing, take debt tokens. Each covers up to 3 cards of the penalty. Nobody can hold more than 3 tokens.

- Debt only covers penalties from draw cards. It doesn't cover the Huedown penalty, interest or a normal draw.
- **Repay:** use your whole turn to give back one token. You don't play or draw.
- **Interest:** each time anyone plays a 0, also as a Shield, every player draws 1 card for each token they hold. This starts with the player after the one who played it. If the 0 is a Shield, interest comes before you take new debt and draw what is left.
- You can't play your last card while you hold a token.
- Debt ends with the round and is worth no points.

*Example: you face 7 and hold 1 token. You take 2 more, which cover 6, and draw 1.*

### 3.5 Ghosts

A player who holds 15 or more cards becomes a ghost. Their cards go under the discard pile, their debt is cleared, and they draw 3 cards.

- Ghosts take turns and can use Shields. They can't take debt, wear the crown or win the round.
- A ghost whose hand runs out, or reaches 15 cards, starts again with 3 new cards. If a ghost plays its last card, the card still has its effect.
- A ghost whose last card is a Shield draws what is left of the penalty. It gets 3 new cards only if nothing is left.
- Ghosts must call Huedown too, when they are down to one card.
- A player who becomes a ghost by drawing a card ends their turn.
- **Coming back:** if a ghost's play pushes a player who isn't a ghost to 15 cards, the ghost swaps their hand for 7 new cards and is a normal player again.
- For a penalty, the play belongs to whoever played its last draw card. For interest, it belongs to whoever played the 0. A normal draw or a Huedown penalty belongs to nobody.
- If only one player is not a ghost, that player wins the round. Check this after any ghost has come back. If one 0 affects several players, finish them one at a time.

### 3.6 Bounty

The player with the fewest cards wears the crown. Ghosts don't count, and nobody wears it when there is a tie.

- If a penalty makes the crown's wearer draw 4 or more cards, the player who played its last draw card discards one card of their choice.
- The crown is checked when the penalty is taken, before any Shield. Only cards that are drawn count, not cards covered by debt.
- The discarded card goes under the pile and has no effect. Nobody can discard their last card this way.
- If it leaves the player with one card, they must call Huedown.
- After a penalty, ghosts and comebacks come first, then the check for a round winner, and then the bounty.

## 4. Huedown Two-Face

### 4.1 Cards

Every card has a light side and a dark side. Each round, the sides are paired at random, so nobody can learn which belong together. The round starts on the light side.

| Light side | In the deck | Effect | Points |
|---|---|---|---|
| 1 to 9 | 72: two of each number per color | None | Face value |
| Skip | 8 | The next player loses their turn | 20 |
| Reverse | 8 | Play changes direction | 20 |
| Draw Two | 8 | The next player draws 2 and loses their turn | 20 |
| Flip | 8 | Everything turns over | 20 |
| Wild | 4 | Starts a color auction | 50 |

| Dark side | In the deck | Effect | Points |
|---|---|---|---|
| 1 to 9 | 72: two of each number per color | None | Face value |
| Double Skip | 8 | The next 2 players lose their turns. With 2 or 3 players, you play again | 30 |
| Reverse | 8 | Play changes direction | 20 |
| Draw Four | 8 | The next player draws 4 and loses their turn | 30 |
| Flip | 8 | Everything turns over | 20 |
| Wild | 4 | Starts a color auction | 50 |

Total: 108 cards. The dark side has its own four colors, chosen with the card design. Draw cards do not stack. Points count for the side in play when the round ends.

### 4.2 Flipping

When the game flips, every hand, the draw pile and the discard pile turn over.

- The card just played stays on top, and its other side sets the new color. The other side has no effect.
- If the other side is a Wild, the next player may play any card.

### 4.3 Liar's flip

You can't see the backs of your own cards. Everyone else can.

- Tap another player to see the backs of their cards.
- Before you play a Flip card, you must ask one opponent about your backs. They name the color you have most of, and how many of your backs are not number cards. Both parts can be a lie.
- After the answer, you can play the Flip card, play another card or draw. You can ask once per turn.
- Computer players follow the same rule. They choose an opponent at random, which can be you, and you can tell the truth or lie.
- Computer players lie about one time in three. They trust a player less after catching them in a lie in that game.
- The game never shows or hints at your own backs, and no computer player uses its own.

### 4.4 Pressure flip

When 4 cards of the same color are played in a row, the game flips.

- The first card of the round doesn't count. Drawing or passing doesn't break the row.
- A Wild counts as the color chosen in the auction.
- The fourth card's effect happens first, and then the game flips. Nobody is asked a question.
- The count starts again after every flip. The screen always shows it.

*Example: red 3, red Skip, red 7. The next red card flips the game, so a player can play a yellow 7 to block it.*

### 4.5 Color auction

When a Wild is played, everyone secretly bids from 0 to 10 cards, including the player who played it.

- The highest bidder draws that many cards and chooses the color.
- If there is a tie, the tied player who is next in the direction of play wins it. The player who played the Wild comes last.
- If everyone bids 0, the player who played the Wild chooses.
- Play then goes on after the player who played the Wild. The winner of the auction doesn't lose a turn.

## 5. Checks before the screens are built

At least 1,000 simulated rounds of each new game for 2, 4, 7 and 10 players must show:

- Every round ends. None gets stuck or runs out of moves.
- Round length, in turns, compared with Classic
- How often each twist is used, how often ghosts come back, and how many flips a round has
- That no seat wins much more often than the others

Two things to watch: Pressure flip may happen very often, because playing the same color is common, and Ruthless rounds may run long, because debt and ghosts keep players in.

### Results for Ruthless

1,000 rounds between computer players for each number of players, seed 1 (KI-49). No round got stuck.

| Players | Turns on average, Ruthless | Turns on average, Classic | Longest Ruthless round | Wins of the first seat | New ghosts | Ghosts who came back | Bounties |
|---|---|---|---|---|---|---|---|
| 2 | 27.2 | 30.7 | 206 | 49.3% | 38 | 0 | 17 |
| 3 | 34.4 | 37.9 | 164 | 35.0% | 107 | 0 | 10 |
| 4 | 41.4 | 44.2 | 140 | 26.1% | 162 | 0 | 11 |
| 5 | 48.5 | 52.5 | 167 | 23.0% | 234 | 8 | 5 |
| 6 | 55.6 | 57.6 | 182 | 19.1% | 265 | 0 | 5 |
| 7 | 63.8 | 64.0 | 220 | 16.5% | 383 | 9 | 8 |
| 8 | 69.0 | 69.2 | 269 | 14.5% | 507 | 9 | 7 |
| 9 | 74.3 | 75.7 | 222 | 14.6% | 589 | 14 | 7 |
| 10 | 80.4 | 80.8 | 197 | 12.3% | 697 | 18 | 8 |

- Rounds are about as long as in Classic, and no seat wins much more often than the others.
- Shields, debt, interest and penalties that are passed on are common.
- The limit for ghosts was 25 cards at first. That gave only 410 ghosts in these 9,000 rounds, and 1 of them came back. The user chose 15.
- Bounties and comebacks are still rare, because the computer players borrow and shield well.
- With 2 players, the round ends as soon as one of them is a ghost. A Wild Draw Ten against 7 cards does that, unless they borrow, shield or pass it on.

## 6. Not in the first version

- Playing with friends on one phone (KI-53), and online (KI-28)
- Two worlds, Secret contracts and Living rulebook (KI-54). Two worlds can't be combined with Two-Face, because it removes the secret backs and the single flip
- Ruthless and Two-Face in the web game
