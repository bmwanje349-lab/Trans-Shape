# TRANS SHAPE

Trans Shape is a mobile-first physique-design and training companion. The app now uses real licensed anatomical 3D assets instead of the original procedurally generated mannequin.

## Live app

https://bmwanje349-lab.github.io/Trans-Shape/

## Anatomical 3D engine

- **Male detailed anatomy:** Écorché, a web-optimised GLB containing 634 named structures, including 362 individual muscle structures (159 deep and 203 superficial), plus a skeleton. Selecting a muscle highlights its mesh.
- **Male and female body models:** Open Anatomy 3D provides separate male and female models, skin, skeleton, and 41 named muscle groups. This is the paired model set used for the body-surface view and female anatomy mode.
- **3D controls:** drag to rotate, pinch / wheel to zoom, front / side / back views, muscle search, structure selection, anatomy-layer mode, and reference/target comparison.
- **Physique controls:** body-proportion presets, selected-muscle volume adjustment and definition styling. Volume adjustment uses a tapered mesh-vertex deformation preview; it is not a biomechanical muscle simulation or a rigged exercise animation.
- **Training:** exercise suggestions are connected to the selected muscle group and can be filtered by experience and available equipment.
- **Nutrition and progress:** calorie/macro estimates, local meal ideas, measurement check-ins, weight trend, JSON export and local-data deletion.
- **Privacy:** profile data is stored in browser local storage. Camera photos are previewed locally and are not uploaded.

## Model loading

The anatomical GLB files and their catalogues are loaded from jsDelivr at runtime:

- Open Anatomy 3D 0.1.0: https://www.npmjs.com/package/open-anatomy-3d
- Écorché: https://github.com/Charleeh/ecorche/tree/320805e06aee51e2e6f6b22533eb2a59d43f2d4d

The first anatomy load requires an internet connection. The service worker caches the anatomical GLB files and catalogues after a successful download, so repeat visits can work offline while the browser retains that cache. Browser storage eviction can still remove cached assets.

## Attribution and licences

See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). The Open Anatomy models are CC BY 4.0. The Écorché model is CC BY-SA 4.0; any modified or redistributed version of that model must retain the same share-alike licence.

## Run locally in Termux

```bash
git clone https://github.com/bmwanje349-lab/Trans-Shape.git
cd Trans-Shape
python -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765` in a browser. The import map loads Three.js r180 and its GLTF / meshopt modules from jsDelivr.

## Important limits

- The male Écorché model is an anatomical reference, not a photoreal skin model; it contains muscles and skeleton but no skin layer.
- The female model currently exposes 41 named muscle groups, not hundreds of individually separated muscles. The detailed Écorché atlas is male-only.
- Muscle-volume changes are visual geometry previews. The models are not rigged for physiologically accurate contraction, joint motion, tendon sliding or exercise animation.
- Photo baseline is not photogrammetry or an AI body scan. It does not infer body fat, muscle mass or a 3D body from photographs.
- Exercise and nutrition outputs are general educational estimates, not medical or clinical plans. The models are not medical devices and must not be used for diagnosis.

This is a major functional upgrade to the prototype, not a claim of clinical, biomechanics or production certification.
