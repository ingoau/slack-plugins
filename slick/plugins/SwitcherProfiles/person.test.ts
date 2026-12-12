import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asPersonRow, asProfileRow, personOf, withSuggestion } from './person.ts';

test('finds the person behind each kind of result', () => {
  assert.deepEqual(personOf({ is_type_user: true, id: 'U123', member: { id: 'U123' } }), {
    memberId: 'U123',
    isProfileRow: false,
  });
  assert.deepEqual(personOf({ is_type_user: true, id: 'W9' }), { memberId: 'W9', isProfileRow: false });
  assert.deepEqual(personOf({ is_type_user_profile: true, id: 'U123-profile' }), {
    memberId: 'U123',
    isProfileRow: true,
  });
  assert.deepEqual(personOf({ is_type_channel: true, id: 'D1', channel: { is_im: true, user: 'U5' } }), {
    memberId: 'U5',
    isProfileRow: false,
  });
});

test('leaves everything else alone', () => {
  assert.equal(personOf(null), null);
  assert.equal(personOf({ is_type_channel: true, id: 'C1', channel: { is_channel: true } }), null);
  assert.equal(personOf({ is_type_mpim: true, id: 'G1' }), null);
  assert.equal(personOf({ is_type_user: true, id: 'USLACKBOT' }), null);
  assert.equal(personOf({ is_type_slackbot: true, is_type_user: true, id: 'U1' }), null);
  assert.equal(personOf({ is_type_user: true, id: 'Vall_threads' }), null);
});

test('rewrites a result into a profile result and back', () => {
  const person = { is_type_user: true, isNavigational: true, id: 'U1', key: 'U1', member: { id: 'U1' } };
  const profile = asProfileRow(person, 'U1');
  assert.equal(profile.id, 'U1-profile');
  assert.equal(profile.is_type_user_profile, true);
  assert.equal(profile.is_type_user, false);
  assert.equal(profile.isNavigational, false);
  assert.deepEqual(personOf(profile), { memberId: 'U1', isProfileRow: true });

  const back = asPersonRow(profile, 'U1');
  assert.equal(back.id, 'U1');
  assert.equal(back.is_type_user, true);
  assert.equal(back.is_type_user_profile, false);
  assert.equal(back.isNavigational, true);
  assert.equal(back.is_type_navigational, true);
});

test('a DM result becomes a profile result', () => {
  const dm = { is_type_channel: true, id: 'D1', channel: { is_im: true, user: 'U5' } };
  const profile = asProfileRow(dm, 'U5');
  assert.equal(profile.is_type_channel, false);
  assert.equal(profile.id, 'U5-profile');
});

test('replaces one result without touching the original list', () => {
  const list = [{ id: 'a' }, { id: 'b' }];
  const next = withSuggestion(list, 1, { id: 'c' });
  assert.deepEqual(next, [{ id: 'a' }, { id: 'c' }]);
  assert.deepEqual(list, [{ id: 'a' }, { id: 'b' }]);
});
