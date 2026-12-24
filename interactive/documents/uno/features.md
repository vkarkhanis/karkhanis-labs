# UNO Game — Features Document

## 1. Overview

This document tracks all features of the UNO card game within the **karkhanis-interactive** monorepo. The game spans Web and Mobile platforms, sharing a common game engine and cross-game utility/UI packages.

### Status Legend

| Status | Meaning |
|--------|---------|
| ✅ Complete | Feature is fully implemented and tested |
| 🔶 Partially Complete | Feature is partially implemented or has known gaps |
| ⏳ Pending | Feature is planned but not yet started |

---

## 2. Core Game Features

### 2.1 Deck & Cards

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-001 | Standard 108-card deck | Full UNO deck: 76 number cards, 24 action cards, 8 wild cards | ✅ Complete |
| F-002 | Number cards (0–9) | Four colors (Red, Yellow, Blue, Green). One 0 per color, two of each 1–9 per color (76 total) | ✅ Complete |
| F-003 | Skip cards | 2 per color (8 total). Next player loses their turn | ✅ Complete |
| F-004 | Reverse cards | 2 per color (8 total). Reverses play direction | ✅ Complete |
| F-005 | Draw Two (+2) cards | 2 per color (8 total). Next player draws 2 cards and loses their turn | ✅ Complete |
| F-006 | Wild cards | 4 total. Player chooses the next color | ✅ Complete |
| F-007 | Wild Draw Four (+4) cards | 4 total. Player chooses color; next player draws 4 and loses their turn | ✅ Complete |
| F-008 | Deck shuffle | Fisher-Yates shuffle via `@ki/shared-utils` for fair randomization | ✅ Complete |
| F-009 | Draw pile exhaustion | When draw pile is empty, reshuffle discard pile (except top card) into draw pile | ✅ Complete |

### 2.2 Game Setup

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-010 | Player count (2–10) | Support 2 to 10 players in a single game | ✅ Complete |
| F-011 | Player names | Each player can set a custom name | ✅ Complete |
| F-012 | Initial deal (7 cards) | Each player receives 7 cards at game start | ✅ Complete |
| F-013 | Starting discard card | One card flipped from draw pile to start discard pile | ✅ Complete |
| F-014 | First discard is action card | Handle special rules when starting card is Skip, Reverse, Draw Two, Wild, or WD4 per official rules | ✅ Complete |

### 2.3 Game Modes

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-015 | Single Player vs AI | Play against 1–9 AI-controlled opponents | ✅ Complete |
| F-016 | Local Multiplayer (Hot-Seat) | 2–10 human players on the same device with pass-device flow | ✅ Complete |
| F-017 | Game mode selection | Lobby screen lets player choose between Single Player and Local Multiplayer | ✅ Complete |
| F-018 | AI opponent count selection | In Single Player mode, choose how many AI opponents (1–9) | ✅ Complete |

### 2.4 Gameplay — Turn Mechanics

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-019 | Color matching | Play a card if it matches the discard pile's color | ✅ Complete |
| F-020 | Number matching | Play a card if it matches the discard pile's number | ✅ Complete |
| F-021 | Symbol matching | Play a card if it matches the discard pile's symbol (Skip on Skip, etc.) | ✅ Complete |
| F-022 | Wild card play | Wild cards can be played on any card; player chooses next color | ✅ Complete |
| F-023 | Wild Draw Four play | WD4 can be played only if player has no cards matching current color; player chooses color; next player draws 4 and skips | ✅ Complete |
| F-024 | Draw from pile | If no playable card, player must draw one card from the draw pile | ✅ Complete |
| F-025 | Play after draw | If drawn card is playable, player may play it immediately | ✅ Complete |
| F-026 | Turn advancement | After playing or drawing, turn passes to next player (respecting direction) | ✅ Complete |
| F-027 | Invalid play prevention | Prevent players from playing cards that don't match | ✅ Complete |

