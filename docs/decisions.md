# Architecture Decision Record

A running log of decisions and their rationale, newest-first.

---

## 2026-12-31 — Scoring v2: rounds, live feedback, group cards, Couples guesses, awards

**Decision:**
- Games last a fixed number of **rounds** (3, 5 or 8, picked on the roster step; default 5). Every player answers once per round. Running out of questions still ends a game early.
- After each vote a **toast** shows the points earned and any lead change. Couples mode never calls out the lead. A **score strip** in the header shows every player's total, and a pill shows the round.
- After each round the whole table plays one **group card**, inspired by the card game Amigas Mix. The formats rotate: *Who among us…* (one tap on who got the most fingers, worth no points), *Would you rather…* (nothing recorded) and *Round of…* (+2 for the last player standing). Every card can be skipped.
- In Couples mode, each player **guesses their partner's answer** `floor(rounds / 2)` times, on a random turn in each two-round window from round 2. The partner judges the guess 2/1/0 after the normal vote. Music trivia and Absurdista are excluded, and a due guess carries over to the next turn that qualifies.
- **Awards** on the game-over screen are worth no points. There are up to 4, spread across players where possible: crowd favourite, mind reader, most likely to, brave soul, on fire, explorer and comeback.
- Each rating entry is now `{ value, category, questionId, kind: 'answer' | 'prediction' | 'group' }`, with the real source category (never `'all'`). Totals count every entry; the 👍/😐/👎 tally and the turn count use answers only. `STORAGE_VERSION` is 3.

**Why:**
- Before this change a game only ended when every question was used, so groups rarely saw a final result. Fixed rounds give equal turns and a predictable length.
- Points that nobody sees don't motivate anyone. Feedback after each vote and an always-visible strip cost no extra rules.
- Group cards give the players who aren't answering something to do, and they set a rhythm for each round. Only one format gives points, and that format has an objective winner.
- Guessing a partner's answer is the core of "how well do you know me" games, and it fits Couples better than more head-to-head scoring.
- Awards recognise more than one player without changing the ranking.
- Saving the category and question with each vote is what makes the awards possible, and it leaves room for a later memory mechanic without another storage change.

