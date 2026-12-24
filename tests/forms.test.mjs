import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assigned, getFormForProperty, getFormForToken, rulesForField, migrateState, saveFormState, withoutProperty, duplicateForm, deleteFormError } from '../src/forms.ts';
const field = { id: 'rules', label: 'Rules', type: 'rules', section: 'rules', required: true, forRole: 'lead', rules: ['Form rule'] };
const form = (id, propertyIds = []) => ({ id, name: id, brandName: id, headline: `Welcome ${id}`, intro: 'Hello', accent: '#123456', fields: [structuredClone(field)], appliesToAllProperties: false, propertyIds });
const property = (id) => ({ id, name: id, houseRules: [] });
const state = () => ({ loggedIn: true, hostName: 'Host', hostEmail: 'host@example.com', forms: [form('default')], defaultFormId: 'default', properties: ['A', 'B', 'C'].map(property), bookings: [], templates: [] });
test('create multiple forms, edit independently and deep duplicate without assignments', () => {
  let s = saveFormState(state(), form('one', ['A', 'B']));
  s = saveFormState(s, form('two', ['C']));
  s = saveFormState(s, { ...s.forms[1], headline: 'Changed' });
  assert.equal(s.forms[2].headline, 'Welcome two');
  const copy = duplicateForm(s.forms[1], 'copy');
  assert.equal(copy.id, 'copy'); assert.deepEqual(copy.propertyIds, []); assert.equal(copy.appliesToAllProperties, false);
  copy.fields[0].rules.push('Copy only'); assert.deepEqual(s.forms[1].fields[0].rules, ['Form rule']);
});
test('separate property groups and default precedence resolve by booking token', () => {
  let s = saveFormState(state(), form('one', ['A', 'B']));
  s = saveFormState(s, form('two', ['C']));
  s.bookings = ['A', 'B', 'C', 'new'].map((id) => ({ propertyId: id, checkinToken: id }));
  for (const [token, id] of [['A', 'one'], ['B', 'one'], ['C', 'two'], ['new', 'default']]) assert.equal(getFormForToken(s, token).id, id);
  assert.equal(getFormForToken(s, 'invalid'), null);
  s.defaultFormId = 'two'; assert.equal(getFormForProperty(s, 'new').id, 'two'); assert.equal(getFormForProperty(s, 'A').id, 'one');
});
test('all properties dynamically covers newly created properties', () => {
  const s = saveFormState(state(), { ...form('default'), appliesToAllProperties: true });
  s.properties.push(property('future'));
  assert.equal(getFormForProperty(s, 'future').id, 'default');
  assert.equal(assigned(s.forms[0], 'future'), true);
});
test('overlap rejects whole change with property and form names', () => {
  const s = saveFormState(state(), form('one', ['A', 'B']));
  const snapshot = structuredClone(s);
  assert.throws(() => saveFormState(s, form('two', ['B', 'C'])), /B.*one/);
  assert.throws(() => saveFormState(s, { ...form('two'), appliesToAllProperties: true }), /A, B.*one/);
  assert.deepEqual(s, snapshot);
});
test('two all-property forms conflict even before properties exist', () => {
  const s = state(); s.properties = []; s.forms[0].appliesToAllProperties = true;
  assert.throws(() => saveFormState(s, { ...form('two'), appliesToAllProperties: true }), /already assigned/);
});
test('reassignment requires release and supports removing the last assignment', () => {
  let s = saveFormState(state(), form('one', ['A']));
  s = saveFormState(s, form('one'));
  assert.equal(getFormForProperty(s, 'A').id, 'default');
  s = saveFormState(s, form('two', ['A'])); assert.equal(getFormForProperty(s, 'A').id, 'two');
  s = saveFormState(s, form('two'));
  s = saveFormState(s, { ...form('one'), appliesToAllProperties: true });
  s = saveFormState(s, form('one', ['B'])); assert.equal(getFormForProperty(s, 'A').id, 'default');
});
test('deleted/unknown property selections cannot be saved', () => {
  assert.throws(() => saveFormState(state(), form('one', ['deleted'])), /no longer exists/);
});
test('default, assigned and referenced forms are protected from deletion', () => {
  const s = state(); assert.match(deleteFormError(s, 'default'), /default/);
  s.forms.push(form('one', ['A'])); assert.match(deleteFormError(s, 'one'), /assignments/);
  s.forms[1].propertyIds = []; s.bookings.push({ guests: [{ formId: 'one' }] });
  assert.match(deleteFormError(s, 'one'), /guest records/);
  s.bookings = []; assert.equal(deleteFormError(s, 'one'), '');
});
test('empty forms and corrupt overlapping assignments fail closed', () => {
  const s = state(); s.forms = []; s.defaultFormId = null;
  assert.equal(getFormForProperty(s, 'A'), null);
  s.forms = [form('one', ['A']), form('two', ['A'])]; s.defaultFormId = 'one';
  assert.equal(getFormForProperty(s, 'A'), null);
});
test('property rules override only that property without mutating form defaults', () => {
  const a = { ...property('A'), houseRules: ['Property A rule'] };
  assert.deepEqual(rulesForField(field, a), ['Property A rule']);
  assert.deepEqual(rulesForField(field, property('B')), ['Form rule']);
  assert.deepEqual(field.rules, ['Form rule']);
});
test('legacy migration retains configuration, records, extension data, and stable ID', () => {
  const legacy = { ...state(), form: { ...form('legacy'), fields: [{ ...field, help: 'Help', options: ['A'], placeholder: 'Type' }] }, messages: ['keep'], bookings: [{ id: 'booking', propertyId: 'A', guests: [{ id: 'guest', answers: { rules: 'accepted' }, status: 'submitted' }] }] };
  delete legacy.forms; delete legacy.defaultFormId;
  const s = migrateState(legacy, state());
  assert.equal(s.defaultFormId, 'legacy'); assert.equal(s.forms[0].appliesToAllProperties, true);
  assert.deepEqual(s.forms[0].fields, legacy.form.fields); assert.deepEqual(s.properties, legacy.properties);
  assert.deepEqual(s.messages, ['keep']); assert.deepEqual(s.bookings[0].guests[0].answers, { rules: 'accepted' });
  assert.equal(s.bookings[0].guests[0].formId, 'legacy');
  assert.deepEqual(migrateState(s, state()), s);
});
test('already migrated collection wins over retained legacy recovery copy', () => {
  const s = { ...state(), form: form('old') }; assert.deepEqual(migrateState(s, state()), s);
});
test('partial legacy configuration receives missing defaults without demo records', () => {
  const s = migrateState({ form: { brandName: 'Old host' } }, state());
  assert.equal(s.forms[0].brandName, 'Old host'); assert.deepEqual(s.bookings, []); assert.deepEqual(s.properties, []);
});
test('malformed state rejects before hydration and no-form state stays empty', () => {
  for (const raw of [null, [], { bookings: {} }, { forms: [null] }]) assert.throws(() => migrateState(raw, state()));
  const s = migrateState({ forms: [], defaultFormId: 'missing' }, state()); assert.equal(s.defaultFormId, null); assert.deepEqual(s.forms, []);
});

test('deleting a property cleans selected assignments and keeps dynamic all mode', () => {
  let s = saveFormState(state(), form('one', ['A', 'B']));
  s = withoutProperty(s, 'A');
  assert.deepEqual(s.forms[1].propertyIds, ['B']);
  assert.equal(s.properties.some((property) => property.id === 'A'), false);
  s = saveFormState(s, form('one'));
  s = saveFormState(s, { ...form('default'), appliesToAllProperties: true });
  s = withoutProperty(s, 'B');
  assert.equal(s.forms[0].appliesToAllProperties, true);
  assert.equal(getFormForProperty(s, 'future').id, 'default');
});
