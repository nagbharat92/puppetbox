import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  script,
  tokens,
  ENGINE,
  validatePackage,
  alignWords,
  resolveEvents,
  performanceAt,
  replaceTracks,
  planTrackReplacement,
  displayIntensityToEngine,
  engineIntensityToDisplay,
  examplePackage,
  createProject,
  assertCompatible,
  capabilities,
} from '../src/director/model.js';

const manifest = JSON.parse(fs.readFileSync('public/assets/characters/floral/character/manifest.json'));
const record = JSON.parse(fs.readFileSync('.narration/74dd88b214a15779fba6acd06cb4654def9e396c552a149eba688ea145c2b754.json'));
const duration = record.duration;
const raw = record.analyses[record.analysis].alignment.alignments;

const base = () => validatePackage(examplePackage(manifest), manifest);
const words = () => alignWords(base().script, raw, duration);

const revisedPosePackage = (protectedOpening = true) => {
  const p = base();
  const opening = p.events.find(e => e.id === 'opening');
  const strange = p.events.find(e => e.id === 'strange');
  opening.value = 'astonished';
  opening.protected = protectedOpening;
  strange.value = 'baffled';
  return p;
};

const incomingPoseRevision = () => {
  const p = base();
  p.events.find(e => e.id === 'opening').value = 'curious';
  const strange = p.events.find(e => e.id === 'strange');
  strange.value = 'skeptical';
  strange.at = {time: 10.25};
  p.events.find(e => e.id === 'idle').params.intensity = .25;
  p.events.find(e => e.id === 'purchase-hop').duration = .3;
  return p;
};

test('controlled production imports real poses, defaults and exact 63-word alignment', () => {
  const p = base(), w = words();
  assert.equal(w.length, 63);
  assert.equal(p.capabilityVersion, ENGINE);
  assert.equal(p.events.find(e => e.id === 'idle').params.speed, .7);
  assert.equal(resolveEvents(p, w, duration).length, 11);
});

test('script identity and repeated tokens reject ambiguous anchors', () => {
  const p = base();
  p.events[0].at.token = 'wrong';
  assert.throws(() => validatePackage(p, manifest), /unresolved word/);
  const q = base();
  q.script.text += ' Changed';
  assert.throws(() => validatePackage(q, manifest), /identity/);
  assert.notEqual(tokens(base().script.text).indexOf('we'), tokens(base().script.text).lastIndexOf('we'));
});

test('invalid versions, unsupported fields, ids, capabilities and parameter ranges reject', () => {
  for (const change of [
    p => p.version = 2,
    p => p.events[0].value = 'fake',
    p => p.events[0].params = {code: 'alert(1)'},
    p => p.events[7].params.intensity = 9,
    p => p.events[1].id = p.events[0].id,
    p => p.capabilityVersion = 'new',
  ]) {
    const p = base();
    change(p);
    assert.throws(() => validatePackage(p, manifest));
  }
});

test('alignment mismatches, missing words, nonmonotonic times and negative offsets are explicit', () => {
  assert.throws(() => alignWords(base().script, raw.slice(1), duration), /mismatch/);
  const wrong = structuredClone(raw);
  wrong[5].word = 'you';
  assert.throws(() => alignWords(base().script, wrong, duration), /word 5/);
  const p = base();
  p.events[0].at.offset = -1;
  assert.throws(() => resolveEvents(p, words(), duration), /outside narration/);
  assert.throws(() => resolveEvents(base(), [], duration), /unresolved/);
});

test('same script realignment remaps exact anchors to changed delivery timings', () => {
  const p = base(), w = words(), a = resolveEvents(p, w, duration), changed = raw.map(x => ({...x, start: x.start * 1.2, end: x.end * 1.2})), b = resolveEvents(p, alignWords(p.script, changed, duration * 1.2), duration * 1.2);
  for (const e of a) {
    const r = b.find(v => v.id === e.id);
    assert.ok(Math.abs(r.start - (e.at.word === undefined ? e.start : e.start * 1.2)) < 1e-8);
  }
  assert.deepEqual(b.map(e => e.id), a.map(e => e.id));
});

test('same-track collisions, overlapping accents and transitions reject', () => {
  for (const track of ['pose', 'state', 'accent']) {
    const p = base();
    const e = structuredClone(p.events.find(e => e.track === track));
    e.id = 'collision';
    p.events.push(e);
    assert.throws(() => resolveEvents(validatePackage(p, manifest), words(), duration), /conflicting|overlapping/);
  }
  const p = base(), event = structuredClone(p.events.find(e => e.track === 'accent'));
  event.id = 'overlap';
  event.at = {time: 17.9};
  p.events.push(event);
  assert.throws(() => resolveEvents(validatePackage(p, manifest), words(), duration), /overlapping/);
});