**Alternatives rejected:**
- Final round ×2, a one-per-game Joker, and memory cards (recalling another player's earlier answer): postponed until v2 has been played.
- Skip penalties: personal questions must stay free to skip.
- Category-weighted points and a fourth "Legendary" vote: players would pick for points, and ratings would drift up.
- Last-place catch-up bonus and betting every turn: they feel patronising or slow every turn down.

---

## 2026-11-25 — Android app via Capacitor, sideloaded APK

**Decision:** Wrap the existing web build in a Capacitor 8 Android project in `android/`. APKs are built and signed locally and shared by hand; there is no Play Store listing and no automated release. Native extras: hardware back button, haptics, keep-screen-on and an adaptive icon and splash. `minSdk` is 26, and the app has no `INTERNET` permission.

**Why:**
- The game is fully client-side, so a WebView wrapper keeps 100% of the UI code and one codebase for web and Android.
- Sideloading among friends doesn't need a store account, review or privacy listing. A single long-lived signing key kept outside the repo is enough, as long as it's backed up.
- Keep-screen-on is a window flag in `MainActivity`, not a plugin. The icon and splash are vector drawables of an existing emblem, not generated PNGs. Each avoids a dependency.
- `minSdk` 26 means the adaptive icon covers every supported device, with no legacy PNG icon set.
- Back during a game asks before exiting. Outside a game it exits directly, which is standard Android behaviour and loses nothing.

**Alternatives rejected:**
- PWA + Trusted Web Activity: depends on the hosted site being reachable, and Bubblewrap is aimed at Play distribution.
- React Native or Kotlin rewrite: every component rebuilt, and two UIs to keep in sync.
- GitHub Actions release workflow with signing secrets: not needed while APKs are shared by hand. CI runs an unsigned debug build and Android lint only.

---

## 2026-11-25 — Persist the current turn and question pool

**Decision:** Save `currentPlayer` (`gameCurrentPlayer`) and the remaining question ids per category (`gameRemaining`) to localStorage. On reload, the phase is worked out from that state instead of being stored. `STORAGE_VERSION` stays at 2.

**Why:**
- Android kills apps in the background, and a reloaded browser tab has the same problem. Until now a resumed game restarted at player 1 with every question back in the pool.
- Saving ids rather than question objects keeps saved games valid when question text or translations change. Deleted ids are dropped.
- A stored phase would duplicate what the turn and pool already say. Mid-turn phases (question, rating, decade) never resume, so a reload can't land on a half-finished turn.
- The new keys are additive. Saves from before this change have no pool and start full, which matches the old behaviour, so a version bump would only wipe scores for no reason.

**Alternatives rejected:**
- Persisting `phase` and `currentQuestion`: resuming mid-rating needs `playerWhoAnswered` and the timer state too, for little benefit.

---

## 2026-10-04 — Custom mode, Good/Neutral/Bad votes, Lapis Night identity

**Decision:**
- Add a fourth mode, **Custom**, for 2–6 players. The group picks any subset of the 9 categories (at least 1), including `heat`. Choosing Custom from "Change mode" mid-game reopens the picker with the current selection ticked.
- Replace 1–5 stars and the 0/1/2 point buttons with one vote everywhere: **Good = 2, Neutral = 1, Bad = 0**. The leaderboard ranks by total points, then fewer turns, and shows a 👍/😐/👎 tally.
- Redesign player identity as a **card deck** of six **Arcana emblems** (eye, key, hand, wheel, crown, moon). Glyphs and colors are unique per player.
- Re-theme the app from Velvet Hour to **Lapis Night** (ink-blue ground, bone text, brass accent). Player colors are stored as `var(--player-*)` tokens so the light theme can use darker shades that pass 4.5:1.
- `STORAGE_VERSION` in `src/data/ratings.js` gates saved data. On a mismatch, ratings are cleared and saved avatars/colors are remapped by index; players and mode are kept.

**Why:**
- Custom mode lets groups play only the categories that suit them, without a fourth hard-coded `modes` list.
- Three choices are quicker to agree on aloud than five stars. One scale for every category removes the special point UI. 2/1/0 matches the scale music trivia and Atlas already used.
- Turns differ by at most one under round-robin, so ranking by total points is fair and easier to read than a 0–2 average.
- Fixed hex player colors failed contrast on the light theme (saffron 1.69:1). Tokens let each theme supply a readable shade with no per-theme logic in components.

**Alternatives rejected:**
- +1/0/−1 net score: negative totals feel punishing in a party game.
- Keep 0/1/2 point buttons for music and Atlas: two scoring systems for one leaderboard.
- Adding `'custom'` to every category's `modes`: Custom is a per-game selection, not a property of a category.
- Converting old 1–5 star ratings to the new scale: migration code for a game in progress isn't worth keeping around.

---

## 2026-09-13 — 2–6 players for Friends & Team; Couples stays at 2

**Decision:** Implement N-player support (2–6) for Friends and Team modes. Couples stays locked at exactly 2. Mode selection moves to the first onboarding step (before players are configured) so the mode can gate the roster size. Group consensus rating: all non-answering players agree on one score, entered with a single tap. Turn rotation is round-robin `(currentPlayer + 1) % players.length`.

**Supersedes:** "2026-09-04 — Stay 2-player, array-shape state for future."

**Why:**
- The array-based `players` state from Phase 5 made the logic changes minimal — session restore, rating seeding, and leaderboard ranking were already N-generic or close to it.
- Mode-first onboarding is the natural place to gate player count: the mode determines which count is valid, so it must be known before the roster is built.
- Single-screen roster (accordion rows, add/remove) is simpler than a separate wizard step per player — it scales from 2 to 6 without multiplying step count.
- Consensus-one-tap rating keeps the same UX flow regardless of group size. Per-player individual scoring would require N-1 additional taps per turn.

**Alternatives rejected:**
- Separate wizard step per player (up to 6 steps for Friends/Team): rejected for UX complexity and test surface area.
- Each player rates individually and the average is stored: adds N-1 taps per turn; consensus aloud is idiomatic for a party game.
- All three modes allow 2–6: Couples is explicitly intimate; allowing 3-player "Couples" is semantically wrong.

---

## 2026-09-04 — Drop MUI, adopt CSS Modules + custom properties

**Decision:** Remove `@mui/material` and all related packages. Style with CSS custom properties (tokens) and colocated CSS Modules per component.

**Why:** MUI was installed but never imported — zero usage confirmed by `rg`. The entire UI was hand-written inline style objects. Inline styles cannot hold media queries, `:hover`, `:focus-visible`, or `prefers-reduced-motion` — the hard structural constraint on any responsive redesign. CSS Modules + tokens provide real cascade, real media queries, and a single source of truth for design values.

**Alternatives rejected:**
- Stay on inline styles: structurally impossible to go responsive.
- Actually adopt MUI: large rewrite, large bundle, no current advantage over a well-structured CSS system for this scale.

---

## 2026-09-04 — Dark-primary theme ("Velvet Hour" palette)

**Decision:** Dark theme is the default. Light is an alternate toggle. Palette: aubergine ground, warm ivory text, electric violet brand, aged-brass accent.

**Why:** The game is played at night, two people sharing a single phone. A dark ground is contextually correct and makes the nine category jewel-tone accents glow rather than shout. The current blue-grey palette reads as a productivity tool. Violet + brass is intimate without being saccharine.

**Note:** Palette was chosen purely on aesthetics — no contrast compliance requirements for this project.

---

## 2026-09-04 — Stay 2-player, array-shape state for future

**Decision:** Keep the 2-player experience. Refactor the `players` state shape from `{player1, player2}` to an array so N-player is a later drop-in.

**Why:** Building N-player UI now would expand scope beyond what's needed and introduce complexity before the responsive rebuild is stable. The array shape costs nothing and removes the refactor from the future critical path.

---

## 2026-09-04 — Full i18n from the start (react-i18next)

**Decision:** Ship Spanish + English in Phase 4. UI strings extracted to `src/locales/{es,en}/ui.json`. All ~245 text questions translated to Spanish. `react-i18next` as the i18n library.

**Why:** The current state — Spanish UI chrome + English question content — is the single most jarring first-time experience. `react-i18next` is the only mature option with pluralization, interpolation, language detection, and namespace support; alternatives are hand-rolled and worse.

---

## 2026-09-04 — Play modes as category metadata, not separate question sets

**Decision:** Add a `modes: ['couples','friends','team']` array to each category's metadata object in `questions.js`. `CategorySelector` filters on it. Mode stored in localStorage.

**Why:** Data-driven — retuning the mapping is a one-line edit per category. No duplicate question sets, no extra files, no runtime branching beyond the filter. The mode selector becomes a step before category selection.
