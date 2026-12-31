# Huedown Game — Features Document

## 1. Overview

This document tracks all features of the Huedown card game within the **karkhanis-interactive** monorepo. The game spans Web and Mobile platforms, sharing a common game engine and cross-game utility/UI packages.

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
| F-001 | Standard 108-card deck | Full Huedown deck: 76 number cards, 24 action cards, 8 wild cards | ✅ Complete |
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
| F-014 | First discard is action card | Handle special rules when starting card is Skip, Reverse, Draw Two, Wild, or WD4 per the classic rules | ✅ Complete |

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
| F-024 | Draw from pile | A player can draw one card on their turn, also when they could play | ✅ Complete |
| F-025 | Play after draw | If drawn card is playable, player may play it immediately or pass | ✅ Complete |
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
| F-034 | No stacking | Draw Two and Wild Draw Four cannot be stacked | ✅ Complete |

### 2.6 Huedown Call Mechanics

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-035 | Huedown call | Player must call "Huedown!" when playing their second-to-last card | ✅ Complete |
| F-036 | Huedown challenge | Other players can challenge if someone forgets to call Huedown | ✅ Complete |
| F-037 | Huedown penalty | If caught not calling Huedown with 1 card, player draws 2 cards as penalty | ✅ Complete |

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
| F-050 | AI Huedown calling | AI correctly calls Huedown when playing second-to-last card | ✅ Complete |
| F-051 | AI turn delay | Configurable delay (800–1500ms) for realistic pacing | ✅ Complete |
| F-052 | AI uses same engine | AI players use identical GameEngine API as human players — no cheating | ✅ Complete |

---

## 4. Web App Features (`@ki/huedown-web`)

### 4.1 Screens & Navigation

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-053 | Home screen | Polished title screen with Huedown branding and "New Game" button | ✅ Complete |
| F-054 | Lobby screen | Game mode selection (Single Player / Local MP), player names, AI count, start game | ✅ Complete |
| F-055 | Game screen | Main gameplay area with board, hand, piles, player info | ✅ Complete |
| F-056 | Score screen | Round results with point breakdown, cumulative scores, next round / game over | ✅ Complete |
| F-057 | Screen navigation | React Router navigation between all screens | ✅ Complete |

### 4.2 Card Design (Web)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-058 | SVG card face rendering | Full card color, center diamond with number/symbol, two corner labels | ✅ Complete |
| F-059 | SVG card back rendering | Four hues stepping down over ink, with the Huedown name | ✅ Complete |
| F-060 | Huedown color palette | Red #D7263D, Blue #4361EE, Green #1B998B, Yellow #F5B041 | ✅ Complete |
| F-061 | Action card symbols | Skip and Reverse (our own drawn signs, not emoji), +2, Wild (four hue bands), +4 (four hue bands) | ✅ Complete |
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
| F-071 | Board background | Midnight purple table for immersive game feel | ✅ Complete |

### 4.4 Interactions & Dialogs (Web)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-072 | Color picker dialog | Elegant modal with 4 large color buttons for Wild/WD4 | ✅ Complete |
| F-073 | Huedown call button | Button with 4-second countdown timer when player has 1 card | ✅ Complete |
| F-074 | Huedown challenge button | Auto-challenge via timer expiration; penalty applied automatically | ✅ Complete |
| F-075 | Invalid move feedback | Toast notification + card shake animation on invalid plays | ✅ Complete |
| F-076 | Pass device overlay | Hot-seat mode: overlay between turns to hide previous player's hand | ✅ Complete |
| F-077 | Game over dialog | Winner announcement with confetti celebration animation, play again option | ✅ Complete |
| F-078 | AI turn visualization | Animated thinking dots with player name, AI Huedown call toast messages | ✅ Complete |

### 4.5 Visual & UX (Web)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-079 | Card animations | Framer Motion: deal, play, draw animations with spring physics | ✅ Complete |
| F-080 | Responsive layout | Works on desktop and tablet with responsive Tailwind breakpoints | ✅ Complete |
| F-081 | styled-components theming | TailwindCSS theming with Huedown color palette (approach changed from styled-components) | ✅ Complete |
| F-082 | Global styles & reset | Consistent base typography, spacing, CSS reset via Tailwind base layer | ✅ Complete |

---

## 5. Mobile App Features (`@ki/huedown-mobile`)

### 5.1 Screens & Navigation

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-083 | Home screen | Title screen with Huedown branding and a button for each game: Huedown Classic, Huedown Ruthless, and Huedown Two-Face, which is coming soon. How to play opens the rule books | ✅ Complete |
| F-084 | Lobby screen | Player name and 1 to 9 computer players, picked with number cards. Playing with friends is for a later version (KI-53) | ✅ Complete |
| F-085 | Game screen | Table, messages, hand, Rules, and Quit, which asks first | ✅ Complete |
| F-086 | Score screen | After each round, a race to 500 with a bar for each player. The light part is new this round. Works with any game’s rules | ✅ Complete |
| F-087 | Stack navigation | React Navigation stack for screen transitions | ✅ Complete |

