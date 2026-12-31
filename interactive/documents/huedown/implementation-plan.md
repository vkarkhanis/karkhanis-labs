# Huedown Game — Implementation Plan

## 1. Project Overview

A polished, professional, and visually stunning Huedown card game, built within the **karkhanis-interactive** monorepo — a multi-app gaming studio repository that hosts multiple independently deployable games and shared infrastructure.

### Platforms

- **Web** (React + TypeScript, playable in any modern browser)
- **Mobile** (React Native + TypeScript, Android & iOS)
- **Shared game engine** (pure TypeScript library, platform-agnostic)

### Game Modes

- **Single Player vs AI**: Play against 1–9 AI-controlled opponents with intelligent card strategy
- **Local Multiplayer (Hot-Seat)**: 2–10 human players on the same device with pass-device flow
- **Online Multiplayer**: Deferred to future version (architecture designed to support it later)

### Games

- **Huedown Classic**: classic color-matching rules. On web and mobile
- **Huedown Ruthless** and **Huedown Two-Face**: our own rules, on mobile only, planned for the first release

All three have their own card design, smooth animations, and elegant UX.

### Rules Reference

The exact rules of all three games are in [game-rules.md](game-rules.md). Huedown Classic strictly follows the **classic color-matching rules**. Key clarifications for Classic:
- **No stacking**: Draw Two cannot be stacked on Draw Two; Wild Draw Four cannot be stacked
- **Wild Draw Four legality**: Can only be played if the player has no cards matching the current color (with challenge mechanic)
- **Reverse in 2-player**: Acts as a Skip card
- **First card flipped**: If Wild or Wild Draw Four, reshuffle and flip again; if action card, first player is affected
- **Draw rule**: Player draws ONE card; if playable, may play it immediately; otherwise turn passes
- **NOT implemented** (house rules / other versions): Jump-In, 7-0 swap, stacking, progressive draws, or any variant rules

---

## 2. Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Shared Game Engine** | TypeScript (pure logic, no UI) | Reusable across web & mobile; strongly typed; testable |
| **AI Engine** | Pure TypeScript (part of huedown-engine) | Rule-based AI with weighted card selection strategy |
| **Web App** | React 18 + TypeScript + Vite | Fast dev experience, large ecosystem, Vite for speed |
| **Web Styling** | styled-components | CSS-in-JS with dynamic theming per card color; scoped styles, no class conflicts |
| **Card Rendering** | SVG (web) / React Native SVG | Vector-based Huedown card design, scalable at any resolution |
| **Mobile App** | Expo 58 + React Native 0.88 + TypeScript | Single codebase for Android & iOS, on the versions Traxettle already ships |
| **Mobile Navigation** | React Navigation 7 | Industry-standard RN navigation |
| **Mobile UI** | Plain React Native components | The cards and board are custom, so a component library adds little |
| **State Management** | Zustand, with the turn flow in `@ki/huedown-store` | One copy of the turn flow for web and mobile |
| **Testing — Unit** | Vitest (web + engine) / Jest (mobile) | Fast, TypeScript-native |
| **Testing — E2E Web** | Playwright | Cross-browser, reliable |
| **Testing — E2E Mobile** | Maestro | Required by `.github/CONTRIBUTING.md`, and already used for Traxettle |
| **Testing — Coverage** | Istanbul / v8 (via Vitest/Jest) | 85%+ coverage target |
| **Monorepo Tooling** | Turborepo + pnpm workspaces | Fast builds, caching, dependency hoisting |
| **Linting / Formatting** | ESLint + Prettier | Consistency across packages |
| **CI** | GitHub Actions (recommended) | Automated test + lint on every PR |
| **Icons** | Lucide React (web) / Lucide React Native | Consistent iconography |
| **Animations (Web)** | Framer Motion | Smooth card dealing, playing, drawing animations |
| **Animations (Mobile)** | React Native Reanimated | 60fps native-thread animations |

---

## 3. Card Design

Huedown has its own look. Cards are SVG, drawn by `CardFace.tsx` and `CardBack.tsx` in each app. The colors, labels and symbols come from `@ki/huedown-theme`, shared by web and mobile. If you change a card's layout, change it in both apps. See `card-preview.html` for every card type.

- **Palette**: Red `#D7263D`, Yellow `#F5B041`, Green `#1B998B`, Blue `#4361EE`, ink `#1B1735`, paper `#FBF7EF`
- **Card face**: full card color, a paper-colored diamond in the center with the number or symbol, and a label in two opposite corners
- **Skip and Reverse**: our own drawn signs. Do not use emoji on cards, because every phone draws them differently
- **Wild cards**: ink background, with the four hues in bands across the diamond
- **Card back**: ink background, with the four hues stepping down from left to right above the Huedown name
- **Table**: midnight purple
- **Card states**: a ring on playable cards, a lift on hover, faded when it is not your turn, and a shake on an invalid play

---

## 4. Monorepo Structure — `karkhanis-interactive`

The root repository is **karkhanis-interactive**, a multi-game studio monorepo. Huedown is one of several games that will live here. Each app is **independently deployable** while sharing common utilities, components, configurations, and scripts.

### Design Principles

- **`apps/`** — Independently deployable applications. Each app has its own `package.json`, build config, and can be deployed on its own.
- **`packages/`** — Shared libraries consumed by one or more apps. Split into:
  - **Game-specific engines** (e.g., `huedown-engine`, future `chess-engine`) — pure logic, no UI
  - **Shared packages** — cross-cutting utilities, UI primitives, and configs reusable across ALL games
- **Independent deployability** — Running `pnpm build --filter huedown-web` or `pnpm build --filter huedown-mobile` produces a standalone deployable artifact.
- **Shared configs** — ESLint, TypeScript, Prettier configs live in dedicated packages and are extended by all apps/packages.

### Future Vision

