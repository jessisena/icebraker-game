# CLAUDE.md

2–6 player question game (React 19 + Vite). Players take turns answering randomized questions from themed categories, then the rest of the group rates the response by consensus.

See `docs/` for the full redesign plan and design system reference.

## Project map

- `src/App.jsx` — Shell: renders onboarding or the active game phase; all game logic is in `useGame`
- `src/hooks/useGame.js` — All game state and actions (phase, players array, ratings, categoryQuestions, currentPlayer, mode, customCategories)
- `src/game/scoring.js` — `rankPlayers(players, ratings)`: total points (every entry), 👍/😐/👎 tally and turns (answers only); `countAnswers`; `currentRound`
- `src/game/feedback.js` — `feedbackMessage(prev, next, name, mode)`: i18n key + params for the post-vote toast (lead callouts except in Couples)
- `src/game/predictions.js` — Couples guesses: `schedulePredictions(players, rounds)`, `predictionDue(...)`; excludes `decadesTape` and `absurdista`
- `src/game/groupCards.js` — `formatForRound`, `shouldShowGroupCard`, `drawGroupCard`, `initialGroupPool`
- `src/game/awards.js` — `computeAwards(players, ratings, mode, groupCards)`: up to 4 game-over awards, worth no points
- `src/game/pool.js` — `toRemainingIds` / `fromRemainingIds`: save the question pool as ids (`q.id`, or `year|artist|title` for songs) and rebuild it on load
- `src/components/` — Game UI
  - `onboarding/Onboarding.jsx` — Wizard: mode → categories (Custom only) → roster
  - `onboarding/ModeStep.jsx` — Mode picker (Couples/Friends/Team/Custom)
  - `onboarding/CategoryStep.jsx` — Wraps `CustomCategoryPicker` for the Custom onboarding step
  - `onboarding/RosterStep.jsx` — Accordion player list (2–6 players); validates names; add/remove rows; glyphs and colors are unique per player; 3/5/8 rounds picker
  - `CategorySelector.jsx` — Category grid; current player picks a category each turn
  - `CustomCategoryPicker.jsx` — Checklist of all 9 categories (min 1); used in onboarding and mid-game
  - `DecadeSelector.jsx` — Decade picker for music-trivia category
  - `QuestionCard.jsx` — Question display, proceed/skip buttons, optional countdown timer; 🔮 Couples guess banner; 🎲 chip showing where a surprise question came from
  - `RatingPanel.jsx` — Group consensus vote: Good / Neutral / Bad (2/1/0) in every category; music-trivia and atlasOfMe show per-button hints; rater label lists all non-answering players via `Intl.ListFormat`
  - `CountdownTimer.jsx` — SVG ring timer, used for absurdista (90s) and atlasOfMe (30s)
  - `ModeSelector.jsx` — Mid-game mode picker; Couples disabled when group > 2; Custom opens the category picker
  - `Leaderboard.jsx` / `GameOver.jsx` — Ranked by total points with a 👍/😐/👎 tally; `GameOver` also shows awards
  - `ScoreStrip.jsx` — Header strip: avatar + total per player in roster order; current player highlighted
  - `PredictionPanel.jsx` — Couples: the answerer judges the partner's guess (Spot on / Close / Way off = 2/1/0)
  - `GroupCard.jsx` — End-of-round card for the whole table (Who among us / Would you rather / Round of)
  - `AvatarGlyph.jsx` — Six Arcana emblem SVGs (eye, key, hand, wheel, crown, moon); brass details use `--accent`
  - `pickers/CardDeck.jsx` — Scroll-snap deck of 2:3 glyph cards; taken cards show their owner
  - `pickers/ColorPicker.jsx` — Player color swatches; taken colors show the owner's initial
  - `pickers/roving.js` — Arrow-key navigation that skips taken options
