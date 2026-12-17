# Battle Mechanic Spec

Version 2, 2026-12-17. Covers one battle only. The conquest map, recruiting, player data download and screen design are separate.

**Changed from version 1:** the star-rated skills (Power, Contact, Eye, Speed, Stuff, Control, Suppression, Stamina) and the ▲▼ marks are gone. Real stats now set the odds directly. If version 1 is already built, replace its odds, marks, energy and tired-pitcher rules with this version.

Items marked **[default]** were not explicitly decided. They fill gaps so the battle can be built, and can be changed.

## 1. Summary

A battle is a card game between two baseball teams. Every player is a card. In each duel, one side plays a batter and the other plays a pitcher, both face down. The cards flip, the two players' real stats set the odds, and a random roll gives the result. Results score points. The higher score wins.

## 2. Setup

Each side brings 5 batters and 3 pitchers. The attacker challenges a city. The defender owns it.

## 3. Match structure

A match has 2 rounds and 20 duels.

| Half | Batting | Pitching | Duels |
|---|---|---|---|
| Round 1, first half | Attacker | Defender | 5 |
| Round 1, second half | Defender | Attacker | 5 |
| Round 2, first half | Attacker | Defender | 5 |
| Round 2, second half | Defender | Attacker | 5 |

- The attacker bats first. **[default]**
- Each batter bats exactly once per round, in any order the player chooses.
- Any of the 3 pitchers can be used in any duel, including several in a row.
- After 20 duels, the higher score wins. **The defender wins ties.**
- All 20 duels are always played, because a strikeout can lower a score. Scores can go below zero. **[default]**

## 4. Duel sequence

1. The batting side picks an unused batter, face down.
2. The pitching side picks a pitcher, face down.
3. Either side may secretly attach its superpower, if allowed (section 9).
4. Both cards flip. Neither side can change its choice.
5. Superpowers are resolved. If both sides used one, they cancel.
6. The final odds are calculated and shown.
7. The result is rolled, then changed by any after-roll superpower.
8. Points and the rally are updated.
9. The pitcher spends 1 energy.

**Open information:** all cards and stats, remaining energy, which batters are unused this round, and whether each side has spent its superpower.

**Hidden information:** only the current card choice and whether a superpower is attached.

While choosing, a player can preview the odds against each card the opponent could play.

## 5. Cards

Each card shows:

- Name, team, position, and batting or throwing hand
- Overall rating, 1 to 5 stars
- Real AVG and OPS against right-handers and left-handers (for pitchers, what opposing batters hit against them)
- Pitchers: energy
- 5-star players: superpower

### Overall stars

Stars are ranked separately for batters and pitchers. Batters rank by OPS, and pitchers by lowest OPS allowed. The OPS used for ranking is calculated from the player's steadied overall rates (section 6), so a hot small sample doesn't outrank a full season. The card still shows his real AVG and OPS. **[default]**

| Overall | Share of players |
|---|---|
| 5 stars | Top 5% |
| 4 stars | Next 15% |
| 3 stars | Next 30% |
| 2 stars | Next 30% |
| 1 star | Bottom 20% |

Stars are a quick guide to quality and decide who has a superpower. **They never change the odds.**

## 6. Odds from stats

### The nine results

Strikeout (K), walk (BB), hit by pitch (HBP), single (1B), double (2B), triple (3B), home run (HR), groundout (GO), flyout (FO).

### Step 1: prepare each player's rates

Do this once, when player data is built, not during play.

1. Take the player's count of each result, separately against left- and right-handed opponents. Singles are hits minus doubles, triples and home runs.
2. Divide outs that aren't strikeouts between GO and FO, using his groundout-to-flyout ratio. Every plate appearance must land in one of the nine results.
3. Steady small samples, so a few lucky at-bats don't create a superstar **[default]**:
   - Overall rate = (count + 100 x league rate) / (PA + 100)
   - Split rate = (split count + 200 x his overall rate) / (split PA + 200)
