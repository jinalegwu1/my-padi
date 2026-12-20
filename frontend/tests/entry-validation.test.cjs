const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTS } = require('./helpers/load-ts.cjs');

const validation = loadTS('src/lib/entry-validation.ts');
const nigeria = { code: 'NG', name: 'Nigeria', flag: '🇳🇬', dialCode: '+234' };

test('phone numbers combine the selected country code with local input', () => {
  assert.equal(validation.inputPhoneNumber(nigeria, '08012345678'), '+2348012345678');
  assert.equal(validation.inputPhoneNumber(nigeria, '+234 801 234 5678'), '+2348012345678');
  assert.equal(validation.inputPhoneNumber(nigeria, '+44 7700 900123'), '');
  assert.equal(validation.phoneNumberError(nigeria, '08012345678'), '');
  assert.equal(validation.phoneNumberError(nigeria, '123'), 'Enter a valid phone number for the selected country code.');
  assert.equal(validation.phoneNumberError(null, '08012345678'), 'Choose your country code to continue.');
  assert.equal(validation.phoneNumberError(nigeria, ''), 'Enter your phone number.');
});

test('date of birth accepts DD/MM/YYYY and pasted ISO dates', () => {
  assert.equal(validation.formatDateOfBirthInput('02011990'), '02/01/1990');
  assert.equal(validation.formatDateOfBirthInput('02/01/1990'), '02/01/1990');
  assert.equal(validation.formatDateOfBirthInput('1990-01-02'), '1990-01-02');
  assert.equal(validation.parseDateOfBirth('02/01/1990'), '1990-01-02');
  assert.equal(validation.parseDateOfBirth('1990-01-02'), '1990-01-02');
  assert.equal(validation.parseDateOfBirth('31/02/1990'), null);
  assert.equal(validation.parseDateOfBirth('01/01/2999'), null);
  assert.equal(validation.dateOfBirthError(''), 'Enter your date of birth.');
  assert.equal(validation.dateOfBirthError('02/01/1990'), '');
  assert.equal(validation.dateOfBirthError('31/02/1990'), 'Enter a valid date of birth in DD/MM/YYYY format.');
});

test('password guidance keeps sign-in compatible with six characters and new accounts at eight', () => {
  assert.equal(validation.MIN_SIGN_IN_PASSWORD_LENGTH, 6);
  assert.equal(validation.MIN_NEW_PASSWORD_LENGTH, 8);
  assert.equal(validation.passwordError('', 6), 'Enter your password.');
  assert.equal(validation.passwordError('abcde', 6), 'Use a password with at least 6 characters.');
  assert.equal(validation.passwordError('abcdef', 6), '');
  assert.equal(validation.passwordError('short', 8), 'Use a password with at least 8 characters.');
  assert.equal(validation.passwordError('longenough', 8), '');
});