### 2.5 Gameplay — Action Card Effects

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-028 | Skip effect | Next player in sequence is skipped | ✅ Complete |
| F-029 | Reverse effect | Play direction reverses (clockwise ↔ counter-clockwise) | ✅ Complete |
| F-030 | Reverse in 2-player | In 2-player game, Reverse acts as Skip | ✅ Complete |
| F-031 | Draw Two effect | Next player draws 2 cards and loses their turn | ✅ Complete |
| F-032 | Wild color choice | Player selects one of 4 colors after playing Wild | ✅ Complete |
| F-033 | Wild Draw Four effect | Next player draws 4 cards and loses their turn; player picks color | ✅ Complete |
| F-034 | No stacking (official rule) | Draw Two and Wild Draw Four cannot be stacked — strictly per official Basic UNO rules | ✅ Complete |

### 2.6 UNO Call Mechanics

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-035 | UNO call | Player must call "UNO!" when playing their second-to-last card | ✅ Complete |
| F-036 | UNO challenge | Other players can challenge if someone forgets to call UNO | ✅ Complete |
| F-037 | UNO penalty | If caught not calling UNO with 1 card, player draws 2 cards as penalty | ✅ Complete |

### 2.7 Scoring & Winning

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-038 | Round winner | First player to empty their hand wins the round | ✅ Complete |
| F-039 | Point calculation — numbers | Number cards: face value (0–9 points) | ✅ Complete |
| F-040 | Point calculation — action | Skip, Reverse, Draw Two: 20 points each | ✅ Complete |
| F-041 | Point calculation — wild | Wild and Wild Draw Four: 50 points each | ✅ Complete |
| F-042 | Cumulative scoring | Points accumulated across rounds | ✅ Complete |
| F-043 | Game winner (500 points) | First player to reach 500 cumulative points wins the overall game | ✅ Complete |
| F-044 | Multi-round play | After a round ends, new round starts with fresh deck and deal | ✅ Complete |

---

## 3. AI Player Features

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-045 | AI card selection | AI evaluates playable cards and picks the best using weighted strategy | ✅ Complete |
| F-046 | AI color preference | AI chooses Wild/WD4 color based on most common color in its hand | ✅ Complete |
| F-047 | AI action card priority | AI prefers playing action cards to disrupt opponents | ✅ Complete |
| F-048 | AI Wild card saving | AI saves Wild/WD4 for when no other option or strategically beneficial | ✅ Complete |
| F-049 | AI high-point play | AI prefers to play high-point cards early to minimize risk | ✅ Complete |
| F-050 | AI UNO calling | AI correctly calls UNO when playing second-to-last card | ✅ Complete |
| F-051 | AI turn delay | Configurable delay (800–1500ms) for realistic pacing | ✅ Complete |
| F-052 | AI uses same engine | AI players use identical GameEngine API as human players — no cheating | ✅ Complete |

---

## 4. Web App Features (`@ki/uno-web`)

### 4.1 Screens & Navigation

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-053 | Home screen | Polished title screen with UNO branding and "New Game" button | ✅ Complete |
| F-054 | Lobby screen | Game mode selection (Single Player / Local MP), player names, AI count, start game | ✅ Complete |
| F-055 | Game screen | Main gameplay area with board, hand, piles, player info | ✅ Complete |
| F-056 | Score screen | Round results with point breakdown, cumulative scores, next round / game over | ✅ Complete |
| F-057 | Screen navigation | React Router navigation between all screens | ✅ Complete |