test('exclusive composition has transition > accent > persistent, deterministic seeking', () => {
  const es = resolveEvents(base(), words(), duration);
  assert.equal(performanceAt(es, 17.6).source, 'transition');
  assert.equal(performanceAt(es, 18.05).source, 'accent');
  assert.equal(performanceAt(es, 18.7).source, 'state');
  for (const t of [0, .2, 3, 8, 17.6, 18.05, 18.7, 29]) {
    const x = performanceAt(es, t);
    performanceAt(es, 29);
    assert.deepEqual(performanceAt(es, t), x);
  }
  assert.equal(performanceAt(es, 16).pose, 'comparing');
});

test('persistent interval ends derive from next instruction or narration end', () => {
  const es = resolveEvents(base(), words(), duration);
  for (const track of ['pose', 'state']) {
    const events = es.filter(e => e.track === track);
    for (let i = 0; i < events.length; i++) assert.equal(events[i].end, events[i + 1]?.start ?? duration);
  }
});

test('partial replacement preserves protected Astonished, applies revised Skeptical and keeps unrelated tracks intact', () => {
  const current = revisedPosePackage();
  current.narrationId = record.id;
  const incoming = incomingPoseRevision();
  const planned = planTrackReplacement(current, incoming, ['pose'], manifest, words(), duration);

  assert.equal(planned.package.narrationId, record.id);
  assert.equal(planned.package.events.find(e => e.id === 'opening').value, 'astonished');
  assert.equal(planned.package.events.find(e => e.id === 'opening').protected, true);
  assert.equal(planned.package.events.find(e => e.id === 'strange').value, 'skeptical');
  assert.equal(planned.package.events.find(e => e.id === 'strange').at.time, 10.25);
  assert.equal(planned.package.events.find(e => e.id === 'idle').params.intensity, .6);
  assert.equal(planned.package.events.find(e => e.id === 'purchase-hop').duration, 1.1);
  assert.deepEqual(planned.report.selected, ['pose']);
  assert.deepEqual(planned.report.keptProtected.map(e => e.id), ['opening']);
  assert.deepEqual(planned.report.skipped.map(e => e.id), ['opening']);
  assert.deepEqual(validatePackage(planned.package, manifest), planned.package);
});

test('replaceTracks exposes a skipped report without adding schema fields', () => {
  const current = revisedPosePackage();
  const incoming = incomingPoseRevision();
  const next = replaceTracks(current, incoming, ['pose'], manifest, words(), duration);
  assert.equal(next.replacementReport.skipped[0].id, 'opening');
  assert.equal(Object.prototype.propertyIsEnumerable.call(next, 'replacementReport'), false);
  assert.equal(Object.keys(next).includes('replacementReport'), false);
  assert.deepEqual(validatePackage(next, manifest), next);
});

test('unprotected revisions apply on selected tracks only and keep anchor timings intact', () => {
  const current = revisedPosePackage(false);
  const incoming = incomingPoseRevision();
  const planned = planTrackReplacement(current, incoming, ['pose'], manifest, words(), duration);

  assert.equal(planned.report.skipped.length, 0);
  assert.equal(planned.package.events.find(e => e.id === 'opening').value, 'curious');
  assert.equal(planned.package.events.find(e => e.id === 'strange').value, 'skeptical');
  assert.equal(planned.package.events.find(e => e.id === 'idle').params.intensity, .6);
  assert.equal(planned.package.events.find(e => e.id === 'purchase-hop').duration, 1.1);
  assert.equal(planned.package.events.find(e => e.id === 'strange').at.time, 10.25);
  assert.equal(planned.package.events.find(e => e.id === 'opening').at.word, 0);
});

test('replacement validation is atomic and rejects real overlap conflicts', () => {
  const current = revisedPosePackage();
  const incoming = incomingPoseRevision();
  incoming.events.find(e => e.id === 'strange').at = {word: 0, token: incoming.script.text.split(/\s+/)[0]};
  const before = JSON.stringify(current);
  assert.throws(() => planTrackReplacement(current, incoming, ['pose'], manifest, words(), duration), /conflicting|overlapping/);
  assert.equal(JSON.stringify(current), before);
});

test('Director projects start with stick off by default', () => {
  assert.equal(createProject(base(), manifest).appearance.stick.visible, false);
});

test('display intensity helpers map 0–10 UI values to stored engine values deterministically', () => {
  const sample = [0, 1, 2.5, 5, 7.5, 10];
  for (const v of sample) {
    const engine = displayIntensityToEngine(v);
    const display = engineIntensityToDisplay(engine);
    assert.equal(displayIntensityToEngine(v), engine);
    assert.ok(Math.abs(display - v) < 1e-12);
  }
  assert.equal(displayIntensityToEngine(0), 0);
  assert.equal(displayIntensityToEngine(10), 3);
  assert.equal(engineIntensityToDisplay(0), 0);
  assert.equal(engineIntensityToDisplay(3), 10);
});

