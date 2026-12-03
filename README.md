# TRANS SHAPE

**Trans Shape** is a mobile-first physique design and fitness progress app. It lets people explore a stylised 3D male or female mannequin, choose individual muscle groups, define a visual target, and turn that target into training, nutrition and progress-tracking actions.

## Live app

After GitHub Pages is enabled for this repository, the app is served at:

https://bmwanje349-lab.github.io/Trans-Shape/

The GitHub Actions workflow in `.github/workflows/pages.yml` deploys the static app on pushes to `main`.

## Run locally in Termux

The app is a static PWA. It uses Three.js r180 from jsDelivr for its WebGL renderer.

```bash
git clone https://github.com/bmwanje349-lab/Trans-Shape.git
cd Trans-Shape
python -m http.server 8765 --bind 127.0.0.1
``

Open `http://127.0.0.1:8765` in the phone browser. The first load needs an internet connection for the Three.js module. Use the browser menu and choose **Add to Home screen**.

## Features

- Interactive 3D mannequin with male/female base proportions, front/side/back views, drag rotation and pinch zoom.
- Fifteen selectable regions: shoulders, chest, right/left arms, triceps, forearms, abs, obliques, back, glutes, right/left legs, quadriceps, hamstrings and calves.
- Six physique directions and separate muscle-volume / visual-definition controls.
- Reference-versus-target comparison. The reference is a generic template, not a scan of the user's body.
- Exercise suggestions filtered by muscle group, experience and available equipment.
- Calorie and macronutrient estimates with locally familiar meal ideas.
- Measurement history, weight trend chart, JSON export and local-data deletion.
- Photo capture / preview that stays in the browser; no image upload or automatic body analysis.
- Installable PWA shell with offline caching of the app interface.

## Privacy and safety

Profile data and progress records are stored in browser local storage on the device. Export a JSON backup before clearing browser data. Camera photos are only held in the current page session and are not sent to a server. Do not enter medical records or sensitive personal information.

Exercise plans are general educational guidance, not diagnosis or rehabilitation. Stop movements that cause sharp pain. Nutrition numbers are rough estimates, not prescriptions. Seek qualified professional advice for injuries, health conditions, pregnancy, eating-disorder history or specialist nutrition needs.

## Important product boundary

The 3D mannequin is procedurally generated and visually illustrative. It is not a photoreal anatomical scan, body-fat analyser or guarantee of a future physique. The photo page currently captures and previews images only; automatic multi-view body reconstruction and calibrated body measurements are future engineering work.

## Technology

- Vanilla JavaScript modules and CSS.
- Three.js r180 via jsDelivr CDN.
- Browser local storage and service worker.
- GitHub Pages static hosting.

Three.js is distributed under the MIT License: https://github.com/mrdoob/three.js/blob/dev/LICENSE
