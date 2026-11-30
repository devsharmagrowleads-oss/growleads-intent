const test = require('node:test');
const assert = require('node:assert');

const { detectSignals, classifyEngagement, scoreContentRelevance, scorePainExpression } = require('../services/signals');

test('scorePainExpression: empty text scores 0', () => {
  assert.deepStrictEqual(scorePainExpression('', [], []), { score: 0 });
  assert.deepStrictEqual(scorePainExpression(null, [], []), { score: 0 });
});

test('scorePainExpression: strong pain words score 3 each', () => {
  assert.strictEqual(scorePainExpression('Honestly a nightmare', [], []).score, 3);
  assert.strictEqual(scorePainExpression('Frustrated and disappointed', [], []).score, 6);
});

test('scorePainExpression: does not match pain words inside other words', () => {
  assert.strictEqual(scorePainExpression('Whatever works for your team', [], []).score, 0);
  assert.strictEqual(scorePainExpression('Visited a chateau last week', [], []).score, 0);
});

test('scorePainExpression: still matches inflected pain words', () => {
  assert.strictEqual(scorePainExpression('We hated the old setup', [], []).score, 3);
});

test('scorePainExpression: campaign keywords and competitors add 2, capped at 10', () => {
  assert.strictEqual(scorePainExpression('our Reporting is slow', ['reporting'], []).score, 2);
  assert.strictEqual(scorePainExpression('moving off ExampleTool', [], ['exampletool']).score, 2);
  const many = 'frustrated struggling broken nightmare terrible';
  assert.strictEqual(scorePainExpression(many, [], []).score, 10);
});

test('classifyEngagement tiers', () => {
  assert.strictEqual(classifyEngagement({ engagementType: 'reaction' }).type, 'reaction');
  assert.strictEqual(classifyEngagement({ commentText: '' }).type, 'reaction');
  assert.strictEqual(classifyEngagement({ commentText: 'Does anyone have a tool for this?' }).type, 'direct_question');
  assert.strictEqual(classifyEngagement({ commentText: 'We tried this last year' }).type, 'personal_experience');
  assert.strictEqual(classifyEngagement({ commentText: 'Spot on' }).type, 'short_agreement');
  assert.strictEqual(classifyEngagement({ commentText: 'Interesting take on the market' }).type, 'general_comment');
});

test('scoreContentRelevance buckets by match count', () => {
  assert.strictEqual(scoreContentRelevance('', ['x']).score, 0);
  assert.strictEqual(scoreContentRelevance('nothing relevant', []).score, 0);
  assert.strictEqual(scoreContentRelevance('a real bottleneck', []).score, 5);
  assert.strictEqual(scoreContentRelevance('a bottleneck and a challenge', []).score, 7);
});

test('detectSignals: neutral comment with one keyword does not fire S08', () => {
  const campaign = { painKeywords: ['pipeline'], competitors: [] };
  const sigs = detectSignals({}, { commentText: 'Whatever fills the pipeline' }, campaign);
  assert.deepStrictEqual(sigs.map(s => s.type), ['S04']);
});

test('detectSignals: real pain comment fires S08', () => {
  const campaign = { painKeywords: ['pipeline'], competitors: [] };
  const sigs = detectSignals({}, { commentText: 'We hate how thin our pipeline is' }, campaign);
  assert.deepStrictEqual(sigs.map(s => s.type), ['S04', 'S08']);
  assert.strictEqual(sigs[1].score, 5);
});