test('project copies retain resolved defaults; asset and engine changes are incompatible', () => {
  const p = createProject(base(), manifest), q = structuredClone(p);
  q.id = 'copy';
  q.package.events[0].value = 'astonished';
  assert.notEqual(q.package.events[0].value, p.package.events[0].value);
  assertCompatible(p, manifest);
  const changed = structuredClone(manifest);
  changed.poses[0].rgbaSha256 = 'changed';
  assert.throws(() => assertCompatible(p, changed), /asset changed/);
});

test('export and reimport retain resolved production and catalogue derives real capabilities', () => {
  assert.deepEqual(validatePackage(base(), manifest), base());
  const c = capabilities(manifest);
  assert.equal(c.character.poses.length, 20);
  assert.ok(c.triggeredEvents.some(x => x.id === 'hop'));
  assert.ok(!c.persistentStates.some(x => x.id === 'dance'));
  validatePackage(c.example, manifest);
});

test('voice identifiers and conflicting pre-audio anchors reject during import', () => {
  const p = base();
  p.voice.voice = 'unsupported';
  assert.throws(() => validatePackage(p, manifest), /voice/);
  const q = base();
  q.events.push({...structuredClone(q.events[0]), id: 'duplicate-anchor'});
  assert.throws(() => validatePackage(q, manifest), /conflicting/);
});

test('catalogue supplies approved identity and every unambiguous word reference', () => {
  const p = base(), c = capabilities(manifest, p.script);
  assert.equal(c.approvedScript.id, p.script.id);
  assert.equal(c.approvedScript.words.length, 63);
  assert.equal(c.approvedScript.words[35].token, 'one.');
});

test('authored defaults affect new imports but not already resolved projects', () => {
  const old = base(), store = new Map();
  const prior = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: k => store.get(k) || null,
    setItem: (k, v) => store.set(k, v),
  };
  try {
    store.set('puppet-box-production-defaults-v01', JSON.stringify({state: {idle: {intensity: 1.4, speed: .8}}, transition: {pop: {duration: .9}}}));
    const raw = examplePackage(manifest);
    delete raw.events.find(e => e.id === 'idle').params;
    const next = validatePackage(raw, manifest);
    assert.equal(next.events.find(e => e.id === 'idle').params.intensity, 1.4);
    assert.equal(next.events[0].transition.params.duration, .9);
    assert.equal(validatePackage(old, manifest).events.find(e => e.id === 'idle').params.intensity, .6);
  } finally {
    globalThis.localStorage = prior;
  }
});

test('equivalent protected events are compared structurally, not by JSON key order', () => {
  const p = base();
  p.events[7].protected = true;
  const incoming = base();
  const e = p.events[7];
  incoming.events[7] = Object.fromEntries(Object.entries(e).reverse());
  const next = replaceTracks(p, incoming, ['state'], manifest, words(), duration);
  assert.ok(next.replacementReport.keptProtected.some(x => x.id === e.id));
});


test('practical intensity endpoints retain exact identity at zero and round-trip stored interpretations', () => {
  for (const display of [0,2.5,5,10]) {
    const p=base(),value=displayIntensityToEngine(display);
    for(const e of p.events){if('intensity' in e.params)e.params.intensity=value;if(e.transition&&'intensity' in e.transition.params)e.transition.params.intensity=value;}
    const reopened=validatePackage(JSON.parse(JSON.stringify(p)),manifest),events=resolveEvents(reopened,words(),duration);
    for(const time of [.2,4,17.7,18.05,20]){const first=performanceAt(events,time);performanceAt(events,28);assert.deepEqual(performanceAt(events,time),first);if(display===0)for(const [key,expected] of Object.entries({x:0,y:0,rotation:0,sx:1,sy:1}))assert.ok(first.transform[key]===expected);}
    assert.deepEqual(reopened,p);
  }
  assert.deepEqual(capabilities(manifest).intensityControl.displayRange,[0,10]);
  assert.deepEqual(capabilities(manifest).intensityControl.storedRange,[0,3]);
});

test('sample hop handoff retains documented priority and deterministic seeks without changing registration', () => {
  const events=resolveEvents(base(),words(),duration),purchase=events.find(e=>e.id==='purchase'),before=JSON.stringify(manifest.poses.find(p=>p.id==='eureka').registration);
  assert.equal(performanceAt(events,purchase.activeEnd-.001).source,'transition');assert.equal(performanceAt(events,purchase.activeEnd).source,'accent');
  for(const t of [purchase.start,purchase.start+.18,purchase.activeEnd-.001,purchase.activeEnd,purchase.activeEnd+.001]){const value=performanceAt(events,t);assert.ok(Number.isFinite(value.transform.y));performanceAt(events,duration);assert.deepEqual(performanceAt(events,t),value);}
  assert.equal(JSON.stringify(manifest.poses.find(p=>p.id==='eureka').registration),before);
});
