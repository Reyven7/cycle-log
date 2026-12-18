# Цикл — training log PWA

Mobile web app for logging weights and reps against the training plan from `cycle14.xlsm`
(sheet "1 в день"). UI in Ukrainian. Works offline; install on iPhone via Safari → Share → Add to Home Screen.

- `plan.json` — plan extracted from the spreadsheet: `python3 -I tools/extract.py cycle14.xlsm > plan.json`
- `calc.js` — tonnage, КПШ, average weight, ОІ, Funtikov/Bondarenko intensity and session time, ported from the sheet formulas
- `node calc.test.mjs` — checks the formulas against the values Excel computed

Settings on the home screen: cycle start date (plan dates shift, keeping their spacing) and 1RMs of the
base lifts (squat, bench, deadlift). Every exercise's 1RM is base 1RM × the ratio from the sheet
(`base`/`rel` in `plan.json`, includes the per-microcycle growth), and planned weights are %1RM rounded like the sheet.

Logged sets and settings are stored in the browser's localStorage on the device; "Зберегти копію" exports them as one JSON file.
