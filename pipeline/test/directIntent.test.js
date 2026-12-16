const test = require('node:test');
const assert = require('node:assert');

// Force the regex-only path: no OpenAI key means no network call.
delete process.env.OPENAI_API_KEY;

const { detectDirectIntent } = require('../services/directIntent');

test('detectDirectIntent: empty or non-string input is not intent', async () => {
  for (const input of ['', null, undefined, 42]) {
    const r = await detectDirectIntent(input);
    assert.strictEqual(r.directIntent, false);
    assert.strictEqual(r.source, null);
  }
});

test('detectDirectIntent: plain engagement does not match', async () => {
  const r = await detectDirectIntent('Great post, totally agree with this take!');
  assert.strictEqual(r.directIntent, false);
  assert.strictEqual(r.source, 'regex-no-match');
  assert.strictEqual(r.matchedPhrase, null);
});

test('detectDirectIntent: buying phrases match without an AI key', async () => {
  const cases = [
    ['Interested! Please share more', 'interested'],
    ['DM me the details', 'dm me'],
    ['What is the pricing for this?', 'pricing'],
    ['We are looking for an outbound partner', 'we are looking for'],
    ["Let's talk next week", "let's talk"],
  ];
  for (const [text, phrase] of cases) {
    const r = await detectDirectIntent(text);
    assert.strictEqual(r.directIntent, true, text);
    assert.strictEqual(r.source, 'no-ai-key', text);
    assert.strictEqual(r.matchedPhrase, phrase, text);
  }
});

test('detectDirectIntent: negated "interested" is not intent', async () => {
  for (const text of [
    'Not interested, thanks',
    'Honestly not really interested in this',
    "I'd never be interested in outsourcing that",
  ]) {
    const r = await detectDirectIntent(text);
    assert.strictEqual(r.directIntent, false, text);
    assert.strictEqual(r.source, 'regex-no-match', text);
  }
});

test('detectDirectIntent: "interested" after unrelated words still matches', async () => {
  const r = await detectDirectIntent('Very interested, can you share the deck?');
  assert.strictEqual(r.directIntent, true);
  assert.strictEqual(r.matchedPhrase, 'interested');
});
