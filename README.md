# InstruCalc Pro

Offline instrumentation-engineering calculators for Android (React Native + Expo).
Package `com.instrucalc.pro` · v1.1.0 · no account, no backend, no internet permission.

## What is in the app
- **21 calculators**: 4–20 mA, mA→PV, DP→flow, hydrostatic level, PT100/Pt1000, 5-point calibration, Ohm's law, DC voltage drop, vertical tank, Cv, pressure converter, temperature converter, pressure range & mA, orifice estimator, Reynolds, pipe velocity, open-tank DP, closed-tank dry leg, closed-tank wet leg, as-found/as-left, thermocouple (J K T R S B, CJC).
- Every calculator: labelled inputs, unit chips, validation with clear errors, Calculate / Reset, formula, calculation steps, units, Copy, Share, Save, assumptions & limitations.
- Dashboard: search, categories, favourites, recently used, loop-signal hero. History (auto) + Saved, both persisted with AsyncStorage. Unit converter (8 quantity types), dark/light/system theme, precision setting, About.

## Project layout
```
App.js, index.js            entry + tab/stack shell (BackHandler aware)
src/formulas/               pure maths: core, units, rtd, thermocouple (no UI)
src/calculators/            c01…c21, one module each + index.js registry
src/utils/                  validate.js (InputError, num), format.js
src/storage/ src/context/   AsyncStorage wrapper (never throws) + app state
src/components/ src/screens/ UI
tests/                      node:test suites (no extra dependencies)
```
A calculator is data + a `compute(values)` function; the UI renders any calculator from its `fields` spec. To add one: create `cNN_name.js`, register it in `src/calculators/index.js`.

## Run
```bash
npm install
npx expo install --fix      # aligns package versions to your installed Expo SDK
npx expo start              # scan with Expo Go on Android
```

## Test
```bash
npm test
```
26 tests: all 21 calculators against hand-calculated or published reference values, edge cases (empty/invalid/zero/out-of-range input), unit factors, and NIST ITS-90 / IEC 60751 table anchors (K, J, T, R, S, B emf values; segment continuity; temperature↔emf round-trips).

## Build the APK
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview      # installable .apk (internal distribution)
eas build -p android --profile production   # .aab for Google Play
```
EAS creates and stores the signing keystore for you. Never commit `*.jks`/`*.keystore` or credentials (they are in `.gitignore`).
Local alternative (needs JDK 17 + Android SDK): `npx expo prebuild -p android && cd android && ./gradlew assembleRelease`.
`app.json` blocks the INTERNET permission for release builds. Remove it from `blockedPermissions` only if you make a *development client* build.

## Formula sources, assumptions, limitations
- RTD: Callendar–Van Dusen, IEC 60751 constants (A 3.9083e-3, B −5.775e-7, C −4.183e-12), −200…850 °C. Tolerance classes not applied.
- Thermocouples: NIST ITS-90 polynomial reference functions; inverse solved numerically; out-of-range inputs rejected; Type B inverse from 250 °C (emf non-monotonic below). Cable/tolerance errors not modelled.
- Cv: Cv = Q√(SG/ΔP), Kv = Cv/1.1561. Non-choked, turbulent, non-flashing liquids only; no Fp/FL/Fr corrections. Not an IEC 60534-2-1 sizing.
- Orifice: simplified equation with user-supplied Cd and ε. **Not** an ISO 5167 calculation; the app says so on screen.
- Reynolds regimes: <2300 laminar, 2300–4000 transitional, >4000 turbulent (full circular pipe).
- Voltage drop: resistive only; copper 0.017241 / aluminium 0.028264 Ω·mm²/m at 20 °C, temperature-corrected.
- Level (hydrostatic, DP): uniform density, standard gravity default 9.80665 m/s².
The app does not claim compliance with any standard.

## Status / not yet done
- Formulas and calculator logic are tested (above). The React Native UI has **not** been run on a device or emulator, and no APK has been built, in the environment this was generated in. Run the steps above, then test on a real phone: soft-keyboard behaviour with edge-to-edge, small screens, TalkBack, and history persistence after force-close.
- If you already have an InstruCalc Pro repository, copy this into a separate branch and merge to `main` only after testing.

## Build from a phone (Termux + GitHub Actions, no PC)
1. Termux: `pkg install git nodejs unzip gh`, then `termux-setup-storage`.
2. `unzip ~/storage/downloads/instrucalc-pro-source.zip && cd instrucalc`
3. `gh auth login` (GitHub.com, HTTPS, browser/token), create an empty repo, then:
   `git init -b main && git add . && git commit -m "InstruCalc Pro" && git remote add origin <repo-url> && git push -u origin main`
4. GitHub → Actions → "Build Android APK" (runs on push; or Run workflow). When green, download the `InstruCalc-Pro-apk` artifact, unzip, install the .apk (allow "install unknown apps").
The CI APK is signed with Expo's default debug key: fine for personal installs, not for Google Play (use the EAS production profile for that).

## Calibration Report (v1.2.0)
Home → **Calibration Report** (also under Categories → Calibration).
- Enter technician, engineer, plant, tag, range (LRV/URV + unit), model/serial, test equipment, dates (DD/MM/YYYY; due-date chips +6 m / +1 y / +2 y). Section, service, equipment and tolerance are optional.
- **Transmitter**: fixed 0/25/50/75/100 % points, standard values pre-filled. **Pressure gauge**: any number of points (add/remove, or generate 5/6/11 even points).
- Standard, Before and After columns each have their own unit (range unit, mA 4–20/0–20, V 1–5/0–10, % span, other pressure units). Errors are always in % of span.
- Live error analysis: zero / span / linearity / combined / none, with direction and trim advice. Pattern threshold = 50 % of tolerance (0.25 % default if none entered).
- **Create PDF + Excel report** builds both files on the phone (offline); then *Save both to a folder* or share either file. The draft auto-saves; the *New report* button keeps technician/engineer/plant/test equipment.
- The 5-point test values also appear in the **5-Point Calibration** and **As-Found / As-Left** calculators once LRV/URV are entered.
- Excel is written by a small built-in writer (`src/report/xlsx.js`), no extra library. Hysteresis (up/down runs) is not assessed.
