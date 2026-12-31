import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  defaultPassword,
  defaultPhrase,
  defaultUsername,
  generatePassword,
  generatePhrase,
  generateUsername,
  randomIndex,
  ambiguousCharacters,
  symbolCharacters,
} from '../src/components/password/generate.ts'
const words = JSON.parse(
  readFileSync(
    new URL('../src/components/password/words.json', import.meta.url),
  ),
)

test('passwords respect selected alphabets, exclusions, length and minimums', () => {
  for (let mask = 1; mask < 16; mask++) {
    const options = {
      ...defaultPassword,
      length: 32,
      uppercase: !!(mask & 1),
      lowercase: !!(mask & 2),
      digits: !!(mask & 4),
      symbols: !!(mask & 8),
      minDigits: 7,
      minSymbols: 5,
      exclude: 'abcXYZ$%',
    }
    for (let sample = 0; sample < 30; sample++) {
      const { value, strength } = generatePassword(options)
      assert.equal(value.length, 32)
      for (const c of ambiguousCharacters + options.exclude)
        assert(!value.includes(c))
      assert.equal(/[A-Z]/.test(value), options.uppercase)
      assert.equal(/[a-z]/.test(value), options.lowercase)
      assert.equal(/[0-9]/.test(value), options.digits)
      assert.equal(
        [...value].some((c) => symbolCharacters.includes(c)),
        options.symbols,
      )
      if (options.digits) assert((value.match(/[0-9]/g) ?? []).length >= 7)
      if (options.symbols)
        assert(
          [...value].filter((c) => symbolCharacters.includes(c)).length >= 5,
        )
      assert(strength.level >= 1 && strength.level <= 4)
    }
  }
})
test('exact minimums fit with both required letter cases', () => {
  const { value } = generatePassword({
    ...defaultPassword,
    length: 10,
    minDigits: 5,
    minSymbols: 3,
  })
  assert.equal(value.replace(/[^0-9]/g, '').length, 5)
  assert.equal([...value].filter((c) => symbolCharacters.includes(c)).length, 3)
  assert.equal(value.replace(/[^A-Z]/g, '').length, 1)
  assert.equal(value.replace(/[^a-z]/g, '').length, 1)
})
test('invalid or impossible settings fail instead of weakening constraints', () => {
  for (const patch of [
    { uppercase: false, lowercase: false, digits: false, symbols: false },
    { length: 4, minDigits: 3, minSymbols: 3 },
    { length: NaN },
    { length: 129 },
    { length: 20.5 },
    { minDigits: -1 },
    { minSymbols: Infinity },
    { exclude: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  ])
    assert.throws(() => generatePassword({ ...defaultPassword, ...patch }))
})
test('digit-only and maximum-length outputs work', () => {
  const options = {
    ...defaultPassword,
    uppercase: false,
    lowercase: false,
    symbols: false,
    length: 4,
  }
  assert.match(generatePassword(options).value, /^[2-9]{4}$/)
  assert.equal(
    generatePassword({
      ...defaultPassword,
      length: 128,
      minDigits: 63,
      minSymbols: 63,
    }).value.length,
    128,
  )
  assert.equal(generatePassword(options).strength.level, 1)
  assert.equal(generatePassword(defaultPassword).strength.level, 4)
})
test('EFF dictionary is complete and unchanged; phrases use independent words', () => {
  assert.equal(words.length, 7776)
  assert.equal(new Set(words).size, 7776)
  for (const count of [4, 6, 12]) {
    const generated = generatePhrase(
      {
        ...defaultPhrase,
        words: count,
        separator: '.',
        capitalize: true,
        addNumber: true,
      },
      words,
    )
    const parts = generated.value.split('.')
    assert.equal(parts.length, count + 1)
    assert.match(parts.pop(), /^\d{2}$/)
    for (const word of parts) {
      assert.match(word, /^[A-Z]/)
      assert(words.includes(word.toLowerCase()))
    }
  }
  assert.equal(generatePhrase(defaultPhrase, words).strength.level, 3)
  assert.throws(() => generatePhrase({ ...defaultPhrase, words: 0 }, words))
  assert.throws(() => generatePhrase(defaultPhrase, words.slice(0, 100)))
})
test('usernames are never labelled as secure passwords', () => {
  for (const separator of ['', '.', '_']) {
    const result = generateUsername({ ...defaultUsername, separator }, words)
    assert.match(result.value, /^[a-z._]+\d{3}$/)
    assert.equal(result.strength, null)
  }
  const result = generateUsername(
    { ...defaultUsername, style: 'random', length: 32, digits: 6 },
    words,
  )
  assert.match(result.value, /^[a-z]{32}\d{6}$/)
  assert.throws(() =>
    generateUsername({ ...defaultUsername, digits: 7 }, words),
  )
})
test('bounded sampling rejects the incomplete range and never falls back to Math.random', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto')
  let calls = 0
  try {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: {
        getRandomValues(data) {
          data[0] = calls++ === 0 ? 0xffffffff : 13
          return data
        },
      },
    })
    assert.equal(randomIndex(10), 3)
    assert.equal(calls, 2)
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: undefined,
    })
    assert.throws(
      () => generatePassword(defaultPassword),
      /безопасную генерацию/,
    )
  } finally {
    Object.defineProperty(globalThis, 'crypto', original)
  }
  assert.throws(() => randomIndex(0))
  assert.throws(() => randomIndex(3.5))
})

test('inactive numeric settings do not block another format', () => {
  assert.match(generatePassword({ ...defaultPassword, digits: false, symbols: false, minDigits: NaN, minSymbols: NaN }).value, /^[A-Za-z]+$/)
  assert(generateUsername({ ...defaultUsername, style: 'words', length: NaN }, words).value)
})