### 5.2 Card Design (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-088 | SVG card face (react-native-svg) | Same Huedown card design as web | ✅ Complete |
| F-089 | SVG card back (react-native-svg) | Same Huedown card back as web | ✅ Complete |
| F-090 | Huedown color palette (RN) | Same palette as web | ✅ Complete |
| F-091 | Action card symbols (RN SVG) | Same drawn symbols as web | ✅ Complete |
| F-092 | Playable card glow (RN) | Ring on playable cards. It will pulse once animations are added (KI-22) | 🔶 Partially Complete |
| F-093 | Unplayable card dimming (RN) | Non-playable cards slightly faded | ✅ Complete |

### 5.3 Game Board UI (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-094 | Discard pile display (RN) | The top card, and the color to match below it | ✅ Complete |
| F-095 | Draw pile display (RN) | Tap to draw. A ring shows when drawing is allowed | ✅ Complete |
| F-096 | Player hand (RN) | One sorted row that swipes sideways. It slides to a drawn card, or to one that can be played | ✅ Complete |
| F-097 | Direction indicator (RN) | Arrows above and below the piles show which way play goes | ✅ Complete |
| F-098 | Active player highlight (RN) | Yellow border around the player whose turn it is | ✅ Complete |
| F-099 | Player list / info (RN) | Computer players sit around the piles in turn order, each with a robot, a number and a card count | ✅ Complete |

### 5.4 Interactions & Dialogs (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-100 | Color picker (RN) | Sheet from the bottom with 4 large colors and Cancel | ✅ Complete |
| F-101 | Huedown call button (RN) | A round "Huedown!" button for the last card, with a ring that empties in 4 seconds | ✅ Complete |
| F-102 | Huedown challenge button (RN) | Computer players forget to call 1 time in 5. A Catch button with a 4-second ring makes them draw 2 cards | ✅ Complete |
| F-103 | Invalid move feedback (RN) | The card shakes and a message explains. Vibration comes with KI-22 | 🔶 Partially Complete |
| F-104 | Pass device overlay (RN) | Hot-seat mode screen between turns with "Ready" tap. For a later version (KI-53) | ⏳ Pending |
| F-105 | Game over dialog (RN) | A podium for the best three players with points, everyone’s bars, Play again and Home | ✅ Complete |
| F-106 | AI turn visualization (RN) | "Computer 3 is thinking…". Animated card play comes with KI-22 | 🔶 Partially Complete |

### 5.5 Visual & UX (Mobile)

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-107 | Card animations (RN) | React Native Reanimated: deal, play, draw animations at 60fps | ⏳ Pending |
| F-108 | Touch target sizing | Minimum 44pt touch targets per Apple/Google guidelines | ⏳ Pending |
| F-109 | Safe area handling | Proper insets for notched devices | ✅ Complete |
| F-110 | Screen rotation | Portrait on phones, both directions on tablets | ⏳ Pending |
| F-111 | Save and resume | The current game is kept on the device and can be continued after the app closes | ⏳ Pending |
| F-112 | Countdown pauses in the background | The Huedown and Catch countdowns stop while the app is in the background, and so do the computer players | ✅ Complete |

### 5.6 More Games (Mobile)