4. Each set of nine rates must total 100%.

For pitchers, PA means batters faced. The card shows real AVG and OPS. Only the odds use the steadied rates.

### Step 2: pick the right rates for the duel

- **Batter:** his rates against the pitcher's throwing hand.
- **Pitcher:** his rates against the side the batter is hitting from.
- **League:** the league average for that same pairing, such as left-handed batters against right-handed pitchers. A single league average would count the left/right advantage twice.
- A switch hitter bats from the side opposite the pitcher's throwing hand.

This makes the left/right advantage come entirely from real stats.

### Step 3: combine

For each of the nine results:

    value = batter rate x pitcher rate / league rate

Then:

1. Apply the tired-pitcher adjustment, if any (section 8).
2. Apply any before-roll superpower (section 9).
3. Divide every value by the total, so the odds add up to 100%.
4. Roll once to pick the result.

### Placeholder league rates

Use these for all four pairings until real data is added.

| K | BB | HBP | 1B | 2B | 3B | HR | GO | FO |
|---|---|---|---|---|---|---|---|---|
| 22 | 8 | 1 | 14 | 4.5 | 0.5 | 3 | 24 | 23 |

### Worked example (use as a test)

Made-up players, rates in %:

| | K | BB | HBP | 1B | 2B | 3B | HR | GO | FO |
|---|---|---|---|---|---|---|---|---|---|
| Slugger | 24 | 14 | 1 | 12.5 | 5 | 0.3 | 7 | 15 | 21.2 |
| Ace | 32 | 5.5 | 0.8 | 12 | 3.7 | 0.3 | 2.2 | 23 | 20.5 |
| **Final odds** | **35.4** | **9.7** | **0.8** | **10.9** | **4.2** | **0.2** | **5.2** | **14.6** | **19.1** |

Final odds are rounded, so they may not total exactly 100.

## 7. Scoring and rallies

| Result | Points | Rally |
|---|---|---|
| Home run | +5 | Starts or continues |
| Triple | +4 | Starts or continues |
| Double | +3 | Starts or continues |
| Single | +2 | Starts or continues |
| Walk | +1 | Starts or continues |
| Hit by pitch | +1 | Starts or continues |
| Flyout | 0 | No change |
| Groundout | 0 | Ends |
| Strikeout | -1 | Ends |

- If a rally is already active when a batter reaches base, his team scores **+1 extra**. The result that starts a rally gets no bonus.
- The bonus is always +1, however long the rally lasts.
- A rally ends when the sides switch.

**Example (use as a test):** single (+2), home run (+5 +1), flyout (0), walk (+1 +1), strikeout (-1) = **9 points**.

## 8. Pitcher energy

Energy comes from the average number of batters he faces per appearance. **[default]**

| Batters faced per appearance | Energy | Typical pitcher |
|---|---|---|
| Under 8 | 2 | Reliever |
| 8 to 19.9 | 3 | Long reliever, short starter |
| 20 to 23.9 | 4 | Regular starter |
| 24 or more | 5 | Workhorse |

- Each duel costs 1 energy. Energy carries over between rounds and does not go below 0.
- Each side must cover 10 duels. Two regular starters and a reliever have exactly 10.
- A pitcher with 0 energy can still play, but is **tired**: his K value is multiplied by 0.8, and his BB, HBP and HR values by 1.25. **[default]**

## 9. Superpowers

Only players with an **overall rating of 5 stars** have a superpower. Each gets the one matching his **standout stat**: the stat in which he ranks highest among batters or pitchers. Ties go to the one listed first. **[default]**