```
apps/
  ├── huedown-web/           ← Current scope
  ├── huedown-mobile/        ← Current scope
  ├── chess-web/         ← Future
  ├── chess-mobile/      ← Future
  ├── bow-arrow-web/     ← Future
  └── bow-arrow-mobile/  ← Future

packages/
  ├── huedown-engine/        ← Current scope
  ├── huedown-store/         ← Current scope
  ├── chess-engine/      ← Future
  ├── bow-arrow-engine/  ← Future
  ├── shared-ui/         ← Current scope (grows with each game)
  ├── shared-utils/      ← Current scope (grows with each game)
  ├── eslint-config/     ← Current scope
  └── tsconfig/          ← Current scope
```

### Full Directory Tree (Current Scope — Huedown)

**Root path**: `interactive/` in the `karkhanis-labs` repository

```
interactive/
│
├── apps/
│   ├── huedown-web/                            # Huedown Web Application (React + Vite)
│   │   ├── public/
│   │   │   └── fonts/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── Card/
│   │   │   │   │   ├── CardFace.tsx        # SVG-based card
│   │   │   │   │   ├── CardBack.tsx        # SVG card back design
│   │   │   │   │   └── CardSvg.tsx         # SVG path definitions & rendering
│   │   │   │   ├── Hand/
│   │   │   │   │   └── PlayerHand.tsx      # Fan of cards in hand
│   │   │   │   ├── Board/
│   │   │   │   │   ├── GameBoard.tsx       # Main play area
│   │   │   │   │   ├── DiscardPile.tsx
│   │   │   │   │   ├── DrawPile.tsx
│   │   │   │   │   └── DirectionIndicator.tsx
│   │   │   │   ├── Players/
│   │   │   │   │   ├── PlayerInfo.tsx      # Name, card count, score
│   │   │   │   │   └── PlayerList.tsx
│   │   │   │   ├── Dialogs/
│   │   │   │   │   ├── ColorPicker.tsx     # Wild card color selection
│   │   │   │   │   ├── HuedownCallDialog.tsx
│   │   │   │   │   └── GameOverDialog.tsx
│   │   │   │   └── Layout/
│   │   │   │       ├── Header.tsx
│   │   │   │       └── Footer.tsx
│   │   │   ├── screens/
│   │   │   │   ├── HomeScreen.tsx          # Title, new game, settings
│   │   │   │   ├── LobbyScreen.tsx         # Game mode + player setup
│   │   │   │   ├── GameScreen.tsx          # Main gameplay
│   │   │   │   └── ScoreScreen.tsx         # Round/game results
│   │   │   ├── store/
│   │   │   │   └── gameStore.ts            # Zustand store, from @ki/huedown-store
│   │   │   ├── hooks/
│   │   │   │   ├── useGame.ts
│   │   │   │   └── useAnimations.ts
│   │   │   ├── styles/
│   │   │   │   ├── theme.ts               # styled-components theme
│   │   │   │   ├── GlobalStyles.ts        # Global reset + base styles
│   │   │   │   └── cardDesign.ts          # SVG path data & color constants
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   ├── __tests__/
│   │   │   ├── unit/
│   │   │   │   ├── components/
│   │   │   │   └── store/
│   │   │   ├── integration/
│   │   │   │   └── gameFlow.test.tsx
│   │   │   └── e2e/
│   │   │       ├── newGame.spec.ts         # Playwright
│   │   │       ├── gameplay.spec.ts
│   │   │       ├── aiGame.spec.ts
│   │   │       └── scoring.spec.ts
│   │   ├── index.html
│   │   ├── package.json                    # name: "@ki/huedown-web"
│   │   ├── tsconfig.json                   # extends @ki/tsconfig
│   │   ├── vite.config.ts
│   │   └── playwright.config.ts
│   │
│   └── huedown-mobile/                         # Huedown for Android and iOS (Expo): see 5.4
│       ├── src/                            # components, screens, navigation, theme, __tests__ (Jest)
│       ├── maestro/                        # Maestro flows
│       ├── app.json                        # app ID com.interactive.huedown
│       └── package.json                    # name: "@ki/huedown-mobile"
│
├── packages/
│   ├── huedown-engine/                         # Huedown Game Engine (pure TS, no UI)
│   │   ├── src/
│   │   │   ├── models/
│   │   │   │   ├── Card.ts                # Card types, colors, values
│   │   │   │   ├── Deck.ts                # Deck creation, shuffle, draw
│   │   │   │   ├── Player.ts              # Player state, hand management
│   │   │   │   └── GameState.ts           # Full game state interface
│   │   │   ├── core/
│   │   │   │   ├── GameEngine.ts          # Main game loop, turn logic
│   │   │   │   ├── RuleEngine.ts          # Card matching, action resolution
│   │   │   │   ├── ScoreEngine.ts         # Point calculation, win detection
│   │   │   │   └── ActionResolver.ts      # Skip, Reverse, Draw2, Wild, WD4
│   │   │   ├── ai/
│   │   │   │   ├── AIPlayer.ts            # AI decision-making engine
│   │   │   │   └── strategies.ts          # Card selection heuristics
│   │   │   ├── utils/
│   │   │   │   └── validators.ts          # Huedown-specific input validation
│   │   │   └── index.ts                   # Public API barrel export
│   │   ├── __tests__/
│   │   │   ├── unit/
│   │   │   │   ├── Card.test.ts
│   │   │   │   ├── Deck.test.ts
│   │   │   │   ├── Player.test.ts
│   │   │   │   ├── GameEngine.test.ts
│   │   │   │   ├── RuleEngine.test.ts
│   │   │   │   ├── ScoreEngine.test.ts
│   │   │   │   ├── ActionResolver.test.ts
│   │   │   │   └── AIPlayer.test.ts
│   │   │   └── integration/
│   │   │       ├── fullGame.test.ts
│   │   │       ├── aiGame.test.ts
│   │   │       └── edgeCases.test.ts
│   │   ├── package.json                   # name: "@ki/huedown-engine"
│   │   ├── tsconfig.json                  # extends @ki/tsconfig
│   │   └── vitest.config.ts
│   │
│   ├── huedown-store/                          # Turn flow for every Huedown app (no React, no browser code)
│   │   ├── src/
│   │   │   ├── gameStore.ts               # Moves, computer turns, Huedown countdown
│   │   │   ├── testing.ts                 # Test helpers, from @ki/huedown-store/testing
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   └── package.json                   # name: "@ki/huedown-store"
│   │
│   ├── huedown-theme/                          # Huedown colors, shared by web and mobile
│   │   ├── src/index.ts
│   │   ├── __tests__/
│   │   └── package.json                   # name: "@ki/huedown-theme"
│   │
│   ├── shared-ui/                          # Shared UI components (cross-game)
│   │   ├── src/
│   │   │   ├── web/                       # React web components
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   ├── Toast.tsx
│   │   │   │   ├── LoadingSpinner.tsx
│   │   │   │   └── index.ts
│   │   │   ├── native/                    # React Native components
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   ├── Toast.tsx
│   │   │   │   ├── LoadingSpinner.tsx
│   │   │   │   └── index.ts
│   │   │   └── tokens/                    # Shared design tokens
│   │   │       ├── colors.ts              # Brand colors, game-agnostic palette
│   │   │       ├── spacing.ts
│   │   │       ├── typography.ts
│   │   │       └── index.ts
│   │   ├── __tests__/
│   │   ├── package.json                   # name: "@ki/shared-ui"
│   │   ├── tsconfig.json
│   │   └── vitest.config.ts
│   │
│   ├── shared-utils/                       # Shared utilities (cross-game)
│   │   ├── src/
│   │   │   ├── shuffle.ts                 # Fisher-Yates shuffle (any array)
│   │   │   ├── random.ts                  # Seeded random number generator
│   │   │   ├── eventEmitter.ts            # Typed event emitter
│   │   │   ├── deepClone.ts              # Immutable state helper
│   │   │   ├── timer.ts                   # Configurable delay / debounce
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   │   ├── shuffle.test.ts
│   │   │   ├── random.test.ts
│   │   │   ├── eventEmitter.test.ts
│   │   │   └── deepClone.test.ts
│   │   ├── package.json                   # name: "@ki/shared-utils"
│   │   ├── tsconfig.json
│   │   └── vitest.config.ts
│   │
│   ├── eslint-config/                      # Shared ESLint configuration
│   │   ├── base.js                        # Base rules for all packages
│   │   ├── react.js                       # React-specific rules
│   │   ├── react-native.js               # RN-specific rules
│   │   └── package.json                   # name: "@ki/eslint-config"
│   │
│   └── tsconfig/                           # Shared TypeScript configurations
│       ├── base.json                      # Strict TS base config
│       ├── react.json                     # React web tsconfig
│       ├── react-native.json              # RN tsconfig
│       ├── library.json                   # Pure TS library tsconfig
│       └── package.json                   # name: "@ki/tsconfig"
│
├── scripts/                                # Shared build/deploy/CI scripts
│   ├── build-all.sh                       # Build every app
│   ├── test-all.sh                        # Test every package + app
│   ├── lint-all.sh                        # Lint everything
│   └── deploy.sh                          # Per-app deploy helper
│
├── documents/                              # Project documentation
│   └── huedown/                               # Huedown-specific documentation
│       ├── implementation-plan.md
│       ├── features.md
│       └── card-preview.html
│
├── turbo.json                              # Turborepo pipeline config
├── pnpm-workspace.yaml                     # pnpm workspace definition
├── package.json                            # Root: name "karkhanis-interactive"
├── .eslintrc.js                            # Root extends @ki/eslint-config
├── .prettierrc
├── .gitignore
└── README.md                               # Repo overview, per-app setup guides
```

