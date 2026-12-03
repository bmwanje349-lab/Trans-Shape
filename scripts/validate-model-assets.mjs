import assert from 'node:assert/strict';

const openBase = 'https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0';
const ecorcheBase = 'https://cdn.jsdelivr.net/gh/Charleeh/ecorche@320805e06aee51e2e6f6b22533eb2a59d43f2d4d/model';

async function json(url) {
  const response = await fetch(url);
  assert.equal(response.status, 200, `Could not load catalogue: ${url} (${response.status})`);
  return response.json();
}

async function model(url, minimumBytes) {
  const response = await fetch(url, { method: 'HEAD' });
  assert.equal(response.status, 200, `Model is not reachable: ${url} (${response.status})`);
  const bytes = Number(response.headers.get('content-length') || 0);
  assert.ok(bytes >= minimumBytes, `Model looks incomplete: ${url} (${bytes} bytes)`);
  return bytes;
}

const [openCatalog, ecorcheCatalog] = await Promise.all([
  json(`${openBase}/catalog.json`),
  json(`${ecorcheBase}/ecorche.structures.json`)
]);
const openMuscles = openCatalog.filter(x => x.system === 'muscles').length;
const detailedMuscles = ecorcheCatalog.filter(x => x.layer === 'deep muscles' || x.layer === 'superficial muscles').length;
assert.equal(openMuscles, 41, 'Open Anatomy muscle catalogue count changed; review the app mapping.');
assert.equal(detailedMuscles, 362, 'Écorché muscle catalogue count changed; review the app mapping.');

const sizes = await Promise.all([
  model(`${openBase}/models/anatomy-male.glb`, 1_000_000),
  model(`${openBase}/models/anatomy-female.glb`, 1_000_000),
  model(`${ecorcheBase}/ecorche.meshopt.glb`, 1_000_000)
]);

console.log(`Verified 41 paired-model muscle groups, 362 detailed male muscle structures, and three reachable GLB assets (${sizes.map(n => (n / 1e6).toFixed(2) + ' MB').join(', ')}).`);
