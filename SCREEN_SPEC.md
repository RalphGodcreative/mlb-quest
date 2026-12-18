# Screen Spec

Version 1, 2026-12-17. How the game looks. Rules are in `BATTLE_SPEC.md`, tech rules in `TECH_SPEC.md` (section 8 applies to every screen).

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
