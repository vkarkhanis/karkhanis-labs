# @ki/huedown-engine

Pure TypeScript Huedown game engine — platform-agnostic, zero UI dependencies.

Runs more than one game. **Huedown Ruthless** has growing penalties, debt and ghosts. **Huedown Classic** is the default, with classic color-matching rules including card matching, action card resolution, Huedown call/challenge mechanics, scoring, multi-round play, and a rule-based AI opponent.

## Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 8

## Setup

From the **monorepo root** (`interactive/`):

```bash
pnpm install
```

## Build

```bash
# Build the engine (and its dependency @ki/shared-utils)
pnpm build --filter @ki/huedown-engine
```

## Test

```bash
# Run all engine tests
pnpm test --filter @ki/huedown-engine

# Run tests in watch mode (from engine directory)
cd packages/huedown-engine
pnpm test:watch

# Run tests with coverage report
pnpm test:coverage --filter @ki/huedown-engine
```

### Coverage Targets

All modules target **≥85% branch coverage**. Current coverage:

| Module | Statements | Branches | Functions | Lines |
|--------|-----------|----------|-----------|-------|
| **Overall** | 98.6% | 96.8% | 100% | 99.63% |
| `core/RuleEngine` | 100% | 100% | 100% | 100% |
| `core/ActionResolver` | 97% | 97% | 100% | 97% |
| `core/GameEngine` | 98.65% | 86.25% | 100% | 98.65% |
| `core/ScoreEngine` | 100% | 87% | 100% | 100% |
| `core/AIPlayer` | 100% | 95% | 100% | 100% |
| `games/*` | 100% | 99.53% | 100% | 100% |
| `models/*` | 100% | 100% | 100% | 100% |

## Run Simulation

The engine includes a CLI simulation that plays a complete Huedown round with colorized terminal output.

```bash
# From monorepo root
pnpm --filter @ki/huedown-engine simulate

# Or from the engine directory
cd packages/huedown-engine
pnpm simulate

# Custom seed, player count, and winning score
npx tsx src/simulation.ts 123          # seed=123, 2 players, 500 pts
npx tsx src/simulation.ts 42 4         # seed=42, 4 players, 500 pts
npx tsx src/simulation.ts 42 2 200     # seed=42, 2 players, 200 pts to win
npx tsx src/simulation.ts 999 10 100   # seed=999, 10 players, 100 pts
```

The simulation will:
- Create a game with the given seed (deterministic — same seed = same game)
- Play multiple rounds until a player reaches the winning score
- Use the AI engine to make strategic decisions for all players
- Show each player's starting hand (colorized) each round
- Log every turn: card played, cards drawn, Huedown calls, direction changes
- Display round scores, cumulative scoreboard, and the final game winner
- Verify card integrity (108 cards accounted for)

### Many Rounds at Once

This plays many separate rounds between computer players, who always call Huedown:

```bash
# [game] [players] [rounds] [seed]. The defaults are: classic 4 1000 1
pnpm --filter @ki/huedown-engine simulate:rounds classic 7 1000
```

It reports the length of a round in turns, the wins for each seat, how often each special move was made, the game's own twists (such as ghosts in Ruthless), and the rounds that never ended. The first seat starts every round. A stuck round is listed with its seed, and playing 1 round with that seed repeats it. The command fails if any round is stuck.

### Example Output

```
============================================================
  HUEDOWN GAME SIMULATION
  Seed: 42 | Players: 2 | Win at: 100 pts
============================================================

============================================================
  ROUND 1
============================================================

Players:
  You: red-6, red-3, red-1, yellow-draw2, yellow-6, yellow-5, wild-draw4
  AI Player 1: blue-5, green-reverse, green-1, green-4, red-draw2, green-3, red-8
...
[Turn  17] You plays red-1  (0 cards left)

🏆 You wins the round in 17 turns!

You scores: 104 points this round

📊 Scoreboard:
  You: 104 pts
  AI Player 1: 0 pts

🎉🎉🎉 You WINS THE GAME with 104 points! 🎉🎉🎉

Card integrity: 108/108
```

## Engine API

### Game Lifecycle

```typescript
import {
  createGame,
  playCard,
  drawCardAction,
  passTurn,
  callHuedown,
  challengeHuedown,
  getTopDiscard,
  getCurrentPlayerPlayableCards,
} from '@ki/huedown-engine';
```

