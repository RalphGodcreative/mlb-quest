# MLB conquest card game

- Game rules: BATTLE_SPEC.md (one battle), CONQUEST_SPEC.md (campaign). Tech rules: TECH_SPEC.md. Screen design: SCREEN_SPEC.md.
  Read the relevant sections before changing code.
- The game is built (TECH_SPEC section 11). Work on one improvement or feature at a time.
  Show a plan first, and stop for review when it is done.
- Firebase comes later, after the improvements, with its own plan.
- If a spec is unclear or contradictory, ask. Don't guess.
- If we change a rule, update the spec in the same commit.
- Keep src/engine free of UI code. Put tunable numbers in config.ts.
- Run the tests and type check before saying a change is done.
- Never commit players.json.