### 4.2 Realistic Card Design (Web)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-058 | SVG card face rendering | Realistic UNO card: outer color border, inner white body, centered colored oval, number/symbol, corner indices, UNO watermark | ✅ Complete |
| F-059 | SVG card back rendering | Classic UNO back: dark background, red oval, white "UNO" text | ✅ Complete |
| F-060 | Accurate UNO color palette | Official colors: Red #ED1C24, Blue #0956BF, Green #379711, Yellow #FFD700 | ✅ Complete |
| F-061 | Action card symbols (SVG) | Skip (⊘), Reverse (↔ arrows), Draw Two (+2 stacked), Wild (quartered circle), WD4 (+4 quartered) | ✅ Complete |
| F-062 | Card hover state | Lift up + enlarged shadow + subtle color glow on hover | ✅ Complete |
| F-063 | Playable card glow | Playable cards have a subtle pulsing border glow | ✅ Complete |
| F-064 | Unplayable card dimming | Non-playable cards are slightly desaturated | ✅ Complete |

### 4.3 Game Board UI (Web)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-065 | Discard pile display | Shows top card of discard pile prominently | ✅ Complete |
| F-066 | Draw pile display | Clickable draw pile to draw a card | ✅ Complete |
| F-067 | Player hand display | Fan/row of cards in current player's hand, clickable to play | ✅ Complete |
| F-068 | Direction indicator | Visual indicator showing current play direction | ✅ Complete |
| F-069 | Active player highlight | Clear indication of whose turn it is | ✅ Complete |
| F-070 | Player list / info | All players shown with name, card count, AI badge | ✅ Complete |
| F-071 | Board background | Felt-green table texture for immersive game feel | ✅ Complete |

### 4.4 Interactions & Dialogs (Web)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-072 | Color picker dialog | Elegant modal with 4 large color buttons for Wild/WD4 | ✅ Complete |
| F-073 | UNO call button | Button with 4-second countdown timer when player has 1 card | ✅ Complete |
| F-074 | UNO challenge button | Auto-challenge via timer expiration; penalty applied automatically | ✅ Complete |
| F-075 | Invalid move feedback | Toast notification + card shake animation on invalid plays | ✅ Complete |
| F-076 | Pass device overlay | Hot-seat mode: overlay between turns to hide previous player's hand | ✅ Complete |
| F-077 | Game over dialog | Winner announcement with confetti celebration animation, play again option | ✅ Complete |
| F-078 | AI turn visualization | Animated thinking dots with player name, AI UNO call toast messages | ✅ Complete |

### 4.5 Visual & UX (Web)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-079 | Card animations | Framer Motion: deal, play, draw animations with spring physics | ✅ Complete |
| F-080 | Responsive layout | Works on desktop and tablet with responsive Tailwind breakpoints | ✅ Complete |
| F-081 | styled-components theming | TailwindCSS theming with UNO color palette (approach changed from styled-components) | ✅ Complete |
| F-082 | Global styles & reset | Consistent base typography, spacing, CSS reset via Tailwind base layer | ✅ Complete |

---

## 5. Mobile App Features (`@ki/uno-mobile`)

### 5.1 Screens & Navigation

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-083 | Home screen | Title screen with UNO branding and "New Game" button | ⏳ Pending |
| F-084 | Lobby screen | Game mode selection, player names, AI count | ⏳ Pending |
| F-085 | Game screen | Main gameplay area, touch-optimized | ⏳ Pending |
| F-086 | Score screen | Round and cumulative score display | ⏳ Pending |
| F-087 | Stack navigation | React Navigation stack for screen transitions | ⏳ Pending |

### 5.2 Realistic Card Design (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-088 | SVG card face (react-native-svg) | Same realistic UNO card design as web, rendered via react-native-svg | ⏳ Pending |
| F-089 | SVG card back (react-native-svg) | Classic UNO back rendered natively | ⏳ Pending |
| F-090 | Accurate UNO color palette (RN) | Same official color palette as web | ⏳ Pending |
| F-091 | Action card symbols (RN SVG) | Same SVG symbols as web | ⏳ Pending |
| F-092 | Playable card glow (RN) | Pulsing border on playable cards | ⏳ Pending |
| F-093 | Unplayable card dimming (RN) | Non-playable cards slightly faded | ⏳ Pending |