| Function | Description |
|----------|-------------|
| `createGame(config)` | Create a new game — deals 7 cards, flips first discard, applies first-card effects |
| `playCard(state, cardIndex, chosenColor?)` | Play a card from the current player's hand |
| `drawCardAction(state)` | Current player draws one card from the draw pile |
| `passTurn(state)` | Current player passes (after drawing) |
| `makeSpecialMove(state, playerIndex, move)` | A player answers the open question, or the current player makes a special move of the game |
| `movingPlayers(state)` | The players the game is waiting for |
| `canDrawOrPass(state)` | Whether the current player can draw or pass now |
| `callHuedown(state, playerIndex)` | Player calls "Huedown!" before playing second-to-last card |
| `challengeHuedown(state, challengerIndex, targetIndex)` | Challenge a player who forgot to call Huedown (target draws 2) |
| `getTopDiscard(state)` | Get the top card of the discard pile |
| `getCurrentPlayerPlayableCards(state)` | Get all playable cards for the current player |
| `endRound(state)` | Apply round scoring, check for game winner |
| `startNewRound(state)` | Start a new round with fresh deck and hands |

### More Than One Game

`GameConfig.game` names the game, and `classic` is the default. Each game is a `GameRules` object (`src/games/GameRules.ts`) with its own deck, first card, legal plays, card effects, points, special moves and computer player. The engine does what all games share: dealing, drawing, passing, the Huedown call, winning a round and the winning score.

To add a game, write its `GameRules` and add it to the list in `src/games/index.ts`. `biddingGame` in `src/testing.ts` is a small example that only tests use. Tests add it with `registerGame`.

- **Questions:** a card effect can set `state.question` to ask one or more players something. Until everyone in `waitingFor` has answered with `makeSpecialMove`, nobody can play, draw or pass.
- **Special moves by choice:** without a question, `makeSpecialMove` is for the current player, for example to pay something back instead of playing.
- **Game data:** a game keeps what only it needs in `state.gameData`. It must be plain data, so a game can be saved as JSON.
- **Computer players:** `rulesOf(state).computer` chooses for the game being played. The exported `chooseAction` and `chooseAfterDraw` are the ones for Classic. A computer player answers a question with an action of type `AIActionType.SpecialMove`.

Optional rules, which Classic doesn't use:

| Rule | When the engine asks |
|---|---|
| `refillHand` | A player played their last card, but may get new cards instead of winning |
| `canDrawOrPass` | Before a draw or a pass, for example to stop both during a penalty |
| `afterDraw` | After a normal draw. It can end the round |
| `beforePass` | Before the turn passes |
| `twists` | After each move of a simulation, for things worth counting |

### Ruthless

The rules are in `documents/huedown/game-rules.md`, section 3. `ruthlessData(state)` gives the debt tokens, the ghosts and the open penalty. `crownHolder`, `isShield`, `penaltyLeft`, `mostNewDebt` and `drawSize` answer questions a screen may have.

| Special move | When |
|---|---|
| `{ kind: 'takePenalty', shieldCardId?, debt? }` | The current player faces a penalty and doesn't pass it on. `debt` is the number of new tokens |
| `{ kind: 'repay' }` | The current player gives back a token, before drawing and not during a penalty |
| `{ kind: 'bounty', cardId }` | The answer to the `bounty` question |

To pass a penalty on, play a draw card with `playCard`. `getCurrentPlayerPlayableCards` lists the ones that are big enough.

A computer player passes a penalty on if it can, and otherwise picks the Shield and debt that cost it least. It repays when it can't play, or when debt would soon stop it from winning. It keeps big draw cards for a player who is close to winning, and ghosts play them at once.

### Rule Helpers

`canPlayCard`, `getPlayableCards` and `wasWildDrawFourLegal` are for Classic. For any game, use `getCurrentPlayerPlayableCards`.

| Function | Description |
|----------|-------------|
| `canPlayCard(card, topDiscard, currentColor, hand?)` | Check if a specific card can be played |
| `getPlayableCards(hand, topDiscard, currentColor)` | Filter a hand to only playable cards |
| `wasWildDrawFourLegal(hand, color, cardId)` | Check if a WD4 play was legal (for challenges) |

### Scoring

| Function | Description |
|----------|-------------|
| `calculateHandPoints(hand)` | Calculate total point value of a hand |
| `calculateRoundScore(state)` | Calculate round winner's score from opponents' remaining cards |
| `applyRoundScore(state)` | Apply round score to cumulative scores, check for game winner |
| `getLeader(state)` | Get the current leader (highest cumulative score) |

### AI Player

| Function | Description |
|----------|-------------|
| `chooseAction(state, playerIndex)` | AI chooses best action (play card, draw, or call Huedown) |
| `chooseAfterDraw(state, playerIndex, drawnCard)` | AI decides whether to play a just-drawn card |
| `chooseBestColor(hand)` | AI picks optimal color for Wild/WD4 play |
| `getAITurnDelay(randomFn?)` | Get a random delay (800–1500ms) for realistic pacing |