### Package Naming Convention

All packages use the `@ki/` scope (short for **Karkhanis Interactive**):

| Package | npm name | Purpose |
|---------|----------|---------|
| `packages/huedown-engine` | `@ki/huedown-engine` | Huedown game logic, AI, scoring |
| `packages/huedown-store` | `@ki/huedown-store` | Huedown turn flow, shared by the web and mobile apps |
| `packages/huedown-theme` | `@ki/huedown-theme` | Huedown colors, shared by the web and mobile apps |
| `packages/shared-ui` | `@ki/shared-ui` | Reusable UI components (web + native) |
| `packages/shared-utils` | `@ki/shared-utils` | Cross-game utilities (shuffle, RNG, events) |
| `packages/eslint-config` | `@ki/eslint-config` | Shared lint rules |
| `packages/tsconfig` | `@ki/tsconfig` | Shared TS configs |
| `apps/huedown-web` | `@ki/huedown-web` | Huedown web app (deployable) |
| `apps/huedown-mobile` | `@ki/huedown-mobile` | Huedown mobile app (deployable) |

### Dependency Graph

```
apps/huedown-web ──────┬──▶ @ki/huedown-engine
                   ├──▶ @ki/huedown-store
                   ├──▶ @ki/huedown-theme
                   ├──▶ @ki/shared-ui (web)
                   ├──▶ @ki/shared-utils
                   ├──▶ @ki/eslint-config
                   └──▶ @ki/tsconfig

apps/huedown-mobile ───┬──▶ @ki/huedown-engine
                   ├──▶ @ki/huedown-store
                   ├──▶ @ki/huedown-theme
                   └──▶ @ki/tsconfig

packages/huedown-store ─┬──▶ @ki/huedown-engine
                    └──▶ @ki/tsconfig

packages/huedown-engine ┬──▶ @ki/shared-utils
                    ├──▶ @ki/eslint-config
                    └──▶ @ki/tsconfig

(Future) apps/chess-web ┬──▶ @ki/chess-engine
                        ├──▶ @ki/shared-ui (web)
                        ├──▶ @ki/shared-utils
                        └──▶ ...
```

### `pnpm-workspace.yaml`

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

### `turbo.json` (Pipeline)

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "build/**"]
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "test:coverage": {
      "dependsOn": ["^build"]
    },
    "lint": {},
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

---

## 5. Architecture

### 5.1 Huedown Game Engine (`packages/huedown-engine`)

The engine is a **pure TypeScript library** with zero UI dependencies. It imports `@ki/shared-utils` for shuffle, RNG, and event emitting.

