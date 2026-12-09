'use strict';
require('../episodes/01-prize/register-node.cjs');
const assert = require('node:assert/strict');
const test = require('node:test');
const E = require('../psychology-battle/state');
const json = value => JSON.parse(JSON.stringify(value));
const resumed = state => E.clean(json(state));

test('a battle captures immutable, complete rules independently of copied configuration', () => {
  const config = { initialTrust:1, transitions:{ neutral:{ joke:{ to:'friendly', delta:2 } } } };
  const battle=E.start('gen','fixed',{ config, shuffleSeed:20 });
  assert.equal(battle.trust,1);
  assert.equal(battle.version,E.version);
  assert.equal(battle.rulesVersion,E.rulesVersion);
  assert.ok(Object.isFrozen(battle.rules));
  assert.ok(Object.isFrozen(battle.rules.transitions.neutral.joke));
  config.transitions.neutral.joke.delta=-2;
  assert.equal(E.preview(battle,'joke').trustAfter,3);
  assert.deepEqual(resumed(battle),battle);
});

test('current and legacy B saves replay captured transitions, failed questions, shuffle and pending dialogue after tuning', () => {
  let battle=E.start('gen','fixed',{ shuffleSeed:42 });
  const initial=battle;
  const firstAsk=E.ask(battle);
  battle=E.settle(firstAsk);
  assert.ok(battle.questionLocked);
  battle=E.settle(E.play(battle,'joke'));
  battle=E.shuffle(battle);
  const afterShuffle=battle;
  const nextCard=E.play(battle,battle.hand[0]);
  assert.ok(nextCard.pending);
  const original=E.scenarios.gen.transitions.neutral.joke;
  try {
    E.scenarios.gen.transitions.neutral.joke={ to:'hostile',delta:2 };
    const tuned=E.start('gen','fixed',{ shuffleSeed:42 });
    assert.equal(E.preview(tuned,'joke').to,'hostile');
    assert.equal(E.preview(initial,'joke').to,'friendly');
    for(const state of [initial,firstAsk,afterShuffle,nextCard]){
      assert.deepEqual(resumed(state),state);
      const old=json(state);old.version=1;delete old.rulesVersion;
      assert.deepEqual(E.clean(old),state);
    }
    const retry=E.start('gen','fixed',{rules:initial.rules,rulesVersion:initial.rulesVersion,shuffleSeed:42});
    assert.deepEqual(retry,initial);
    assert.equal(E.clean({...json(afterShuffle), rulesVersion:955}),null);
    assert.equal(E.start('gen','fixed',{rules:initial.rules,rulesVersion:955}),null);
  } finally {
    E.scenarios.gen.transitions.neutral.joke=original;
  }
});

test('corrupt/incomplete rule snapshots fail closed, leaving the containing chapter to decide how to resume', () => {
  const battle=E.settle(E.play(E.start('gen','fixed',{shuffleSeed:4}),'joke'));
  for (const change of [
    raw=>delete raw.rules,
    raw=>{raw.version=90},
    raw=>{delete raw.rulesVersion},
    raw=>{delete raw.rules.transitions.hostile.boast},
    raw=>{raw.rules.transitions.hostile.boast.to='removed-state'},
    raw=>{raw.rules.transitions.hostile.boast.delta=99},
    raw=>{delete raw.rules.modifiers.friendly},
    raw=>{raw.rules.failure={to:'friendly'}},
    raw=>{raw.rules.fixed.fill('listen')},
    raw=>{raw.rules.initialTrust=10;raw.rules.maxTrust=4},
    raw=>{raw.scenario={toString:null}},
  ]) {
    const raw=json(battle);
    change(raw);
    assert.equal(E.clean(raw),null);
  }
  assert.deepEqual(resumed(battle),battle);
});
