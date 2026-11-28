# ديوانية الكوت — Diwaniya Kout

A mobile-first, Arabic (RTL) game of **Kout Bo 6** (كوت بو ٦) and **Kout Bo 4** (كوت بو ٤). Play offline with bot partners against bots, or **online** with friends and other players on an authoritative game server.
It is an original app. The name, card designs and UI are all made for this project, and it uses no branding or assets from any other Kout app.

- React + TypeScript + Vite, deployable to GitHub Pages
- A pure game engine (`src/engine`): `applyAction(state, action) → newState`, with no UI code and no hidden randomness
- **Every rule lives in one file:** [`src/engine/rules.config.ts`](src/engine/rules.config.ts)
- Bots: Easy (random legal moves), Medium (heuristic bidding and play) and **Hard** (the default: card counting, void inference, hand-strength bidding and Monte Carlo card play)
- **Online play** ([`server/`](server/README.md)): a Colyseus game server that runs the same engine, public matchmaking and private rooms with WhatsApp invites, a turn timer, reconnection and anti-cheat
- A Vitest suite covering the engine, every rule, the bots, and the server (with real clients)

## Run it

```bash
cd kout
npm install
npm run dev        # http://localhost:5173
npm test           # run the unit tests once
npm run build      # type-check + production build into kout/dist
npm run preview    # serve the production build
npm run server:dev # the online game server (see server/README.md)
```

Node 20+ is required (CI uses Node 22). Build with `VITE_KOUT_SERVER=https://your-server` to switch on online play.

## Deploy to GitHub Pages

The build uses `base: './'`, so `dist/` works from any sub-path.

**Option A: GitHub Actions (recommended).** The workflow [`.github/workflows/kout-pages.yml`](../.github/workflows/kout-pages.yml) runs the tests, builds the game and publishes the whole repository site: the existing root files stay at `/` and the game is served at `/kout/`.
1. Merge to `main`.
2. In the repository, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The game will be at `https://<user>.github.io/<repo>/kout/`.

**Option B: manual.** Run `npm run build` and upload the contents of `kout/dist/` to any static host, or to a `gh-pages` branch.

## Install it as an app (PWA)

The game is an installable Progressive Web App that works fully offline.