```
┌─────────────┐     ┌──────────────┐     ┌───────────────┐
│  GameEngine  │────▶│  RuleEngine  │────▶│ ActionResolver│
│  (state +   │     │  (validation │     │ (skip, reverse│
│   turns)    │     │   + matching)│     │  draw, wild)  │
└─────────────┘     └──────────────┘     └───────────────┘
       │                    │                     │
       ▼                    ▼                     ▼
┌─────────────┐     ┌──────────────┐     ┌───────────────┐
│ ScoreEngine │     │   AIPlayer   │     │    Models     │
│ (points +   │     │ (strategy +  │     │ (Card, Deck,  │
│  win check) │     │  decisions)  │     │  Player, etc) │
└─────────────┘     └──────────────┘     └───────────────┘
                           │
                    ┌──────▼──────┐
                    │@ki/shared-  │
                    │utils        │
                    │(shuffle,RNG)│
                    └─────────────┘
```

**More than one game:** `GameConfig.game` names the game, with Classic as the default. Each game is a `GameRules` object in `src/games/` with its deck, legal plays, card effects, points, special moves and computer player. `GameEngine` runs what all games share and asks the rules for the rest. `RuleEngine`, `ActionResolver` and `AIPlayer` belong to Classic. Ruthless is in `games/ruthless.ts` (rules), `ruthlessState.ts` (what it remembers) and `ruthlessComputer.ts` (computer players).

**Questions:** a game can stop and ask players something, such as a bid, through `state.question`. The answer is a special move. The shared store lets computer players answer after their usual delay, and waits for the person. The engine's README explains how to add a game.

**Key design principles:**
- **Immutable state transitions**: Every action returns a new `GameState`, making it easy to test, debug, and undo.
- **Event-driven**: The engine emits events (card played, turn changed, Huedown called, etc.) that UI layers subscribe to via `@ki/shared-utils/eventEmitter`.
- **No side effects**: No randomness injected at runtime; shuffle seed can be provided for deterministic testing via `@ki/shared-utils/random`.
- **AI as a first-class citizen**: AI players use the same `GameEngine` API as human players — no special paths.

### 5.2 AI Player Architecture

Each game brings its own computer player. The one for Classic lives in `AIPlayer.ts` and uses a **rule-based weighted strategy**:

```
AIPlayer.chooseAction(gameState, playerIndex)
  │
  ├── getPlayableCards() → filter hand via RuleEngine
  │
  ├── if no playable cards → DRAW
  │
  └── if playable cards exist → scoreCards()
       │
       ├── Prefer action cards that disrupt next player
       ├── Prefer cards that match the most common color in hand
       ├── Prefer to save Wild/WD4 for later
       ├── Prefer to play high-point cards early
       ├── When hand ≤ 2 cards, call Huedown at the right time
       │
       └── Select highest-scored card → PLAY (with color choice for Wilds)
```

**AI behaviors:**
- Always plays a valid card (never cheats)
- Calls Huedown when required (with slight random delay for realism)
- Chooses Wild color based on most-held color in hand
- Adds a small configurable delay between actions for visual pacing

### 5.3 Web Architecture (`apps/huedown-web`)

```
┌────────────────────────────────────────────────────────────┐
│                     @ki/huedown-web                             │
│  ┌────────┐  ┌──────────┐  ┌──────────────────────┐       │
│  │Screens │──│Components│──│    Zustand Store      │       │
│  └────────┘  └──────────┘  └──────────┬───────────┘       │
│       │           │                   │                    │
│  styled-comp.  @ki/shared-ui     ┌────▼─────────┐         │
│  ThemeProvider  (web)            │@ki/huedown-engine │         │
│       │                         │ (+ AIPlayer)  │         │
│       ▼                         └───────┬───────┘         │
│  SVG Card Rendering                     │                  │
│                                  @ki/shared-utils          │
└────────────────────────────────────────────────────────────┘
```

- **Routing**: React Router v6 (Home → Lobby → Game → Score)
- **State**: `useGameStore` is a Zustand store made from `createGameStore` in `@ki/huedown-store`, which wraps the engine's `GameState`
- **Styling**: styled-components `ThemeProvider` with dynamic card-color themes; `GlobalStyles` for resets
- **Shared UI**: Buttons, modals, toasts from `@ki/shared-ui/web`
- **Rendering**: SVG-based card components
- **Animations**: Framer Motion for card dealing, playing, drawing
- **Game Modes**: Single Player (vs AI) and Local Multiplayer (hot-seat) selectable from lobby

### 5.4 Mobile Architecture (`apps/huedown-mobile`)

Approved on 2026-12-24. Built so far: navigation, the cards, the Home screen with a button for each game (Huedown Two-Face is coming soon), the setup screen, and full games of Huedown Classic and Huedown Ruthless to 500 points against 1 to 9 computer players.

- **App**: one Expo app for Android and iOS, free and fully offline, with no accounts, ads or tracking
- **App ID**: `com.interactive.huedown` on both platforms. It cannot change after the first store upload
- **Navigation**: React Navigation (Home → Setup → Game). The scores and the podium open on top of Game
- **Native projects**: `expo prebuild` generates `android/` and `ios/` from `app.json`. They are not committed, so change `app.json`, not the generated files
- **Title font**: Fredoka One, as on web. `app.json` builds it into the apps, so it works offline and needs no loading
- **State**: Zustand with `createGameStore` from `@ki/huedown-store`, the same turn flow as web. The package does not use React, because web is on React 18 and mobile on React 19
- **Cards**: `react-native-svg`, with the web design. To see every card on a device, build with `EXPO_PUBLIC_SHOW_ALL_CARDS=1`, which adds an "All cards" button, and buttons that open a game: "Big hand" (10 players and 20 cards in hand), "Catch" (computer players always forget to call Huedown), "Nearly 500" (one round from the end), and for Ruthless "Penalty", "Big penalty" (10 players and 14 cards), "Nearly a ghost", "Last player", "Bounty" and "Comeback". Normal builds contain none of them. The flows in `maestro/test-build` need such a build
- **Animations**: React Native Reanimated
- **Save and resume**: the current game is kept on the device
- **Computer players who forget**: `aiForgetChance` in the store is 0, and the app sets it to 0.2. The web game keeps 0, so its computer players always call Huedown
- **Scores**: `getRoundResult` asks the engine for the points and the winner, and the score screens only show them. They contain no Classic rules, so Ruthless and Two-Face can use them
- **Ruthless on screen**: `theme/ruthless.ts` works out what to show: each player's marks, what a penalty would cost, and why a round ended. The engine doesn't say what a move did, so `newsFrom` compares the game before and after it. In Classic all of these return nothing, so the same `GameScreen` runs both games
- **A penalty**: `PenaltyPanel` takes the place of the person's row. Draw cards and Shields are tapped in the hand. The chosen Shield and the yellow line show how many cards it blocks, and a second tap undoes it. The Shield and the tokens are only sent to the engine together, with the red button
- **In the background**: the Huedown and Catch countdowns and the computer players pause (`pauseGame` and `resumeGame` in the store)
- **Rotation**: portrait on phones, both directions on tablets
- **Phones in a browser**: not supported by the web game, which is for desktop and tablet. Phones use the app