| Standout stat | Superpower | Effect for one duel | When |
|---|---|---|---|
| **Batters** | | | |
| High HR rate | Moonshot | Home run value x3 | Before roll |
| Low K rate | Never Miss | A strikeout becomes a single | After roll |
| High BB rate | Free Pass | A groundout or flyout becomes a walk (a strikeout stays a strikeout) | After roll |
| High 2B + 3B rate | Extra Gear | A single becomes a double; a double becomes a triple | After roll |
| **Pitchers** | | | |
| High K rate | Strikeout Pitch | Strikeout value x2 | Before roll |
| Low BB rate | Pinpoint | The batter uses league-average rates | Before odds |
| Low HR rate | Lockdown | A double, triple or home run becomes a single | After roll |
| Most batters faced per appearance | Iron Arm | Regain 3 energy, up to starting energy | Before odds |

- Each side can use **one superpower per match**, however many 5-star players it has.
- It is attached face down with the player's card and revealed at the flip. A superpower can only be used in a duel where its own 5-star player is the card played, so batter superpowers work only when batting and pitcher superpowers only when pitching.
- If both sides use one in the same duel, **both cancel and both are spent**.
- The displayed odds include effects that happen before the roll. After-roll effects are shown as a label.
- A team without a 5-star player has no superpower. **[default]**
- Points and rallies use the final result, after any change.

## 10. First balance check

Simulated with 400,000 matches per test, using made-up stat lines, random card choices and no left/right splits. Treat the results as a starting point.

| Attacker (defender is all league-average) | Attacker wins |
|---|---|
| All league-average | 47% |
| All good players | 63% |
| All elite players | 74% |
| All weak players | 31% |

Two average teams score about 5.5 points each. About 6% of their matches tie.

**Real stats work without exaggeration.** Widening each player's distance from average by 1.5 times raised the elite team from 74% to 86%. Keep a `statExaggeration` setting at 1.0, and raise it only if stars feel too ordinary. It is the power applied to each player's rate divided by the league rate.

**Superpowers need tuning.** Added win chance, with one elite batter and one elite pitcher on an otherwise good team against another good team:

| Superpower | Added win chance |
|---|---|
| Free Pass | +7.0 points |
| Never Miss | +5.6 |
| Moonshot | +2.7 |
| Strikeout Pitch | +1.9 |
| Extra Gear | +0.9 |
| Pinpoint | +0.9 |
| Lockdown | +0.6 |
| Iron Arm | +0.6 |

Powers were used at fixed or random moments. Good timing should help all of them, so retest with the Level 2 opponent before changing them.

**Energy now matters a little.** Starting with 3 energy too few cost about 2 points of win chance.

## 11. Player data needed

For each player, against left-handers and right-handers: PA (or batters faced), K, BB, HBP, hits, 2B, 3B, HR, AVG and OPS. Also overall totals, groundouts, flyouts, batting and throwing hands, and games pitched.

The game file now contains rates based on real stats, not only stars. Check MLB's data terms before publishing it.

## 12. Build notes

- Put the rules in `src/engine` as plain TypeScript, with no screen code.
- Keep every number from sections 5 to 9 in one config file.
- Use a seeded random generator, so any match can be replayed.
- Use made-up players first, stored in the same format as real ones.

### Computer opponent **[default]**

- **Level 1:** plays random legal cards. Use it for testing.
- **Level 2:** estimates the average points for each card against the opponent's likely choices, with some randomness so it can't be predicted. It must never see the human's face-down card.

### Done when

- [ ] Both worked examples pass as tests.
- [ ] Odds always total 100%.
- [ ] Changing a player's stars does not change the odds.
- [ ] Each batter bats exactly once per round.
- [ ] Ties go to the defender.
- [ ] Two superpowers in one duel cancel, and both are spent.
- [ ] The same seed and choices always give the same match.
- [ ] A script simulates 10,000 matches and reports average score, win rates, and the value of each superpower.
- [ ] Level 2 beats Level 1 in clearly more than half of matches with equal teams, across both attacker and defender.
- [ ] A full match can be played in the terminal.

## 13. Still open

- Whether a lineup has a total star limit
- How long pitchers rest between battles
- Final superpower strengths after testing
