# Цикл — training log PWA

Mobile web app for logging weights and reps against the training plan from `cycle14.xlsm`
(sheet "1 в день"). UI in Ukrainian. Works offline; install on iPhone via Safari → Share → Add to Home Screen.

- `plan.json` — plan extracted from the spreadsheet: `python3 -I tools/extract.py cycle14.xlsm > plan.json`
- `calc.js` — tonnage, КПШ, average weight, ОІ, Funtikov/Bondarenko intensity and session time, ported from the sheet formulas
- `node calc.test.mjs` — checks the formulas against the values Excel computed

Plan dates are shifted to the cycle start date chosen in the app ("Початок циклу"), keeping their spacing.

Logged sets are stored in the browser's localStorage on the device; use "Зберегти копію" to back them up.