### 5.5 Shared Packages Architecture

```
@ki/shared-utils                    @ki/shared-ui
┌───────────────────┐               ┌──────────────────────┐
│ shuffle(array)    │               │ tokens/              │
│ SeededRandom      │               │   colors, spacing,   │
│ TypedEventEmitter │               │   typography         │
│ deepClone(state)  │               ├──────────────────────┤
│ createTimer()     │               │ web/                 │
└───────────────────┘               │   Button, Modal,     │
   Used by:                         │   Toast, Spinner     │
   - @ki/huedown-engine                 ├──────────────────────┤
   - @ki/chess-engine (future)      │ native/              │
   - Any game engine                │   Button, Modal,     │
                                    │   Toast, Spinner     │
                                    └──────────────────────┘
                                       Used by:
                                       - @ki/huedown-web
                                       - @ki/huedown-mobile
                                       - Any future game app
```

---

## 6. Phase-wise Implementation Plan

### Phase 1: Monorepo Setup, Shared Packages & Game Engine Core Models ✅ COMPLETE
**Duration**: ~4 days
**Goal**: Full `karkhanis-interactive` monorepo scaffolding, shared packages, Huedown engine core models

| # | Task | Details |
|---|------|---------|
| 1.1 | Initialize monorepo root | `pnpm-workspace.yaml`, `turbo.json`, root `package.json` (name: `karkhanis-interactive`), `.gitignore`, `.prettierrc` |
| 1.2 | Create `packages/tsconfig` | Base, React, React Native, and Library TS configs as `@ki/tsconfig` |
| 1.3 | Create `packages/eslint-config` | Base, React, React Native ESLint configs as `@ki/eslint-config` |
| 1.4 | Create `packages/shared-utils` | `shuffle.ts` (Fisher-Yates), `random.ts` (seeded RNG), `eventEmitter.ts` (typed), `deepClone.ts`, `timer.ts` with barrel export. Package: `@ki/shared-utils` |
| 1.5 | Create `packages/shared-ui` | Initial scaffold with `tokens/` (colors, spacing, typography) + empty `web/` and `native/` dirs. Package: `@ki/shared-ui` |
| 1.6 | Create `packages/huedown-engine` | Package scaffold, `tsconfig.json` extends `@ki/tsconfig/library.json`, Vitest config, depends on `@ki/shared-utils` |
| 1.7 | Implement `Card` model | `CardColor` (Red, Yellow, Blue, Green), `CardType` (Number 0–9, Skip, Reverse, DrawTwo, Wild, WildDrawFour), card point values |
| 1.8 | Implement `Deck` model | Build standard 108-card Huedown deck, uses `@ki/shared-utils/shuffle`, draw, reshuffle discard pile |
| 1.9 | Implement `Player` model | Player ID, name, hand (add/remove cards), card count, `isAI` flag |
| 1.10 | Implement `GameState` | Interface for full state: players, deck, discard pile, current player index, direction, pending draws, Huedown call tracking, game mode |
| 1.11 | Create `scripts/` | `build-all.sh`, `test-all.sh`, `lint-all.sh` |
| 1.12 | Unit tests for Phase 1 | Tests for shared-utils (shuffle, RNG, eventEmitter, deepClone), Card, Deck (108 cards, distribution, shuffle, draw), Player, GameState. **Target: ≥80% branch coverage** |

**Completion criteria:**
- `pnpm install` succeeds at root, all workspace packages resolve
- `pnpm build` and `pnpm test` work via Turborepo pipeline
- `@ki/shared-utils` tests pass with ≥80% branch coverage
- `@ki/huedown-engine` models compile, export, and test correctly
- Deck generates exactly 108 cards with correct distribution
- Running `pnpm test --filter @ki/huedown-engine` and `pnpm test --filter @ki/shared-utils` both pass

**Phase 1 Results (Actual):**
- ✅ All criteria met
- `@ki/shared-utils`: 56 tests passing, **100% statements, 100% branches, 100% functions**
- `@ki/huedown-engine`: 99 tests passing, **99.12% statements, 98.61% branches, 100% functions**
- `pnpm install`, `pnpm build`, `pnpm test` all succeed via Turborepo
- Deck verified: exactly 108 cards with correct distribution (76 number, 24 action, 8 wild)
- All 155 tests passing across both packages

---

### Phase 2: Game Engine — Rule Engine & Action Resolution ✅ COMPLETE
**Duration**: ~4 days
**Goal**: Card matching rules, action card effects, full turn lifecycle

