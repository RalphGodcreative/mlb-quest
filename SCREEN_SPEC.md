# Screen Spec

Version 4, 2026-12-24. How the game looks. Rules are in `BATTLE_SPEC.md` and `CONQUEST_SPEC.md`, tech rules in `TECH_SPEC.md` (section 8 applies to every screen).

**Rally shown as an on-fire streak (2026-12-24):** the rally moved from a token on first base to a streak in the scoreboard (section 2.1).

**Changed from version 3:** the battle screens (sections 2 to 4) are now the **Diamond Board**: a card game played on a baseball field, from design "C · Diamond Board" on the battle options canvas (https://claude.ai/artifact/NsfdzRNeoFa9zqxtbcYSeY, private). The other screens keep the Broadcast look.

**Changed from version 2:** the campaign map (section 6) is now an illustrated map with a landmark for each city.

Chosen design: **C · Broadcast**, from the style options canvas (https://claude.ai/artifact/2vz21HVBg27TryrR4NsLbb, private), for every screen except the battle. The battle screens use the Diamond Board (sections 2 to 4), with the same tokens.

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

- **Fonts:** Bebas Neue for names, scores and big words; Barlow for body text and numbers; Barlow Condensed for section labels. The battle's LED scoreboard, result board and card positions use Bungee.
- **Shapes:** 4 px corners, 1 px borders, an 8 px colored left edge on player rows (yellow = selected or at bat, navy = others).
- **Icons:** none needed so far. If added: inline stroke SVG, never emoji.

## 2. Battle screen: picking a card

The Diamond Board: a dark field-green page (`#14241A`), the field as the game board, and your hand of cards in the bottom bar. Top to bottom, on a 360–430 px wide phone:

1. **LED scoreboard** (near-black `#0B0D10`, sticky): your team and score on the left in yellow, the computer's on the right in light red, both as two-digit LED numbers in **Bungee**. In the middle: "▲ ROUND 1" (▲ when you bat, ▼ when you pitch), five duel dots (done, now, to come) and "DUEL 2/5". The middle has an `aria-label` like "R1 · DUEL 2/5, you bat".
   - **On-fire streak:** while a rally is on, a glowing red-orange strip under the scores: a flickering flame, **"ON FIRE"**, whose rally it is ("YOUR RALLY" or "CPU RALLY", the computer's strip a darker rust) with the streak ("×3": on-base results in a row this half; a flyout keeps it, it does not add), and "+1 IF ON BASE". The count pops when it grows. It is gone when no rally is on. The streak is display only: the bonus is always +1 (BATTLE_SPEC section 7).
   - Below: your superpower status and the computer's.
2. **Bullpen** (navy): the computer's cards for this duel (pitchers when you bat, its unused batters when you pitch) as chips in one row, scrolling sideways when there are more than fit. Each chip: name, role or position, hand, stars, energy bars for pitchers (`aria-label` "Energy 3 of 4"), and the superpower for 5-star players. A "● CHOOSING" label while the computer picks.
   - Once you select a card, each chip shows the **odds preview**: the expected points as a big LED number, and "+Power 1.71" when your superpower can be attached. The best matchup for you (highest when you bat, lowest when you pitch) gets a yellow edge **and** a "BEST" tag. A line above says whose points they are ("lower is better" when you pitch). Tired pitchers get a "Tired" tag.
3. **The field:** an SVG baseball field (grass stripes, dirt diamond, bases, foul lines, outfield wall). The batter's card sits on **home plate**, the pitcher's on the **mound**:
   - Your selected card, face up with a yellow edge: who and role ("YOU · BATS"), name, stars, role line, and AVG/OPS against left and right. With nothing selected, a dashed "Pick a card" slot.
   - The computer's spot holds a face-down card (navy stripes, a yellow "?", "Choosing").
   - When you bat, your card is on the plate and theirs on the mound; when you pitch, the other way round.
   - The field shows no rally and no base runners: the game has none. The rally is the scoreboard's on-fire streak.
   - The two spots are labelled "Home plate" and "The mound" for screen readers.
4. **Bottom bar** (fixed, near-black), so your cards and the button never scroll away:
   - **Your hand:** one card per card you can play (batters not yet used this round, or your pitchers), as real buttons in a row. A card shows position or role, stars, name, hand, energy for pitchers, and the superpower for 5-star players. The selected card lifts and gets a yellow edge.
   - The "Attach <superpower>" checkbox, only when allowed for the selected card.
   - The red **PLAY FACE DOWN** button ("Pick a card" and disabled until a card is selected).

## 3. Battle screen: flip and result

1. LED scoreboard, with the updated score. Under it the heading "Duel 2 · flip".
2. **The field**, with both cards face up: the batter (yellow edge) on the plate and the pitcher (navy edge) on the mound, each showing the split for this matchup and any superpower used ("◆ FREE PASS USED", or "Both superpowers cancel"). A tired pitcher shows "Tired".
   - **The ball's flight** is drawn as a dashed line from the plate to a fixed landing spot for the final result, with a ball and a result label ("2B") where it lands:

     | Result | Landing spot |
     |---|---|
     | Groundout | On the ground, to the left side of the infield |
     | Flyout | Shallow left field, caught |
     | Single | Drops in front of the right-center outfield |
     | Double | The right-center gap |
     | Triple | The right-field corner |
     | Home run | Over the wall |
     | Strikeout, walk, hit by pitch | No flight |

   - The field's `aria-label` says the result in words ("Double: the ball lands in the gap"). The scoreboard's on-fire streak shows the rally *after* this duel.
3. **LED result board:** the chain when a superpower changed the result ("Groundout → Free Pass →"), the final result in big yellow LED letters, the breakdown ("Walk +1 · rally +1 · rally goes on"), and the points ("+2 FOR YOU").
4. **Final odds:** all nine results as bars with percentages. The rolled result is tagged **ROLLED** and the final result **RESULT** in words, never by color alone.
5. **NEXT DUEL** button in the bottom bar.

## 4. Motion

- Bullpen chips and your hand slide in about 12–20 px with a fade, one after another. The selected card lifts 8 px.
- The on-fire flame flickers; the strip slides in when a rally starts, and its count pops when it grows.
- At the flip, the card that was face down **turns over** (a 3D turn of about 0.5 s); your own card just fades in. Then the ball's flight draws itself, the landing mark appears, and the result board rises in.
- With reduced motion turned on, everything appears in place with a short fade only: no turn, no flight drawing, no lift, no flicker (TECH_SPEC section 8).

## 5. Other screens (built in step 5, same look)

- **Match setup:** navy title bar, then:
  - Your side: two tiles, Attacker ("Bats first") and Defender ("Wins ties").
  - Computer level: two tiles, Level 1 · random and Level 2 · smart (the default).
  - Your team and the computer's team: two drop-downs with team codes.
  - Your lineup: the team's batters, then its pitchers, sorted by stars. The default is the 5 batters and 3 pitchers with the most stars. Tapping a row adds it or takes it out. Once a list is full, the other rows are disabled. A "Most stars" link puts the default back.
  - A one-line rules summary, the data label (season and fetch date) and the "Not affiliated with MLB" notice.
  - The red **PLAY BALL** button, which only works with exactly 5 batters and 3 pitchers. The computer always uses its team's default lineup.
- **Pitching turn:** the same layout as section 2. The scoreboard shows ▼, the bullpen shows the computer's batters still to bat this round, your card goes on the mound, and your hand shows your pitchers with their energy. The odds preview shows *their* expected points, labeled "lower is better".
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
- **Battle:** the battle screens from sections 2 and 3. The scoreboard shows your home city code and the city you attack. The final score's button says **CONTINUE**.
- **After the battle:** a navy bar with "<City> taken" or "<City> holds", then lines for coins ("+15 coins: win 10, margin +5" or "−5 coins"), and "N computer cities got stronger". If pitchers are free (CONQUEST_SPEC section 8), a **Free recruits** list with a **TAKE** button on each row. **CONTINUE** goes to the map, or to the victory screen after the 20th city.
- **Market:** players sorted by stars, then name, each row with its price and a **BUY** button. BUY is disabled when you can't afford him or the roster is full, and the row says why.
- **Roster:** your players, batters then pitchers, sorted by stars, each with a **RELEASE** button. It is disabled when releasing would leave fewer than 5 batters or 3 pitchers.
- **Victory:** "All 20 cities are yours" in big yellow letters, the number of battles played and coins left, and a **NEW CAMPAIGN** button to the start menu.