- `src/hooks/useLocalStorage.js` — Custom hook returning `[state, setState, remove]`, auto-syncs with localStorage
- `src/assets/questions.js` — Question data: ~245 text questions + 115 songs across 9 categories
- `src/data/options.js` — 6 avatars and 6 colors (one of each per player at 6-player max); color values are `var(--player-*)` tokens so each theme supplies its own shade
- `src/data/ratings.js` — `RATING` values, `ENTRY_KIND`, `ROUND_OPTIONS` / `DEFAULT_ROUNDS`, `STORAGE_VERSION` (bump when the persisted shape changes; stale ratings are cleared on load), and JSDoc typedefs for the persisted shapes
- `src/assets/groupCards.js` — Group-card deck: 30 bilingual cards per format; Who among us cards have a `couples` wording
- `src/styles/tokens.css` — Design tokens (colors, spacing, typography)
- `src/native/platform.js` — The only module that imports `@capacitor/*`: back-button listener, `exitApp`, haptics (`tap`/`buzz`), system bar style. Every export is a no-op in the browser
- `src/native/backHandler.js` — Stack of back handlers (`useBackHandler`, `handleBack`); newest is asked first
- `android/` — Capacitor 8 project (committed). Icon/splash are vector drawables of the eye emblem; `MainActivity` sets keep-screen-on; release signing reads `ICEBRAKER_*` from `~/.gradle/gradle.properties`; Android lint runs with `warningsAsErrors`

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run lint` | Run ESLint (zero warnings policy) |
| `npm run preview` | Preview production build |
| `npm run test` | Run Vitest tests |
| `npm run test:watch` | Vitest in watch mode |
| `npm run format` | Format src with Prettier |
| `npm run format:check` | Check formatting (CI) |
| `npm run build:android` | Web build with relative `base` + `cap sync android` |
| `npm run android:open` | Open `android/` in Android Studio |
| `npm run apk` | Signed release APK → `android/app/build/outputs/apk/release/` |

Android builds need `ANDROID_HOME` (here: `/opt/homebrew/share/android-commandlinetools`) and JDK 21 (`JAVA_HOME=$(/usr/libexec/java_home -v 21)`; the default JDK 27 is too new for Gradle). After changing anything in `src/`, rerun `build:android` before building the Android project.

<important if="you are modifying App.jsx or working with game flow">

Phase state machine controlled by `phase`:

1. **selecting-mode** — Shown mid-game when "Cambiar Modo" is tapped; `ModeSelector` renders
   - **selecting-custom-categories** — Custom picked mid-game; `CustomCategoryPicker` renders with the current selection ticked
2. **selecting-category** — Current player picks a category card
3. **selecting-decade** — Only for `decadesTape` (music trivia): current player picks a decade
4. **showing-question** — Question displayed; current player answers; optional countdown timer
5. **showing-rating** — All other players vote by consensus (one tap): Good / Neutral / Bad
   - **showing-prediction-rating** — Couples only, on a scheduled turn: the answerer judges the partner's guess
6. **showing-group-card** — After every player has answered once (end of a round): one group card for the table
7. **game-over** — Reached after the last round's group card, or early when every pool in the active `filteredCategories` is empty

After rating, `currentPlayer` advances round-robin `(currentPlayer + 1) % players.length` and returns to `selecting-category` (or the group card at the end of a round).

Game state lives in `src/hooks/useGame.js`:
- `players` — Array of `{name, avatar, color}` objects, 2–6 entries (persisted via `gamePlayers` key)
- `ratings` — Object mapping player names to arrays of `{ value, category, questionId, kind }` entries; `kind` is `answer`, `prediction` or `group`; `category` is the real source (never `'all'`) (persisted via `playerRatings` key)
- `rounds` — Game length (persisted via `gameRounds`); `round` and `isFinalRound` are derived from the answer count
- `gamePredictions` — Couples guess schedule; `gameGroupCards` — `{ played, mostLikely }`; `gameGroupPool` — remaining group-card ids
- `categoryQuestions` — Object mapping category keys to remaining question arrays (shrinks as used; reset on `startGame`). Persisted as remaining ids via the `gameRemaining` key (see `src/game/pool.js`)
- `currentPlayer` — Index into the `players` array (0-based; persisted via `gameCurrentPlayer`, falls back to 0 if out of range)

On reload, `phase` is not stored. It is worked out from the saved state: no mode → `selecting-mode`, a finished round without its group card → `showing-group-card`, rounds complete or every pool in the mode empty → `game-over`, otherwise → `selecting-category`. An unjudged Couples guess stays due and comes up on a later turn. A turn interrupted mid-question resumes on the same player's category pick.
- `phase` — Controls the state machine
- `playerWhoAnswered` — Name of the player who just answered (for the rating panel)
- `selectedCategory` — Key of the current category
- `selectedDecade` — Decade number (for music trivia only)
- `timerActive` — Whether the countdown is running
- `mode` — `'couples' | 'friends' | 'team' | 'custom'` (persisted via `gameMode` key)
- `customCategories` — Category keys chosen for Custom mode (persisted via `gameCustomCategories` key)

Key actions: `startGame({players, mode, customCategories, rounds})`, `selectMode(mode)`, `confirmCustomCategories(keys)`, `showModeSelector()`, `submitRating(value)`, `submitPrediction(value)`, `submitGroupCard({winner?, mostLikely?})`, `skipGroupCard()`, `replayGame()`, `resetGame()`, `goBack()`.

`goBack()` handles the Android back button and returns `true` if it did something. Order:
1. Close the confirm modal.
2. Close the leaderboard.
3. Step back one screen: question/decade/mode → category pick, custom picker → mode picker. A question that is left goes back into the pool it was drawn from.

It returns `false` on the category pick, the rating, the prediction rating, the group card and game over. Callers register it with `useBackHandler` from `src/native/backHandler.js`, a stack where the newest handler is asked first. Onboarding registers its own step-back handler.

`onComplete` payload from `Onboarding` is `{ players: [{name, avatar, color}, ...], mode, customCategories, rounds }`.

</important>

<important if="you are adding or modifying questions">

Questions in `src/assets/questions.js` are organized into 9 named category arrays.

Standard question shape: `[["Question text"], ["Explanation / instruction"]]`
Music trivia shape: `[year, artist, title]` (reformatted at runtime in `handleDecadeSelect`)

Category metadata is in the `categories` export at the top of the file. Each entry has:
- `key`, `name`, `description`, `icon`, `color`
- `modes: ['couples','friends','team']` — which modes include this category (Custom ignores this and uses the player's selection)
- Optional: `timerSeconds` — activates the countdown timer
- Optional: `specialBehavior: 'music-trivia'` — routes to decade picker
- Optional: `specialInstructions` — shown on the question card

When selected, a question is removed from the pool to avoid repetition.

</important>

<important if="you are adding or modifying styles or CSS">

The app uses CSS Modules + CSS custom properties. Every component has a colocated `*.module.css`.
- Design tokens: `src/styles/tokens.css`
- Design system documented in `docs/design-system.md`
- Player colors are applied dynamically via inline `style={{ color: p.color }}` — the one legitimate use case for inline styles

No MUI — the packages are installed but never imported.

</important>

<important if="you are adding or modifying text, labels, or UI copy">

Both Spanish and English are supported via `react-i18next`. Locale files: `src/locales/{es,en}/ui.json` and `src/locales/{es,en}/categories.json`. Language is toggled mid-game. Always update both files.

</important>

<important if="you are working with avatars, player configuration, or the player setup screen">

Avatar ids and colors are defined in `src/data/options.js` (6 avatars, 6 colors); glyph SVGs live in `AvatarGlyph.jsx`. Each player gets a distinct avatar and color — taken options are disabled in the card deck and color picker. Name validation is inline in `RosterStep.jsx` — no `alert()`. Players must have unique non-empty names.

</important>

<important if="you are looking for a backend or database">

No backend — all state persists in browser localStorage only. No accounts, no sync.

</important>