| # | Task | Details |
|---|------|---------|
| 2.1 | Implement `RuleEngine` | `canPlayCard(card, topDiscard, chosenColor)` — match by color, number, or symbol; Wild always playable; WD4 legality check (no matching color in hand) |
| 2.2 | Implement `ActionResolver` | Handle Skip (advance +1), Reverse (flip direction; acts as Skip in 2-player), DrawTwo (next draws 2, skip), Wild (set chosen color), WildDrawFour (set color + next draws 4, skip) |
| 2.3 | Implement `GameEngine` — setup | `createGame(config)`: deal 7 cards each, flip first discard (reshuffle if Wild/WD4; apply action if Skip/Reverse/DrawTwo), set first player |
| 2.4 | Implement `GameEngine` — turn flow | `playCard(playerIndex, cardIndex, chosenColor?)`, `drawCard(playerIndex)`, `passTurn(playerIndex)` — validate legality, apply action, advance turn |
| 2.5 | Implement Huedown call mechanics | `callHuedown(playerIndex)`, `challengeHuedown(challengerIndex, targetIndex)` — if target has 1 card and didn't call Huedown, target draws 2 |
| 2.6 | Implement draw pile exhaustion | When draw pile empty, reshuffle discard pile (except top card) into draw pile |
| 2.7 | Unit tests for Phase 2 | Tests for every rule branch, every action card effect, Reverse-as-Skip in 2-player, WD4 legality, turn direction, Huedown penalty. **Target: ≥80% branch coverage** |
| 2.8 | Integration tests for Phase 2 | Simulate full games programmatically; verify state consistency at every step |

**Completion criteria:**
- Complete game can be played via engine API (no UI needed)
- All action cards behave per classic color-matching rules
- Huedown call/challenge works correctly
- Draw pile reshuffle works
- `pnpm test --filter @ki/huedown-engine` passes with ≥80% branch coverage
- Integration test: full game simulation from start to round-end

**Phase 2 Results (Actual):**
- ✅ All criteria met
- `@ki/huedown-engine`: 199 tests passing, **98.38% statements, 92.88% branches, 100% functions**
- `core/RuleEngine.ts`: 100% across all metrics
- `core/ActionResolver.ts`: 97%+ across all metrics
- `core/GameEngine.ts`: 98.7% statements, 86.2% branches, 100% functions
- All 30 RuleEngine tests, 19 ActionResolver tests, 40 GameEngine tests, 11 integration tests passing
- Full game simulations complete successfully with 2–10 players across multiple seeds
- Card integrity verified (108 cards) at every step of every simulation
- CLI simulation mode available via `pnpm simulate`

---

### Phase 3: Game Engine — Scoring, Win Conditions & AI Player ✅ COMPLETE
**Duration**: ~4 days
**Goal**: Point calculation, round/game completion, AI opponent system

| # | Task | Details |
|---|------|---------|
| 3.1 | Implement `ScoreEngine` | Calculate points from opponents' remaining cards: Number cards = face value, Skip/Reverse/DrawTwo = 20pts, Wild/WD4 = 50pts |
| 3.2 | Round end detection | Detect when a player's hand is empty → round winner. Tally points from all other players' hands |
| 3.3 | Game end detection | First player to reach 500 cumulative points wins the overall game |
| 3.4 | Multi-round flow | `startNewRound()` — reset deck, deal, rotate starting player |
| 3.5 | Implement `AIPlayer` | `chooseAction(gameState, playerIndex)` → returns `PlayCard`, `DrawCard`, or `CallHuedown` decision |
| 3.6 | Implement AI strategies | Weighted card scoring: prefer action cards, match dominant hand color, save Wilds, play high-point cards early, proper Huedown calling |
| 3.7 | Implement AI color choice | When playing Wild/WD4, AI picks the color most represented in its hand |
| 3.8 | Implement AI turn delay | Configurable delay (e.g., 800–1500ms) before AI plays for realistic pacing |
| 3.9 | Game mode configuration | `GameConfig` type: `mode: 'single' | 'local-multiplayer'`, `aiPlayerCount`, `playerNames` |
| 3.10 | Unit tests for Phase 3 | Score calculation, round/game end, AI card selection (deterministic tests with known hands), AI Huedown calling. **Target: ≥80% branch coverage** |
| 3.11 | Integration tests for Phase 3 | Multi-round simulation with AI players; verify AI never makes illegal moves; verify scoring and winner detection |
| 3.12 | Engine regression suite | Consolidated test suite that runs all engine + shared-utils tests as a regression gate |

**Completion criteria:**
- Scoring matches classic point values
- Round and game winners correctly detected
- Multi-round play works end-to-end via API
- AI players make legal, strategic moves
- AI never forgets Huedown call (within its logic)
- Full engine regression suite passes with ≥80% overall branch coverage

**Phase 3 Results (Actual):**
- ✅ All criteria met
- `@ki/huedown-engine`: 253 tests passing, **98.67% statements, 92.52% branches, 100% functions**
- `core/ScoreEngine.ts`: 100% statements, 87% branches, 100% functions
- `core/AIPlayer.ts`: 100% statements, 95% branches, 100% functions
- `core/GameEngine.ts`: 98.65% statements, 86.25% branches (includes endRound, startNewRound)
- 20 ScoreEngine tests, 21 AIPlayer tests, 46 GameEngine tests, 7 multi-round AI integration tests
- AI verified to never make illegal moves across many seeds and multiple rounds
- Multi-round simulation completes full games to 500+ points
- CLI simulation updated with multi-round support: `npx tsx src/simulation.ts [seed] [players] [winningScore]`

---

### Phase 4: Web App — UI Shell, Styled Theme & Cards
**Duration**: ~6 days
**Goal**: Functional web UI with styled-components, SVG card design, game setup