### Config

```typescript
const config: GameConfig = {
  mode: GameMode.SinglePlayer,    // or GameMode.LocalMultiplayer
  game: 'classic',                // Optional: which game to play
  playerNames: ['Alice'],         // Human player names
  aiPlayerCount: 3,               // Number of AI opponents
  seed: 42,                       // Optional: deterministic shuffle
  winningScore: 500,              // Optional: points to win (default 500)
};
```

### AI Strategy

The AI uses a **weighted card scoring** system (no ML):

1. **Draw Two** (score: 80) — highest priority, strong disruption
2. **Skip** (score: 70) — disrupts opponent's turn
3. **Reverse** (score: 60, or 70 in 2-player) — disrupts turn order
4. **Number cards** (score: 40–50) — prefer dominant hand color; shed high-value cards first
5. **Wild** (score: 10) — saved as late-game resource
6. **Wild Draw Four** (score: 5) — absolute last resort

The AI always calls Huedown when playing its second-to-last card.

## Project Structure

```
packages/huedown-engine/
├── src/
│   ├── core/
│   │   ├── RuleEngine.ts        # Card matching & play validation
│   │   ├── ActionResolver.ts    # Action card effect resolution
│   │   ├── GameEngine.ts        # Game lifecycle & state management
│   │   ├── ScoreEngine.ts       # Point calculation & win conditions
│   │   └── AIPlayer.ts          # Rule-based AI opponent
│   ├── models/
│   │   ├── Card.ts              # Card types, colors, point values
│   │   ├── Deck.ts              # Deck build, shuffle, draw, reshuffle
│   │   ├── Player.ts            # Player state & hand management
│   │   └── GameState.ts         # Full game state interface
│   ├── utils/
│   │   └── validators.ts        # Game config validation
│   ├── games/
│   │   ├── GameRules.ts         # What each game must supply
│   │   ├── classic.ts           # Huedown Classic
│   │   ├── ruthless.ts          # Huedown Ruthless
│   │   ├── ruthlessState.ts     # What Ruthless remembers, and questions about it
│   │   ├── ruthlessComputer.ts  # The computer players of Ruthless
│   │   └── index.ts             # The list of games
│   ├── simulation.ts            # Plays one game in the terminal
│   ├── simulateRounds.ts        # Plays many rounds and reports on them
│   ├── testing.ts               # A small game for tests
│   └── index.ts                 # Public API barrel export
├── __tests__/
│   ├── unit/
│   │   ├── RuleEngine.test.ts
│   │   ├── ActionResolver.test.ts
│   │   ├── GameEngine.test.ts
│   │   ├── ScoreEngine.test.ts
│   │   ├── AIPlayer.test.ts
│   │   ├── Card.test.ts
│   │   ├── Deck.test.ts
│   │   ├── Player.test.ts
│   │   ├── GameState.test.ts
│   │   ├── games.test.ts            # Choosing a game, questions, special moves
│   │   ├── ruthless.test.ts         # Every rule and example of Ruthless
│   │   ├── ruthlessComputer.test.ts # How its computer players decide
│   │   └── validators.test.ts
│   └── integration/
│       ├── classicUnchanged.test.ts # Classic, move by move, against a recording
│       ├── ruthlessRounds.test.ts   # Rounds of Ruthless, with the rules checked after every move
│       ├── simulateRounds.test.ts   # Many rounds of each game
│       ├── fullGame.test.ts         # Single-round simulation tests
│       └── multiRoundAI.test.ts     # Multi-round AI game tests
├── scripts/
│   └── simulate-rounds.ts       # The simulate:rounds command
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

## Rules Implemented

Huedown Classic follows the **classic color-matching rules**. The rules of every game are in `documents/huedown/game-rules.md`.

- **Card matching**: Play by color, number, or symbol
- **Wild cards**: Playable on any card; player chooses next color
- **Wild Draw Four**: Only playable if player has no cards matching the current color
- **Skip**: Next player loses their turn
- **Reverse**: Reverses play direction; acts as Skip in 2-player games
- **Draw Two**: Next player draws 2 and loses their turn
- **No stacking**: Draw Two and Wild Draw Four cannot be stacked
- **Draw rule**: Draw ONE card; if playable, may play immediately; otherwise pass
- **Huedown call**: Must call when playing second-to-last card; penalty of 2 cards if challenged
- **First discard**: Wild/WD4 reshuffled; action cards affect first player
- **Scoring**: Number = face value, Skip/Reverse/Draw Two = 20pts, Wild/WD4 = 50pts
- **Multi-round**: Play continues across rounds until a player reaches the winning score (default 500)
- **AI opponent**: Rule-based strategic AI that never makes illegal moves
