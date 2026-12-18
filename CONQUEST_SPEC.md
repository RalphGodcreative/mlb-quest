# Conquest Spec

Version 1, 2026-12-18. Covers the campaign: the map, attacking cities, coins and recruiting. One battle follows `BATTLE_SPEC.md`. How it's built follows `TECH_SPEC.md`.

Items marked **[default]** were not explicitly decided. They fill gaps so the campaign can be built, and can be changed. Every number goes in `config.ts`.

## 1. Summary

The map has 20 US cities. You start owning one and its team. Attack a neighboring city and win the battle to take it. Wins earn coins. Spend coins on players from the cities you have taken. Computer cities also get stronger with every battle you play. Take all 20 cities to win.

## 2. Cities and regions

There are 5 regions of 4 cities each. Each region has a **player pool**: every player whose MLB team is in that region. A city's team is built from its region's pool, not from one real MLB team. All 30 MLB teams' players are in play.

| Region | Cities | MLB teams in the pool |
|---|---|---|
| Northeast | Boston, New York, Philadelphia, Washington | BOS, NYY, NYM, PHI, WSH, BAL, PIT, TOR |
| South | Atlanta, Miami, Houston, Dallas | ATL, MIA, TB, HOU, TEX |
| Great Lakes | Chicago, Detroit, Cleveland, Milwaukee | CHC, CWS, DET, CLE, MIL, CIN |
| Heartland | Minneapolis, St. Louis, Kansas City, Denver | MIN, STL, KC, COL |
| West | Seattle, San Francisco, Los Angeles, Phoenix | SEA, SF, ATH, LAD, LAA, SD, AZ |

**[default]** for which 20 cities and which region each team belongs to. Teams without a map city (for example TB, TOR, CIN, SD) still add their players to their region's pool.

### Neighbors

You can attack a city only if it borders a city you own. Borders **[default]**:

| City | Borders |
|---|---|
| Seattle | San Francisco, Denver, Minneapolis |
| San Francisco | Seattle, Los Angeles, Denver |
| Los Angeles | San Francisco, Phoenix |
| Phoenix | Los Angeles, Denver, Dallas |
| Denver | Seattle, San Francisco, Phoenix, Minneapolis, Kansas City, Dallas |
| Minneapolis | Seattle, Denver, Kansas City, Milwaukee |
| Kansas City | Denver, Minneapolis, St. Louis, Dallas |
| Dallas | Phoenix, Denver, Kansas City, Houston |
| Houston | Dallas, Atlanta |
| St. Louis | Kansas City, Chicago, Atlanta |
| Milwaukee | Minneapolis, Chicago |
| Chicago | Milwaukee, St. Louis, Detroit |
| Detroit | Chicago, Cleveland |
| Cleveland | Detroit, Philadelphia, Washington |
| Atlanta | Houston, St. Louis, Miami, Washington |
| Miami | Atlanta |
| Washington | Atlanta, Cleveland, Philadelphia |
| Philadelphia | Washington, Cleveland, New York |
| New York | Philadelphia, Boston |
| Boston | New York |

Every border goes both ways, and every city can be reached from every other.

## 3. Building the city teams

At the start of a campaign, each region's pool is dealt to 5 seats: its 4 cities and the region's **reserve** (section 9). It uses the campaign's seed:

1. Sort the region's batters by stars, best first; break ties by the seeded generator.
2. Deal them to the 5 seats in snake order (1-2-3-4-5-5-4-3-2-1 ...) until each city has **8 batters**. **[default]**
3. Do the same for pitchers until each city has **5 pitchers**. **[default]**
4. Players left over also go to the reserve.

Snake order keeps the cities in a region roughly equal, and gives the reserve about one city's share of the best players. No player is in two places.

The campaign needs real player data. If the game is using the sample players (TECH_SPEC section 5), the regions can't fill their cities, so the campaign can't be started and the start menu says why. **[default]**

## 4. Starting a campaign

1. Choose the computer's level (as in the battle setup).
2. Choose your starting city from all 20. You own it, and its 13 players become your roster.
3. You start with **0 coins**. **[default]**

Computer cities never attack. **[default]** Their teams change only by growing (section 9).

## 5. Attacking a city

