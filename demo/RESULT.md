# Real cost of each agent: result and changes

**🟠 1 waiting on you** · 3 of 6 done

## What it does now

Claude calls are recorded in the same ledger as Gemini calls, with their real price.

- The ledger shows who made each call and what it cost.
- Two calls that used to skip the ledger are now counted.

How to try it: open the cost page and send one message. Its price appears within a minute.

## Decisions

| # | Decision | Can change later |
|---|---|---|
| D1 | One ledger for every model | No |
| D2 | Show yen, not tokens | Yes |

## Changes

- **M2** · Claude calls now reserve and record their cost
- **M1** · Found 7 places that call a model; 2 were not counted

## Still open

- Merge the change so Claude counts toward the ¥5,000 cap
- Add the weekly cost line to the Monday summary