| # | Task | Details |
|---|------|---------|
| 4.1 | Scaffold `apps/huedown-web` | Vite + React + TypeScript, styled-components + ThemeProvider, depends on `@ki/huedown-engine`, `@ki/shared-ui`, `@ki/shared-utils` |
| 4.2 | Build `@ki/shared-ui` web components | Button, Modal, Toast, LoadingSpinner — styled-components, exported from `@ki/shared-ui/web` |
| 4.3 | Create theme & global styles | `theme.ts` (Huedown color palette, spacing, typography, shadows), `GlobalStyles.ts` (CSS reset, base styles) |
| 4.4 | Implement routing | React Router: `/` (Home), `/lobby` (Lobby), `/game` (Game), `/score` (Score) |
| 4.5 | Implement `HomeScreen` | Polished title screen with Huedown branding, "New Game" button, elegant background |
| 4.6 | Implement `LobbyScreen` | Game mode selection (Single Player / Local Multiplayer), player name entry, AI opponent count, "Start Game" button, validation |
| 4.7 | Implement SVG card components | `CardSvg.tsx` (SVG paths for all card types), `CardFace.tsx` (Huedown card with diamond and corner labels), `CardBack.tsx` (four hues stepping down) |
| 4.8 | Implement `GameBoard` | Discard pile (top card visible), draw pile (click to draw), direction indicator, current player highlight |
| 4.9 | Implement `PlayerHand` | Fan layout with hover-to-raise, click-to-play; playable cards glow subtly |
| 4.10 | Implement `PlayerList` | Show all players (human + AI) with card count, highlight active player, AI badge |
| 4.11 | Implement Zustand store | Wrap `GameEngine` — actions: `playCard`, `drawCard`, `callHuedown`, `challengeHuedown`, `startGame`, `startNewRound`; AI turn orchestration |
| 4.12 | Unit tests for Phase 4 | Component rendering tests (React Testing Library), store action tests, SVG card rendering tests, shared-ui web component tests. **Target: ≥80% branch coverage** |

**Completion criteria:**
- Web app starts via `pnpm dev --filter @ki/huedown-web`
- Navigates between all screens
- Can set up Single Player (vs AI) or Local Multiplayer game
- Cards render as Huedown cards via SVG
- Game board renders cards, piles, player info
- Cards are clickable and trigger engine actions via store
- AI players take their turns automatically in single-player mode
- All component tests pass with ≥80% branch coverage

---

### Phase 5: Web App — Full Gameplay, AI Integration & Polish
**Duration**: ~5 days
**Goal**: Complete playable web Huedown game with all interactions, both game modes

| # | Task | Details |
|---|------|---------|
| 5.1 | Implement `ColorPicker` dialog | Elegant modal with 4 large color buttons for Wild/WD4 |
| 5.2 | Implement Huedown call button | "Huedown!" button appears when player has 2 cards and plays one; challenge button for opponents |
| 5.3 | Implement turn enforcement (Local MP) | Pass-device overlay between turns; hide previous player's hand; "Ready" button to reveal next player's hand |
| 5.4 | Implement AI turn visualization | Show AI "thinking" briefly, then animate their card play; show AI Huedown calls |
| 5.5 | Implement `ScoreScreen` | Round results with card point breakdown, cumulative scores, "Next Round" / "Game Over" |
| 5.6 | Implement `GameOverDialog` | Winner announcement with confetti/celebration animation, "Play Again" option |
| 5.7 | Card animations | Framer Motion: deal (cards fly to each player), play (card moves to discard), draw (card slides from pile), shuffle |
| 5.8 | Visual polish | Card drop shadows, hover effects, midnight purple table, responsive layout (desktop + tablet) |
| 5.9 | Invalid move feedback | Styled toast notification when an invalid card is attempted; card shake animation |
| 5.10 | Sound effects (optional) | Card play, draw, Huedown call, win sounds (can be toggled off) |
| 5.11 | Unit tests for Phase 5 | Dialog tests, Huedown call flow, AI turn tests, animation trigger tests. **Target: ≥80% branch coverage** |
| 5.12 | E2E tests (Playwright) | Full game flows: (1) Single Player vs AI complete round, (2) Local MP setup + round, (3) Invalid move rejection, (4) Huedown call scenario, (5) Scoring screen |
| 5.13 | Web regression suite | Full test run: unit + integration + e2e |

**Completion criteria:**
- Complete Huedown game playable in browser in both Single Player and Local MP modes
- AI opponents play intelligently and automatically
- All action cards, Huedown call, scoring, multi-round play working
- Cards look professional
- Smooth animations for all interactions
- Responsive on desktop and tablet
- Playwright E2E tests pass
- Overall web test coverage ≥80% branch

---

### Phases 6 and 7: Android and iOS Apps

Each step is one Jira issue, one branch and one pull request into the base branch `feature/huedown-mobile-apps`, with at least 85% unit coverage. The base branch is tested on its own, then goes to `stage` in one pull request. The first Huedown release waits for the apps.

The first version is for **one player against 1 to 9 computer players**, with three games: Classic, Ruthless and Two-Face. This was agreed on 2026-12-25. Playing with friends on one phone moved to a later version.

| Step | Jira | Work | Finished when |
|---|------|------|---------------|
| 1 ✅ | KI-16 | Share the turn flow between web and mobile | The web game behaves the same and all its tests pass |
| 2 ✅ | KI-17 | Create the app with a Home screen | It opens on both platforms, with a first Maestro flow and unit tests on GitHub |
| 3 ✅ | KI-18 | Draw the cards | Every card matches the web design and is readable on a small phone |
| 4 ✅ | KI-19 | Setup screen and playing against the computer, with a simple Huedown button and end-of-round box | A full round works, with large hands and 10 players |
| 5 ✅ | KI-33 | A Home screen button for each game | Classic opens, and the other two say "Coming soon" |
| 6 ✅ | KI-20 | Classic: Huedown countdown and challenge, scores and game over | A full game to 500 works against the computer |
| 7 ✅ | KI-47 | Rules for Ruthless and Two-Face, and this plan | [game-rules.md](game-rules.md) is agreed |
| 8 ✅ | KI-48 | Let the engine and store run more than one game | Classic is unchanged, and a test-only game can be plugged in |
| 9 ✅ | KI-49 | Ruthless: rules and computer players | Every rule is tested, and simulated rounds all finish |
| 10 ✅ | KI-50 | Ruthless: cards and screens | A full game works on a small phone, and its button is on |
| 11 | KI-51 | Two-Face: rules and computer players | Every rule is tested, and simulated rounds all finish |
| 12 | KI-52 | Two-Face: cards and screens | A full game works on a small phone, and its button is on |
| 13 ✅ | KI-25 | Rule books for Classic and Ruthless | Both open from Home and during a game, and match the engine's decks. Done before steps 11 and 12 |
| 13a | KI-55 | Rule book for Two-Face | It matches the finished game |
| 13b | KI-56 | Rule book for Classic in the web game | It opens without losing the game |
| 14 | KI-21 | Save and resume | Closing the app does not lose a game of any kind |
| 15 | KI-22 | Animations, vibration, tablets, screen readers, icon | It works on small phones, large phones and tablets |
| 16 | KI-23 | Complete the Maestro suite | Every flow of all three games passes on Android and iOS |
| 17 | KI-24 | Name check and store preparation | Signed builds are in TestFlight and Play internal testing |
| 18 | KI-27 | Release checklist for the first Huedown release | Every step of the release is written down |