1. On the map, tap a city that borders one you own.
2. Choose your lineup: 5 batters and 3 pitchers from your roster, the same way as the battle setup screen. The default is your 5 batters and 3 pitchers with the most stars.
3. Play the battle. **You are the attacker. The city is the defender**, using its default lineup. The defender wins ties (BATTLE_SPEC section 3).
4. Pitchers start every battle with full energy. Nothing carries over from one battle to the next. **[default]**

### Winning

- You own the city.
- You earn coins (section 6).
- Its players join the **market** (section 7), except any you recruit for free right away (section 8).

### Losing

- You lose **5 coins**, but never go below 0. **[default]**
- Computer cities still grow (section 9), so losing makes the rest of the campaign harder.
- You can attack the same city, or any other, right away.

## 6. Coins

| Event | Coins **[default]** |
|---|---|
| Win a battle | 10 |
| Margin bonus | +1 for each point you win by, up to +10 |
| Lose a battle | −5 (not below 0) |

## 7. The market

The market holds every player from cities you own who is not on your roster. You can buy from it on the map screen at any time.

| Stars | Price **[default]** |
|---|---|
| 1 | 5 |
| 2 | 10 |
| 3 | 20 |
| 4 | 35 |
| 5 | 60 |

A bought player joins your roster and leaves the market.

## 8. Free recruit after a home run

If you **win** a battle, every one of the city's pitchers who **gave up a home run to one of your batters** in that battle can be recruited for free.

- Right after the win, a screen lists these pitchers. You can take any or all of them for 0 coins.
- A pitcher you don't take goes to the market at the normal price. **[default]**
- After a loss, nobody is free, even if a pitcher gave up a home run.

## 9. Computer cities grow

After **every battle you play, won or lost**, each computer city takes one **growth step**:

1. The city finds its weakest player of the step's kind. Odd steps (1st, 3rd ...) are batters, even steps are pitchers. **[default]**
2. It finds the best player of the same kind in its region's reserve.
3. If the reserve player is better, they swap: the reserve player joins the city, and the weaker player goes to the reserve. Otherwise nothing happens.

"Better" and "weaker" compare stars first, then OPS. OPS is calculated from the player's saved rates against left- and right-handed opponents, weighted by plate appearances. Higher OPS is better for a batter, and lower OPS allowed is better for a pitcher. If both are equal, the player listed first in the player file is better. **[default]**

- Cities in a region take their steps in map table order (section 2). **[default]**
- The city you just attacked grows too, if you lost.
- The step count is the number of battles you have played.
- A city's team size never changes.
- Reserve players can't be bought. When you take a city, the reserve doesn't change.
- A city stops growing once its region's reserve has no one better.

## 10. Roster

- Your roster can hold at most **26 players**. **[default]**
- You can release a player at any time. He goes to the market. You get no coins back. **[default]**
- Your roster must always have at least 5 batters and 3 pitchers. You can't release a player if it would break this.
- To buy or recruit with a full roster, release someone first.

## 11. Winning the campaign

You win when you own all 20 cities. There is no way to lose the campaign: you can always attack again.

## 12. Screens (outline)

Details go into `SCREEN_SPEC.md` once these rules are approved.

- **Start menu:** Campaign or Quick match (the single battle from step 5).
- **Campaign setup:** computer level, starting city.
- **Map:** SVG map of the 20 cities and their borders, colored by owner, with your coins and roster count. Cities you can attack are highlighted. Buttons for Market and Roster.
- **Attack:** the battle setup screen's lineup picker, then the existing battle screens.
- **After the battle:** win or loss, coins earned or lost, then the free recruit list if any. A short note says how many computer cities just got stronger.
- **Market** and **Roster:** lists sorted by stars, with buy and release.
- **Victory:** shown after the 20th city.

## 13. Game state

The campaign is one plain, versioned object, following TECH_SPEC section 4: the seed and generator state, the computer level, who owns each city, each city's players, each region's reserve, your roster, the market, your coins, the number of battles played, and the battle in progress, if any. Engine code goes in `src/engine/campaign.ts`, with no UI code.

## 14. Not in this version

- **Saving.** A campaign is not saved. Refreshing or closing the page loses it. Saving comes with Firebase (TECH_SPEC step 7).
