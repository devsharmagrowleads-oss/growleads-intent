const test = require('node:test');
const assert = require('node:assert');

const { isExcludedPerson, isExcludedTitle, isExcludedCompany, slugOf } = require('../services/exclusion');

const person = subtitle => ({ title: 'VP Marketing', experiences: [{ title: 'Head of Growth', subtitle }] });

test('experience interlink keeps the domain part of a company name', () => {
  // Denylist names like "Apollo.io" / "Salesforge.ai" (docs/exclusion.md) must
  // not be cut at the "." before matching.
  assert.strictEqual(isExcludedPerson(person('Apollo.io · Full-time')).excluded, true);
  assert.strictEqual(isExcludedPerson(person('Salesforge.ai')).excluded, true);
});

test('experience interlink still strips employment-type suffixes', () => {
  const r = isExcludedPerson(person('Clay · Full-time'));
  assert.deepStrictEqual(r, { excluded: true, reason: 'experience at peer company (Clay)' });
});

test('experience interlink matches on company name, not job title', () => {
  const p = { title: 'VP Marketing', experiences: [{ title: 'SDR', subtitle: 'Example Hardware Co · Full-time' }] };
  assert.deepStrictEqual(isExcludedPerson(p), { excluded: false, reason: null });
});

test('isExcludedTitle exempts founders and flags non-buyer roles', () => {
  assert.strictEqual(isExcludedTitle('Co-Founder, CCO'), null);
  assert.match(isExcludedTitle('Creative Director'), /non-buyer role/);
  assert.strictEqual(isExcludedTitle('VP Marketing'), null);
});

test('isExcludedCompany uses slug denylist, keywords and protect list', () => {
  assert.strictEqual(slugOf('https://www.linkedin.com/company/Clay/'), 'clay');
  assert.strictEqual(isExcludedCompany({ name: 'Acme', companyUrl: 'https://www.linkedin.com/company/clay/' }), true);
  assert.strictEqual(isExcludedCompany({ name: 'Acme', tagline: 'Done-for-you outbound' }), true);
  assert.strictEqual(isExcludedCompany({ name: 'Acme', tagline: 'Market research for outbound teams' }), false);
  assert.strictEqual(isExcludedCompany({ name: 'Acme Bakery', tagline: 'Fresh bread daily' }), false);
});
