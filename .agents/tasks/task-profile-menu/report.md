# Profile menu: final report (forma-v155)

## Structure
Profile menu: summary (name, goal in words, kcal; kcal only with Health on) plus six rows in order:
1. My data and goal (Mis datos y objetivo), Health only
2. Modules (Módulos)
3. Reminders (Recordatorios)
4. Customize Today (Personalizar Hoy), Health only
5. Backup and data (Respaldo y datos)
6. Appearance and language (Apariencia e idioma)

Health off: 4 rows, no kcal in the summary. A gated subscreen requested while Health is off falls back to the menu.

## What moved where
- Body data, goal, activity, calories result, kcal adjustment (`#kadj`, `adjsave`), minicut (`mini`), body fat (`p.bf`), weekly adjustment (`wauto`): My data and goal. Body fat, minicut, kcal adjustment and weekly adjustment sit in the closed "Advanced" details. The formula breakdown (`.how`, glossary buttons) sits in the closed "How is it calculated?" details.
- Weekly plan card (`wkcard`): Health > Stats (`V.stats()`), not in Profile.
- Meal plan editor and auto-add (`mpAutoUi`: `mpauto`, `mpday`, `mpsave`): the Plan popup (`#mpp`, Plan button in Log meal). `mpCard`, `mpadd` and `mpdel` handlers removed; `case 'mpdel'` kept for old undo history.
- Modules switches, Reminders switches (`tvSwitches`, `remSwitches`), Customize Today (`fsProfile`): their own subscreens.
- Backup, export/import, share, reset, undo, support (`bkBanner`, `bkev`, `bkpl`, `imp`, `exp`, `bksh`, `reset`, `udo`, `supgo`): Backup and data.
- Language buttons and theme: Appearance and language. Removed from the header (`.hd`, `.lgw` and their CSS deleted). Onboarding keeps its own language and theme controls.
- Install chip: none exists in index.html, so nothing to move.

## Back
Opening a row sets `pfSub`, runs `navPush()` and renders. `pfSub` is part of `navCur()` (`pf`), so system Back fires popstate and restores the menu. The on-screen Back button (`pfback`) calls `history.back()` when the entry exists, otherwise resets to the menu. Modals use `histPush`/`hd`: with a modal open, Back closes the modal first and the subscreen stays; a second Back returns to the menu.

## Tab switch
`goSection` resets `pfSub` to the menu, so returning to Profile always shows the menu.

## Cut text (en / es), numbers checked
- en: "The target is the higher of body weight × 24 kcal and maintenance minus a weekly limit, and never above maintenance. The limit is 1% of your body weight per week." plus "For you: 1,839 kcal, at most −770 kcal/day".
- es: "El objetivo es el mayor entre peso corporal × 24 kcal y el mantenimiento menos un límite semanal, y nunca supera el mantenimiento. El límite es el 1 % de tu peso corporal por semana." plus "Para ti: ...".
- Minicut: floor 1,500 kcal men, 1,200 women; maintenance minus 1,000.
- Check (70 kg, maintenance 2609): cap = 70 × 0.01 × 7700 / 7 = 770, target 2609 − 770 = 1839 (the old "× 24" alone would give 1680). `cutNote` reads `calc()` output, and `cutTarget`/`calc` logic is unchanged.

## Tests
- New: `tools/profile-menu.test.mjs` (24 checks): state before `let S=`, header/Appearance/onboarding controls, six rows in order, Health off, closed details, moved data-a/ids list, CSS sizes, real vm boot of every subscreen with Back button and popstate, tab switch, wkcard in Stats, Plan popup UI and handlers, cut note numbers (1,839 / −770), es strings, no emoji or em dash, modal-first Back, new user boot. Confirmed it fails when the 1% sentence is removed.
- Adapted: food-icons, modules, alerts-icons, mobile-copy.
- Full suite: 67 test files pass, contrast PASS, `css-cascade-report --verify` OK, `node --check` on both inline scripts and sw.js OK.

## Boot verification (vm + fake DOM, no Chrome)
Sessions new user, all modules, Health off, only Finance, only Planner, in en and es: boot with no errors, each of six subscreens opened and left via simulated popstate returned to the menu. Modal (`#rsdl`-style) Back order verified. Temp scripts removed.

## Version
sw.js `forma-v155`; BUILD_VER forma-v155 in index.html and gymapp.html. `const buildMsg=` untouched.

## Residual risks
- DOM is a stub: no layout, focus or scroll checks.
- `pfback` relies on history entry state; a page reload inside a subscreen restores via the history state only.
- Real `#rsdl` was simulated by a stub modal, not the true element.

## Review on mobile (360 and 390 px, light and dark)
- Menu rows 48 px, Back button 44 px, summary wrapping with long names.
- Advanced and "How is it calculated?" closed by default and open correctly.
- Appearance: language and theme buttons, theme icon updates.
- Header without language/theme still balanced.
- Stats weekly plan card and Plan popup auto-add chips.
- es text length in rows and the cut note.
