# Screen Spec

Version 3, 2026-12-21. How the game looks. Rules are in `BATTLE_SPEC.md` and `CONQUEST_SPEC.md`, tech rules in `TECH_SPEC.md` (section 8 applies to every screen).

**Changed from version 2:** the campaign map (section 6) is now an illustrated map with a landmark for each city.

Chosen design: **C · Broadcast**, from the style options canvas (https://claude.ai/artifact/2vz21HVBg27TryrR4NsLbb, private). Its two screens, "pick a card" and "flip & result", are the reference for everything below.

## 1. Look

Like a TV score display: a navy score bar on top, white panels on an off-white ground, yellow and red accents.

| Token | Value | Use |
|---|---|---|
| `navy` | `#0B1F3A` | Score bar, selected outlines, primary bars, result panel |
| `navy-2` | `#1C3558` | Opponent score cell |
| `yellow` | `#FFC83D` | Round box, selected batter edge, superpower tag text, result word |
| `red` | `#D7263D` | Main button, rally tag, final-result bar |
| `red-text` | `#B0182C` | Red text on white (passes 4.5:1) |
| `ground` | `#F7F7F5` | Page background |
| `panel` | `#FFFFFF` | Cards and panels |
| `line` | `#DADDE2` | Borders |
| `ink` | `#0E1116` | Text |
| `muted` | `#5A6472` | Labels and secondary text (passes 4.5:1 on white) |

- **Fonts:** Bebas Neue for names, scores and big words; Barlow for body text and numbers; Barlow Condensed for section labels.
- **Shapes:** 4 px corners, 1 px borders, an 8 px colored left edge on player rows (yellow = selected or at bat, navy = others).
- **Icons:** none needed so far. If added: inline stroke SVG, never emoji.

## 2. Battle screen: picking a card

Top to bottom, on a 360–430 px wide phone:

1. **Score bar** (navy): your team and score on white, the opponent's on navy, and a yellow box with the round and duel ("▲ R1 · DUEL 2/5"; ▲ when you bat, ▼ when you pitch). Below it, tags: rally ("RALLY ON · +1 IF ON BASE", only when on), your superpower status and the computer's.
2. **Opponent strip:** the computer's cards for this duel (pitchers when you bat, its unused batters when you pitch), each with name, role, hand and superpower. Pitchers also show energy as 4–5 small bars, with an `aria-label` like "Energy 3 of 4". A "● CHOOSING" label while the computer picks.
3. **Your lineup list:** one row per card you can play (batters not yet used this round, or your pitchers). A row shows name, position or role, hand, stars, and AVG/OPS against left and right (pitchers: energy).
   - Tapping a row selects it. The selected row grows to show the **odds preview**: expected points against each opponent card, as a bar plus the number, and a "+POWER" column when your superpower can be attached.
   - Rows are real buttons (keyboard and screen readers), at least 52 px tall.
4. **Action bar** (fixed at the bottom): an "Attach <superpower>" checkbox, shown only when allowed for the selected card, and the red **PLAY FACE DOWN** button.

## 3. Battle screen: flip and result

1. Score bar, with the updated score.
2. **The matchup:** two rows that slide in, the batter (yellow edge) and the pitcher (navy edge), each with any superpower used ("FREE PASS USED", or "Both superpowers cancel").
3. **Final odds:** all nine results as a list of bars with percentages. The rolled result is tagged **ROLLED** and the final result **RESULT** in words, never by color alone.
4. **Result panel** (navy): the chain when a superpower changed it ("Groundout → Free Pass →"), the final result in big yellow letters, the points ("+2"), and the breakdown ("Walk +1 · rally +1 · rally goes on").
5. **NEXT DUEL** button.

## 4. Motion

- Rows slide in about 24 px with a fade, over 0.4–0.7 s, one after another. No 3D card flip.
- With reduced motion turned on, everything appears in place with a short fade only (TECH_SPEC section 8).

## 5. Other screens (built in step 5, same look)

- **Match setup:** navy title bar, then:
  - Your side: two tiles, Attacker ("Bats first") and Defender ("Wins ties").
  - Computer level: two tiles, Level 1 · random and Level 2 · smart (the default).
  - Your team and the computer's team: two drop-downs with team codes.
  - Your lineup: the team's batters, then its pitchers, sorted by stars. The default is the 5 batters and 3 pitchers with the most stars. Tapping a row adds it or takes it out. Once a list is full, the other rows are disabled. A "Most stars" link puts the default back.
  - A one-line rules summary, the data label (season and fetch date) and the "Not affiliated with MLB" notice.
  - The red **PLAY BALL** button, which only works with exactly 5 batters and 3 pitchers. The computer always uses its team's default lineup.
- **Pitching turn:** the same layout as section 2. The score bar shows ▼, the strip shows the computer's batters still to bat this round, and the list shows your pitchers with their energy. The odds preview shows *their* expected points, labeled "lower is better".
- **Final score:** a navy bar with the winner in big yellow letters ("You win" or "Computer wins"), plus "Tied score: the defender wins ties." when the scores are tied. Below it:
  - A line score: each side's points in R1 and R2, and the total. The winner's row has a yellow edge.
  - The duel-by-duel list: number, who batted, batter v pitcher, result in words, and points. Your duels have a yellow edge.
  - The red **PLAY AGAIN** button, which goes back to setup with the last choices kept.
- **Odds preview number:** always the batting side's expected points, after any after-roll superpower.
- **Order of choices:** you play face down first, then the computer chooses from its limited view, so its choice never depends on yours. Reloading the page ends the match (no saved games yet).

## 6. Start menu and campaign screens (step 6, same look)

Every campaign screen has the navy title bar. The market and roster bars show **coins**, **cities owned** ("7/20") and **roster** ("15/26"); the map's bar shows the same facts its own way.

- **Start menu:** the title, then two tiles: **Campaign** ("Take all 20 cities") and **Quick match** ("One battle, any two teams"). With the sample players, the Campaign tile is disabled and says "Needs real MLB data". The data label and "Not affiliated" notice at the bottom. The quick match setup gets a "Menu" link in its title bar.
- **Campaign setup:** computer level (the same two tiles as the match setup), your starting city (a drop-down grouped by region), a one-line rules summary, and the red **START CAMPAIGN** button.
- **Map:** design "A2 · Landmarks" from the map options canvas (https://claude.ai/artifact/1618nbxRbuKP9GdVHFngyL, private).
  - Title bar: "5 of 20 cities" under the title, and two tiles, **Market** with your coins and **Roster** with its size.
  - An illustrated SVG map: the country's coastline (no state outlines), sea, mountains, lakes and trees. The art has its own colors; everything that carries meaning uses the tokens in section 1.
  - Each city is a round badge with a drawing of its landmark, and its code below. Your cities are ringed yellow, cities you can attack red, and other computer cities navy and dimmed. Owner is also in each city's label ("Denver, computer, can attack"), never color alone.
  - Borders are white lines, yellow between two of your cities. The picked city gets a white ring, and a red dashed line from each of your cities next to it.
  - Tapping a red city picks it; tapping it again clears the choice.
  - **Banner** below the map: the picked city's name, region, your cities next to it (two names, then "+1"), and its landmark drawn large. Arrows on both sides step through the cities in reach. With no city picked it says "5 in reach" and "Tap a red city".
  - Below the banner: the city's best batter and pitcher with their stars, and its lineup's average stars.
  - The red **ATTACK <CITY>** button, disabled until a city is picked. It stays at the bottom of the screen while a short phone scrolls.
  - A **Quit campaign** link that asks a second tap ("Tap again to quit") before going to the start menu.
- **Attack lineup:** the city's 5 batters and 3 pitchers as a strip (the opponent strip from section 2), then your roster as the match setup's lineup list, with "Most stars". **PLAY BALL** starts the battle; a "Map" link goes back.
- **Battle:** the battle screens from sections 2 and 3. The score bar shows your home city code and the city you attack. The final score's button says **CONTINUE**.
- **After the battle:** a navy bar with "<City> taken" or "<City> holds", then lines for coins ("+15 coins: win 10, margin +5" or "−5 coins"), and "N computer cities got stronger". If pitchers are free (CONQUEST_SPEC section 8), a **Free recruits** list with a **TAKE** button on each row. **CONTINUE** goes to the map, or to the victory screen after the 20th city.
- **Market:** players sorted by stars, then name, each row with its price and a **BUY** button. BUY is disabled when you can't afford him or the roster is full, and the row says why.
- **Roster:** your players, batters then pitchers, sorted by stars, each with a **RELEASE** button. It is disabled when releasing would leave fewer than 5 batters or 3 pitchers.
- **Victory:** "All 20 cities are yours" in big yellow letters, the number of battles played and coins left, and a **NEW CAMPAIGN** button to the start menu.