The rules are in [game-rules.md](game-rules.md). Ruthless can be played in the app. Two-Face is next.

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-154 | More than one game | The engine and store run different decks and rules, with Classic unchanged (KI-48) | ✅ Complete |
| F-155 | Ruthless deck and growing penalties | 140 cards, with draw cards that add up (KI-49) | ✅ Complete |
| F-156 | Debt | Take tokens instead of drawing, repay them, and pay interest on every 0 (KI-49) | ✅ Complete |
| F-157 | Shield | A number card in the current color makes a penalty smaller (KI-49) | ✅ Complete |
| F-158 | Ghosts | At 15 cards a player becomes a ghost, and can come back (KI-49) | ✅ Complete |
| F-159 | Bounty | Make the player with the fewest cards draw 4 or more, and discard a card (KI-49) | ✅ Complete |
| F-160 | Two-sided cards | A light and a dark side, and a Flip card that turns everything over (KI-51) | ⏳ Pending |
| F-161 | Liar's flip | Ask an opponent about your hidden backs before flipping. They may lie (KI-51) | ⏳ Pending |
| F-162 | Pressure flip | 4 cards of one color in a row flip the game (KI-51) | ⏳ Pending |
| F-163 | Color auction | Everyone bids cards to choose a Wild's color (KI-51) | ⏳ Pending |
| F-164 | Ruthless in the app | Burst cards, a panel for penalties, a Repay button, bounties, news about ghosts, and the reason a round ended (KI-50) | ✅ Complete |
| F-165 | Two-Face in the app | Both card sides, screens and computer players (KI-52) | ⏳ Pending |
| F-166 | Rule books for Classic and Ruthless | Topics that open when tapped, from Home and during a game. The game pauses while the book is open (KI-25) | ✅ Complete |
| F-167 | Rule book for Two-Face | Added to the app when the game is finished (KI-55) | ⏳ Pending |
| F-168 | Rule book in the web game | Classic only (KI-56) | ⏳ Pending |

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
| F-134 | Shared-utils unit tests | ≥85% branch coverage on shuffle, RNG, eventEmitter, deepClone, timer | ✅ Complete |
| F-135 | Shared-ui unit tests | ≥85% branch coverage on web + native components | ⏳ Pending |
| F-136 | Engine unit tests | ≥85% branch coverage on all `@ki/huedown-engine` modules | ✅ Complete |
| F-137 | Engine integration tests | Full game simulation, edge case scenarios | ✅ Complete |
| F-138 | AI player tests | Deterministic AI decision tests, AI game simulation, AI never cheats | ✅ Complete |
| F-139 | Web unit tests | At least 85% statement, branch, function and line coverage on screens, components and store | ✅ Complete |
| F-140 | Web integration tests | Store integration tests cover multi-action game flows | ✅ Complete |
| F-141 | Web E2E tests (Playwright) | Every user flow: lobby, 2 to 10 players, turns, action and wild cards, Huedown call, pass-the-device screen, scoring, game over, and a full game against the computer | ✅ Complete |
| F-142 | Mobile unit tests | ≥85% branch coverage on components and store | 🔶 Partially Complete |
| F-143 | Mobile integration tests | Multi-component game flow tests | ⏳ Pending |
| F-144 | Mobile E2E tests (Maestro) | Every user flow on iOS and Android | 🔶 Partially Complete |
| F-145 | Regression suite | Consolidated test suite across all packages via Turborepo | ⏳ Pending |
| F-146 | CI pipeline | GitHub Actions on pull requests and pushes to `stage` and `main`: build, unit tests with the coverage gate, and the Huedown Playwright suite. Lint is not included because it has no working configuration | ✅ Complete |

---

## 8. Infrastructure & DevOps

| # | Feature | Description | Status |
|---|---------|-------------|--------|
| F-147 | Monorepo root setup | Turborepo + pnpm workspaces, root `package.json` as `karkhanis-interactive` | ✅ Complete |
| F-148 | `@ki/` package scope | All packages use `@ki/` naming convention | ✅ Complete |
| F-149 | Turborepo pipeline | `build`, `test`, `lint`, `dev` pipeline with caching and dependency ordering | ✅ Complete |
| F-150 | Shared scripts | `scripts/build-all.sh`, `test-all.sh`, `lint-all.sh`, `deploy.sh` | 🔶 Partially Complete |
| F-151 | Root README | Repo overview, how to add a new game, per-app setup guides | ⏳ Pending |
| F-152 | Huedown documentation | Implementation plan + features doc in `documents/huedown/` | ✅ Complete |
| F-153 | Independent deployability | Each app can be built and deployed independently via `pnpm build --filter @ki/huedown-web` | ⏳ Pending |

---

## 9. Feature Summary

| Category | Total Features | Complete | Partial | Pending |
|----------|---------------|----------|---------|---------|
| **Deck & Cards** | 9 | 9 | 0 | 0 |
| **Game Setup** | 5 | 5 | 0 | 0 |
| **Game Modes** | 4 | 4 | 0 | 0 |
| **Turn Mechanics** | 9 | 9 | 0 | 0 |
| **Action Card Effects** | 7 | 7 | 0 | 0 |
| **Huedown Call Mechanics** | 3 | 3 | 0 | 0 |
| **Scoring & Winning** | 7 | 7 | 0 | 0 |
| **AI Player** | 8 | 8 | 0 | 0 |
| **Web App** | 30 | 30 | 0 | 0 |
| **Mobile App** | 30 | 17 | 4 | 9 |
| **More Games (Mobile)** | 15 | 8 | 0 | 7 |
| **Shared Packages** | 21 | 13 | 0 | 8 |
| **Testing & Quality** | 13 | 8 | 2 | 3 |
| **Infrastructure & DevOps** | 7 | 4 | 1 | 2 |
| **TOTAL** | **168** | **132** | **7** | **29** |