### 5.3 Game Board UI (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-094 | Discard pile display (RN) | Touch-friendly top card display | ⏳ Pending |
| F-095 | Draw pile display (RN) | Tap to draw card | ⏳ Pending |
| F-096 | Player hand (RN) | Horizontal scrollable hand, tap to play | ⏳ Pending |
| F-097 | Direction indicator (RN) | Visual direction arrow | ⏳ Pending |
| F-098 | Active player highlight (RN) | Highlight current player | ⏳ Pending |
| F-099 | Player list / info (RN) | Player names, card counts, AI badge | ⏳ Pending |

### 5.4 Interactions & Dialogs (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-100 | Color picker (RN) | Bottom sheet with 4 large color tap targets (uses `@ki/shared-ui` native Modal) | ⏳ Pending |
| F-101 | UNO call button (RN) | Tap "UNO!" when down to last card | ⏳ Pending |
| F-102 | UNO challenge button (RN) | Challenge opponent's missed UNO call | ⏳ Pending |
| F-103 | Invalid move feedback (RN) | Haptic feedback + `@ki/shared-ui` native Toast | ⏳ Pending |
| F-104 | Pass device overlay (RN) | Hot-seat mode screen between turns with "Ready" tap | ⏳ Pending |
| F-105 | Game over dialog (RN) | Winner announcement, celebration, play again | ⏳ Pending |
| F-106 | AI turn visualization (RN) | "Thinking" indicator, animated card play by AI | ⏳ Pending |

### 5.5 Visual & UX (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-107 | Card animations (RN) | React Native Reanimated: deal, play, draw animations at 60fps | ⏳ Pending |
| F-108 | Touch target sizing | Minimum 44pt touch targets per Apple/Google guidelines | ⏳ Pending |
| F-109 | Safe area handling | Proper insets for notched devices | ⏳ Pending |
| F-110 | Portrait + landscape | Support both orientations | ⏳ Pending |
| F-111 | styled-components/native theming | Dynamic theme consistent with web | ⏳ Pending |
| F-112 | React Native Paper components | Consistent Material Design UI elements | ⏳ Pending |

---

## 6. Shared Packages (Cross-Game)

### 6.1 `@ki/shared-utils`

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-113 | Fisher-Yates shuffle | Generic array shuffle usable by any game engine | ✅ Complete |
| F-114 | Seeded random number generator | Deterministic RNG for reproducible tests and replays | ✅ Complete |
| F-115 | Typed event emitter | Strongly-typed pub/sub for game events, usable by any engine | ✅ Complete |
| F-116 | Deep clone utility | Immutable state helper for game state transitions | ✅ Complete |
| F-117 | Timer / delay utility | Configurable async delay for AI pacing and animations | ✅ Complete |

### 6.2 `@ki/shared-ui`

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-118 | Design tokens | Shared colors, spacing, typography constants for all games | ✅ Complete |
| F-119 | Web Button component | styled-components Button with variants | ⏳ Pending |
| F-120 | Web Modal component | styled-components Modal with overlay | ⏳ Pending |
| F-121 | Web Toast component | styled-components Toast notification | ⏳ Pending |
| F-122 | Web LoadingSpinner | styled-components loading indicator | ⏳ Pending |
| F-123 | Native Button component | styled-components/native Button | ⏳ Pending |
| F-124 | Native Modal component | styled-components/native Modal/BottomSheet | ⏳ Pending |
| F-125 | Native Toast component | styled-components/native Toast | ⏳ Pending |
| F-126 | Native LoadingSpinner | styled-components/native loading indicator | ⏳ Pending |

### 6.3 `@ki/eslint-config` & `@ki/tsconfig`

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-127 | Base ESLint config | Shared lint rules for all TS packages | ✅ Complete |
| F-128 | React ESLint config | React-specific lint rules | ✅ Complete |
| F-129 | React Native ESLint config | RN-specific lint rules | ✅ Complete |
| F-130 | Base tsconfig | Strict TypeScript base configuration | ✅ Complete |
| F-131 | React tsconfig | Web React TypeScript config | ✅ Complete |
| F-132 | React Native tsconfig | RN TypeScript config | ✅ Complete |
| F-133 | Library tsconfig | Pure TS library config (for engines) | ✅ Complete |