KI-20 and KI-48 can run at the same time if they don't change the same files. KI-49 and KI-51 need KI-48. KI-50 and KI-52 also need KI-20.

**Later versions:** friends on one phone (KI-53), online play (KI-28), and more twists (KI-54): Two worlds, Secret contracts and Living rulebook.

---

### Phase 8: Cross-Platform QA, CI & Final Polish
**Duration**: ~3 days
**Goal**: Unified quality gate, CI pipeline, documentation

| # | Task | Details |
|---|------|---------|
| 8.1 | Unified regression suite | Single `pnpm test` at root runs all packages + apps tests via Turborepo |
| 8.2 | CI pipeline (GitHub Actions) | Lint → Test (shared-utils, huedown-engine, huedown-web, huedown-mobile) → Build → Coverage report |
| 8.3 | Coverage enforcement | Fail CI if any package drops below 80% branch coverage |
| 8.4 | Root README.md | Repo overview, how to add a new game, per-app setup/run/test instructions |
| 8.5 | Huedown-specific docs | Game rules reference, architecture summary in `documents/huedown/` |
| 8.6 | Final bug fixes | Address any issues found during cross-platform QA |
| 8.7 | Performance review | Ensure smooth animations, fast state updates on web and mobile |
| 8.8 | Accessibility basics | Web: keyboard nav, ARIA labels. Mobile: screen reader labels |
| 8.9 | Visual consistency audit | Ensure card design is identical across web and mobile |

**Completion criteria:**
- CI pipeline green on all platforms
- 80%+ branch coverage across all packages
- Root README + per-app docs complete
- No critical bugs remaining
- Game fully playable on web (Chrome, Firefox, Safari) and mobile (iOS, Android)
- Identical card visuals across platforms
- Monorepo ready for a second game to be added

---

## 7. Testing Strategy

### 7.1 Test Pyramid

```
        ┌──────────┐
        │   E2E    │   Playwright (web) + Maestro (mobile)
        │  Tests   │   Full user journeys (both game modes)
        ├──────────┤
        │Integration│   Multi-component, engine simulations
        │  Tests    │   API-level game flow, AI games
        ├──────────┤
        │  Unit    │   Models, functions, components, store, AI
        │  Tests   │   Isolated, fast, high coverage
        └──────────┘
```

### 7.2 Coverage Targets

| Package | Unit Coverage (Branch) | Integration | E2E |
|---------|----------------------|-------------|-----|
| `@ki/shared-utils` | ≥85% | N/A | N/A |
| `@ki/shared-ui` | ≥85% | N/A | N/A |
| `@ki/huedown-engine` | ≥85% | Full game sim + AI game sim | N/A |
| `@ki/huedown-store` | ≥85% | Turn flow with fake timers | N/A |
| `@ki/huedown-web` | ≥85% | Component integration | Every user flow |
| `@ki/huedown-mobile` | ≥85% | Component integration | Every user flow |

### 7.3 Regression Policy

- Regression suite runs on every PR and before every phase sign-off
- No phase is considered complete until all previous phases' tests still pass
- Any bug fix must include a regression test
- `pnpm test` at root must always be green

---

## 8. Completion Criteria Summary

| Phase | Key Deliverable | Quality Gate |
|-------|----------------|--------------|
| 1 ✅ | Monorepo + shared packages + engine models | **DONE** — 100% branch (shared-utils), 98.61% branch (huedown-engine), 108 cards verified, Turborepo pipeline works |
| 2 ✅ | Full rule engine + actions | **DONE** — 92.88% branch, 199 tests passing, 11 integration tests, simulation mode working |
| 3 ✅ | Scoring + AI player | **DONE** — 92.52% branch, 253 tests passing, multi-round AI simulation working |
| 4 ✅ | Web UI shell + SVG cards | **DONE** — Vite+React+TailwindCSS app, 4 screens, SVG cards, Zustand store, 47 unit tests passing |
| 5 ✅ | Web full gameplay | **DONE** — 86.34% branch, 65 unit tests + 8 Playwright E2E, both game modes, Framer Motion animations, confetti, turn overlay |
| 6 and 7 | Android and iOS apps, steps 1 to 18 | ≥85% coverage, every Maestro flow passes, all three games |
| 8 | CI + polish + docs | All tests green, CI enforced, README done, visual parity, repo ready for next game |

---

## 9. Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| Engine bugs propagate to both platforms | Engine tested independently with high coverage before UI work |
| React Native build issues | Pin RN version, test on real devices early |
| Hot-seat UX awkwardness | Clear "pass device" overlay, hide other players' cards |
| AI feels too predictable | Weighted randomness in strategy; can add difficulty levels later |
| New rules make rounds too long or unfair | Simulate thousands of rounds before building the screens, and tune the numbers |
| SVG card performance | Profile rendering; use memoization; pre-render card SVGs |
| Scope creep | Strict feature list in `features.md`; no extras until basic version complete |
| Test flakiness (E2E) | Retry logic, deterministic game seeds for E2E tests |
| styled-components SSR/build issues | Use Vite SWC plugin with styled-components babel plugin |
| Shared package breaking changes | Turborepo `dependsOn: ["^build"]` ensures packages build in order; semver for shared packages |
| Monorepo complexity | Clear naming convention (`@ki/`), dependency graph documented, per-package README |