- **Manifest** (`public/manifest.webmanifest`): name «ديوانية الكوت» (short name «الكوت»), RTL Arabic, `display: standalone`, portrait orientation, theme and background colour `#0b2226`.
- **Icons** (`public/icons/`): original artwork in 192 and 512 px (plus maskable versions), a 180 px Apple touch icon, a 32 px favicon and an SVG. The source is `assets/icon.svg`; regenerate the PNGs with `node scripts/make-icons.cjs` (needs Playwright's Chromium).
- **Offline**: the build generates `dist/sw.js` (`pwa/serviceWorkerPlugin.ts` + `pwa/sw.template.js`). It precaches every built file, including the bundled Arabic fonts (no Google Fonts request), and its cache version changes with every build. Pages are network-first with the cached app as fallback; files are cache-first. It only handles requests inside its own folder, so it doesn't clash with other apps on the same site.
- **iOS**: `apple-mobile-web-app-capable`, a `black-translucent` status bar, the home-screen title and the touch icon give full-screen standalone mode. Safe-area padding keeps the UI clear of the notch.
- **Installing**: Android and desktop Chrome show a «ثبّت اللعبة» button on the home screen. On iPhone and iPad the home screen shows the Share → Add to Home Screen hint.
- **Check it**: run `npm run build`, serve `dist/`, then run `node scripts/check-pwa.cjs <url>`. It checks installability, precaching, and that the game loads and deals a hand offline.

## Editing the rules: `src/engine/rules.config.ts`

The engine reads every rule value from this file, and each option has a comment in Arabic and English. Edit it, then run `npm test` to see what changed.

| Section | What it controls |
|---|---|
| `modes.bo6` / `modes.bo4` | players, cards per player, removed ranks/cards (`removeRanks`, `removeCards`, which accepts `'H6'` or `'6H'`), jokers, dealing chunk size, `teamLayout` (`'alternate'`: partners on every other seat; `'halves'`: partners side by side) |
| `suitRankOrder` | rank order inside a suit (A K Q J 10 … 2) |
| `trumpPowerOrder` | trump strength including jokers, default `XR > XB > A > K > Q > …` (both jokers beat the trump Ace) |
| `bidding` | contract values (5–9), `minVoluntaryBid` (6: players may bid 6, 7, 8 or 9), `malzoomBid` (5: only the forced dealer may take it), names (ملزوم / لارنس), single round, minimum raise, end on max bid, whether the forced dealer may raise instead |
| `firstLead` | who leads the first card of the hand: `'rightOfBidder'` (default: the player to the winning bidder's right; the bidder still chooses trump), `'bidder'` or `'rightOfDealer'`. After that the trick winner leads |
| `bo4Removed6s` | the 6s removed from the Bo 4 deck, written rank + suit: default `['6D', '6C']` (the 6♠ and 6♥ stay), giving 36 cards |
| `firstDealer` | first dealer (الخبّاص) of each game: `'lowestCardDraw'` (default: everyone draws a face-up card, no jokers; the lowest deals, 2 lowest and Ace highest; ties draw again), `'random'`, or a seat number |
| `dealerRotation` | `'trailingTeamDeals'` (default: by the overall game score — if the dealer's team is behind or tied, the same player deals again; if it is ahead, the deal passes to the right, to the trailing team), `'loserKeepsDeal'` (by the last hand: if the dealer's team scored 0, including being caught reneging, the same player deals again; otherwise the deal passes to the right) or `'alwaysRotate'` |
| `jokerPresets` + `activeJokerPreset` | the four joker presets (see below) |
| `playToLastCard` | `true` (default): every hand is played to the last card. `false`: stop as soon as the bid is made or can no longer be made |
| `renege` | reneging and catching (القطع و«أكاشف»), see below: `allowRenege`, `renegePenaltyMultiplier`, `wrongCatchPenalty`, `botCatchChance`, `botRenegeChance` |
| `scoring`, `malzoomScoring` | points table |
| `gameEnd` | `targetScore` (54: first team to 54+ wins), `shutoutTarget` (36: 36+ while the other team has 0 wins; `null` disables it) |
| `larens` | bid 9 = لارنس: `larensWinsGame` (true: making it wins the whole game at once, قيم), `larensFailPoints` (18 to the opponents), `larensMadePoints` (only used when `larensWinsGame` is false) |
| `bawn` | باون: `bawnOnBid` (7; `null` = off), `bawnAskAtTricks` (6), `bawnWinPoints` (36), `bawnFailPoints` (18) |
| `jokerAsk` | سؤال الجوكر: `allowJokerAsk`, `jokerAskYesBid` (9 = Larens), `jokerAskNoBid` (8) |

### Joker rules of the game

- **Ranking:** red (big) joker › black (small) joker › trump Ace › other trumps › other suits.
- **الجوكر المحترق (burned big joker):** if the red joker is played while the black one has not been played yet this hand (in an earlier trick, or earlier in the same trick), it is burned: no value, cannot win the trick, and the table shows «محترق 🔥» on it. Once the black joker is out, the red one is the strongest card.
- **No joker leads:** a trick can never be started with a joker. A player left with only jokers must lead one; it is void («ملغي») and the next card sets the suit.

The bots know all three (engine `jokerBurns()`, the exact solver, the playout policy and the hand-strength estimates).

### Joker options (inside each preset)

| Option | Meaning |
|---|---|
| `jokerLeadAllowed` | `false` in every preset: a joker can never be led, and the lead options below are ignored. Set it to `true` to bring back joker leads under those options |
| `burnBigJokerBeforeSmall` | `true`: the red joker played before the black one is burned (الجوكر المحترق) |
| `leadAllowedByBid` | which joker the bidding team may **lead** at each bid, e.g. `{ 9: {red:true, black:true}, 8: {red:true, black:false} }` |
| `leadUnlockedWhenTrumpsPlayed` | trump cards that must all be played before anyone may lead a joker: `['A','K','Q','J']`, `'all'`, or `null` (never) |
| `leadUnlockedIfBidderLacks` | e.g. `'A'`: if the bidder didn't hold the trump Ace when trump was chosen, jokers may be led any time |
| `ledJokerCountsAsTrump` | a legally led joker makes the others follow trump |
| `canPlayWhileHoldingLedSuit` | a joker may be played on someone else's trick even when you can follow suit |
| `illegalForcedLead` | `'cancel'`: a joker forced as the last card is void and the next card sets the suit (a joker played next is void too). `'asTrump'`: it is treated as a legal lead |

### Presets

The presets differ only in their joker-lead options, so while `jokerLeadAllowed` is `false` they play the same and the Settings screen hides the picker.

| Preset | Joker lead allowed (only with `jokerLeadAllowed: true`) when… |
|---|---|
| `default` | team bid 9 → either joker; team bid 8 → red only; or trump A, K, Q, J have all been played |
| `strict` | only team bid 8/9 |
| `stricter` | all trump cards have been played, unless team bid 8/9 |
| `relaxed` | trump Ace has been played; or any time if the bidder didn't hold the trump Ace; plus bid 8/9 |

Players pick the preset in the in-game **Settings** screen. The preset descriptions in Settings and the joker text on the Rules screen are generated from the config (`src/ui/rulesText.ts`), so they always match what the engine does. To change what a preset does, edit `JOKER_PRESETS` in `rules.config.ts`. To try a one-off change in code or in a test, use `buildRules(preset, overrides)`:

```ts
buildRules('default', { playToLastCard: false, jokers: { illegalForcedLead: 'asTrump' } });
```

## Reneging and catching (القطع و«أكاشف»)

Like a real table, the game doesn't stop you playing a wrong card.

- **Reneging.** With `renege.allowRenege` (default `true`), any card in your hand can be played even when you hold the led suit. Only the joker rules still block cards. The engine silently records every renege in `state.reneges`, which is hidden: `playerView` strips it and bots never read it.
- **Evidence.** A catch needs proof everyone can see: the player didn't follow suit S in one trick, then played an S card later in the same hand. `renegeEvidence(state)` finds this from the table alone. Because every hand is played to the last card (`playToLastCard`), every renege has proof by the end of the hand.
- **Calling «أكاشف».** During play, anyone can call «أكاشف» on an opponent (action `CATCH`, or the «أكاشف» button: pick the opponent, then the trick). After the last card the hand goes to a short `review` phase where the table can still catch. `END_REVIEW` then scores the hand normally.
- **Penalty.** A correct catch breaks the hand for the reneging team, whether it bid or defended. The catchers get bid × `renegePenaltyMultiplier` (2) and the renegers get 0. A wrong catch does nothing (`wrongCatchPenalty: 'none'`); `'brokenHand'` would break the hand for the caller instead.
- **Bots.** Bots catch only from visible evidence, with chance `botCatchChance` (Hard 100%, Medium 60%, Easy 25%), deciding once per piece of evidence and once more at the review. Easy and Medium occasionally renege by mistake (`botRenegeChance`: Easy 6%, Medium 3% of the cards where they could; Hard 0%).

## Larens, Bawn and the joker question

- **Larens (لارنس, bid 9).** If the bidding team takes all 9 tricks it wins the whole game on the spot (قيم), whatever the score. If it fails, the opponents get 18.
- **Bawn (باون).** On a bid of 7, the moment the bidding team has 6 tricks, play pauses (`bawnAsk` phase) and the bidder is asked «تبي باون؟» (action `BAWN`).
  - **No:** the hand goes on as a normal 7.
  - **Yes:** the team must win every remaining trick. If it does, it gets 36; if it loses one, the hand is broken and the opponents get 18.
  - A «باون» badge shows in the header once it is declared. Hard bots decide by simulating the rest of the hand from what they can see; Easy and Medium say yes when every card they hold is a sure winner.
- **Joker question (سؤال الجوكر).** On their bidding turn, a player holding exactly one joker may ask «عندك الجوكر الثاني؟» (action `JOKER_ASK`, only while 8 and 9 are still legal bids).
  - The answer is automatic and truthful, and is shown on the table under the partner. In Bo 6, "yes" means any partner has it.
  - Yes forces a Larens bid; no forces an 8.
  - Hard bots also use the answer when they imagine the hidden hands.

## Bots

Bots play from `legalPlays`, so they follow whatever `rules.config.ts` says. The only exception is the configured chance of a mistaken renege for Easy and Medium. They read only their own hand plus public information.

| Level | Bidding | Play |
|---|---|---|
| Easy | mostly passes, otherwise a low bid | random legal card |
| Medium | rough trick estimate | simple rules: draw trumps, cash winners, play low behind a winning partner |
| **Hard** (default) | the bid level comes from a calibrated hand-strength estimate (jokers, trump Ace, trump length, side winners, ruffs, what partners and opponents bid); it bids only with at least a 70 % chance. The trump suit, the joker question («عندك الجوكر الثاني؟») and the Bawn answer are decided by **simulation**: the hidden cards are dealt many times and the hand is played out | **Perfect Information Monte Carlo** (`src/bots/pimc.ts`). It remembers every card, who is out of which suit and what the joker question revealed, and weights sampled deals by how well they fit the bids and passes. It averages each candidate card over **200 deals** (about 1 s max). In the endgame (≤ 5 cards each in Bo 4, ≤ 4 in Bo 6) each deal is solved **exactly** with a double-dummy search (`src/bots/dd.ts`); earlier, each deal is played out with a strong policy (`src/bots/policy.ts`) that doesn't overtake a winning partner, leads to partner and through the bidders, and spends a joker it can't lead on someone else's trick while it still can. Near-ties go to the cheaper card. It catches every visible renege and never reneges |

The new Hard bot beat the previous one **117–83** over 200 games ([BOT-BENCHMARK.md](BOT-BENCHMARK.md)). In the app it thinks in a Web Worker, and on the server in worker threads, during the bot's "thinking" pause.

## Architecture

```
kout/src/
  engine/              pure, UI-free, fully unit-tested
    rules.config.ts    ← all rules
    cards.ts           card ids ('S14' = A♠, 'H10', 'XR'/'XB' jokers), deck building, power
    rng.ts             seeded RNG (the seed is kept in GameState, so the engine stays pure)
    game.ts            state machine: createGame, applyAction, legalActions, legalPlays, playerView
  bots/index.ts        chooseBotAction(state, 'easy' | 'medium' | 'hard'); picks only from legalActions
  bots/hard.ts         card counting, void inference, bidding by hand strength, Monte Carlo play
  ui/                  React screens, table, hand, panels, sounds (WebAudio, no files)
  net/                 online client: join/create rooms, reconnect (loaded only when used)
kout/server/           authoritative Colyseus game server (same engine) — see server/README.md
kout/tests/            Vitest suites (tests/server: views, anti-cheat, rooms with real clients)
```

- Seats run **counter-clockwise**: seat `i+1` sits to the right of seat `i`. Dealing, bidding and play all go that way, and so does the dealer rotation. Teams follow `teamLayout`: with the default `'alternate'` the even seats play the odd seats, so in Bo 6 partners alternate and in Bo 4 partners sit opposite.
- **Online:** the server runs the same engine. Clients send `Action`s, the server validates them with `applyAction`, runs the bots and timers, and sends each player only their own rotated view (`server/src/view.ts`). The app rebuilds the rules from `rules.config.ts` and checks a hash to make sure they match the server's.
- An unfinished game is saved in `localStorage` and can be resumed from the home screen. When it resumes, it is re-bound to the current `rules.config.ts`.