---

## 7. Testing & Quality

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-134 | Shared-utils unit tests | ≥80% branch coverage on shuffle, RNG, eventEmitter, deepClone, timer | ✅ Complete |
| F-135 | Shared-ui unit tests | ≥80% branch coverage on web + native components | ⏳ Pending |
| F-136 | Engine unit tests | ≥80% branch coverage on all `@ki/uno-engine` modules | ✅ Complete |
| F-137 | Engine integration tests | Full game simulation, edge case scenarios | ✅ Complete |
| F-138 | AI player tests | Deterministic AI decision tests, AI game simulation, AI never cheats | ✅ Complete |
| F-139 | Web unit tests | 86.34% branch coverage on components and store (56 tests, 8 files) | ✅ Complete |
| F-140 | Web integration tests | Store integration tests cover multi-action game flows | ✅ Complete |
| F-141 | Web E2E tests (Playwright) | 8 E2E tests: home, lobby, single player, local MP, navigation, score redirect | ✅ Complete |
| F-142 | Mobile unit tests | ≥80% branch coverage on components and store | ⏳ Pending |
| F-143 | Mobile integration tests | Multi-component game flow tests | ⏳ Pending |
| F-144 | Mobile E2E tests (Detox) | Full user journey on iOS and Android | ⏳ Pending |
| F-145 | Regression suite | Consolidated test suite across all packages via Turborepo | ⏳ Pending |
| F-146 | CI pipeline | GitHub Actions: lint → test → build → coverage for all packages | ⏳ Pending |

---

## 8. Infrastructure & DevOps

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-147 | Monorepo root setup | Turborepo + pnpm workspaces, root `package.json` as `karkhanis-interactive` | ✅ Complete |
| F-148 | `@ki/` package scope | All packages use `@ki/` naming convention | ✅ Complete |
| F-149 | Turborepo pipeline | `build`, `test`, `lint`, `dev` pipeline with caching and dependency ordering | ✅ Complete |
| F-150 | Shared scripts | `scripts/build-all.sh`, `test-all.sh`, `lint-all.sh`, `deploy.sh` | 🔶 Partially Complete |
| F-151 | Root README | Repo overview, how to add a new game, per-app setup guides | ⏳ Pending |
| F-152 | UNO documentation | Implementation plan + features doc in `documents/uno/` | ✅ Complete |
| F-153 | Independent deployability | Each app can be built and deployed independently via `pnpm build --filter @ki/uno-web` | ⏳ Pending |

---

## 9. Feature Summary

| Category | Total Features | Complete | Partial | Pending |
|----------|---------------|----------|---------|---------|
| **Deck & Cards** | 9 | 9 | 0 | 0 |
| **Game Setup** | 5 | 5 | 0 | 0 |
| **Game Modes** | 4 | 4 | 0 | 0 |
| **Turn Mechanics** | 9 | 9 | 0 | 0 |
| **Action Card Effects** | 7 | 7 | 0 | 0 |
| **UNO Call Mechanics** | 3 | 3 | 0 | 0 |
| **Scoring & Winning** | 7 | 7 | 0 | 0 |
| **AI Player** | 8 | 8 | 0 | 0 |
| **Web App** | 30 | 30 | 0 | 0 |
| **Mobile App** | 30 | 0 | 0 | 30 |
| **Shared Packages** | 21 | 13 | 0 | 8 |
| **Testing & Quality** | 13 | 7 | 0 | 6 |
| **Infrastructure & DevOps** | 7 | 4 | 1 | 2 |
| **TOTAL** | **153** | **106** | **1** | **46** |
