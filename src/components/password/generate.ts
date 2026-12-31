export type PasswordOptions = {
  length: number
  uppercase: boolean
  lowercase: boolean
  digits: boolean
  symbols: boolean
  minDigits: number
  minSymbols: number
  avoidAmbiguous: boolean
  exclude: string
}
export type PhraseOptions = {
  words: number
  separator: '-' | ' ' | '.' | '_'
  capitalize: boolean
  addNumber: boolean
}
export type UsernameOptions = {
  style: 'words' | 'random'
  length: number
  separator: '' | '.' | '_'
  digits: number
}
export type Generated = { value: string; strength: Strength | null }
export type Strength = { level: 1 | 2 | 3 | 4; label: string; hint: string }

export const ambiguousCharacters = 'Il1O0o|'
export const symbolCharacters = '!@#$%^&*'
export const defaultPassword: PasswordOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  digits: true,
  symbols: true,
  minDigits: 2,
  minSymbols: 2,
  avoidAmbiguous: true,
  exclude: '',
}
export const defaultPhrase: PhraseOptions = {
  words: 6,
  separator: '-',
  capitalize: false,
  addNumber: false,
}
export const defaultUsername: UsernameOptions = {
  style: 'words',
  length: 14,
  separator: '.',
  digits: 3,
}

/** Uniform bounded integer using Web Crypto; discard the incomplete range. */
export function randomIndex(limit: number): number {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 0x100000000)
    throw new Error('Некорректный диапазон генерации.')
  if (!globalThis.crypto?.getRandomValues)
    throw new Error(
      'Браузер не поддерживает безопасную генерацию. Откройте страницу в современном браузере.',
    )
  const threshold = Math.floor(0x100000000 / limit) * limit
  const data = new Uint32Array(1)
  do {
    globalThis.crypto.getRandomValues(data)
  } while (data[0] >= threshold)
  return data[0] % limit
}
function integer(value: number, min: number, max: number, label: string) {
  if (!Number.isInteger(value) || value < min || value > max)
    throw new Error(`${label}: введите целое число от ${min} до ${max}.`)
}
function choose(pool: string) {
  return pool[randomIndex(pool.length)]
}
function shuffle(chars: string[]) {
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

/** A conservative indicator for our generated output, not an arbitrary-password checker. */
export function strengthForRandomness(bits: number): Strength {
  if (bits < 40)
    return {
      level: 1,
      label: 'Слабый',
      hint: 'Увеличьте длину: такой результат не стоит использовать для защиты аккаунта.',
    }
  if (bits < 64)
    return {
      level: 2,
      label: 'Средний',
      hint: 'Лучше увеличить длину пароля или количество слов.',
    }
  if (bits < 90)
    return {
      level: 3,
      label: 'Надёжный',
      hint: 'Хороший запас случайности. Используйте отдельный пароль для каждого аккаунта.',
    }
  return {
    level: 4,
    label: 'Очень надёжный',
    hint: 'Большой запас случайности. Сохраните результат в менеджере паролей.',
  }
}

export function passwordGroups(options: PasswordOptions) {
  integer(options.length, 4, 128, 'Длина')
  if (options.digits) integer(options.minDigits, 0, 128, 'Минимум цифр')
  if (options.symbols) integer(options.minSymbols, 0, 128, 'Минимум спецсимволов')
  const excluded = new Set(
    options.exclude + (options.avoidAmbiguous ? ambiguousCharacters : ''),
  )
  const groups = [
    {
      enabled: options.uppercase,
      pool: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      count: 1,
      label: 'A–Z',
    },
    {
      enabled: options.lowercase,
      pool: 'abcdefghijklmnopqrstuvwxyz',
      count: 1,
      label: 'a–z',
    },
    {
      enabled: options.digits,
      pool: '0123456789',
      count: options.minDigits,
      label: '0–9',
    },
    {
      enabled: options.symbols,
      pool: symbolCharacters,
      count: options.minSymbols,
      label: 'спецсимволы',
    },
  ]
    .filter((g) => g.enabled)
    .map((g) => ({
      ...g,
      pool: [...g.pool].filter((c) => !excluded.has(c)).join(''),
    }))
  if (!groups.length) throw new Error('Выберите хотя бы один набор символов.')
  if (groups.some((g) => !g.pool))
    throw new Error(
      'Исключены все символы одного из выбранных наборов. Измените исключения или отключите набор.',
    )
  if (groups.reduce((n, g) => n + g.count, 0) > options.length)
    throw new Error(
      'Для выбранных минимумов не хватает длины. Увеличьте её или уменьшите минимумы; для каждого регистра букв нужен ещё один символ.',
    )
  return groups
}
export function generatePassword(options: PasswordOptions): Generated {
  const groups = passwordGroups(options)
  const pool = groups.map((g) => g.pool).join('')
  const chars: string[] = []
  let bits = 0
  for (const group of groups) {
    for (let i = 0; i < group.count; i++) chars.push(choose(group.pool))
    bits += group.count * Math.log2(group.pool.length)
  }
  bits += (options.length - chars.length) * Math.log2(pool.length)
  while (chars.length < options.length) chars.push(choose(pool))
  // The indicator counts random choices only; the shuffle does not add credit.
  return { value: shuffle(chars), strength: strengthForRandomness(bits) }
}

export function generatePhrase(
  options: PhraseOptions,
  dictionary: readonly string[],
): Generated {
  integer(options.words, 4, 12, 'Количество слов')
  if (!['-', ' ', '.', '_'].includes(options.separator))
    throw new Error('Выберите разделитель.')
  if (dictionary.length !== 7776)
    throw new Error('Не удалось загрузить полный словарь. Обновите страницу.')
  const words = Array.from({ length: options.words }, () => {
    const word = dictionary[randomIndex(dictionary.length)]
    return options.capitalize ? word[0].toUpperCase() + word.slice(1) : word
  })
  let value = words.join(options.separator)
  if (options.addNumber)
    value += options.separator + String(randomIndex(100)).padStart(2, '0')
  // Fixed separators/capitalization receive no credit. Do not credit the optional suffix.
  // Round each word down to 12 bits for a conservative, simple display indicator.
  return { value, strength: strengthForRandomness(options.words * 12) }
}

export function generateUsername(
  options: UsernameOptions,
  dictionary: readonly string[],
): Generated {
  integer(options.digits, 0, 6, 'Цифры в конце')
  if (options.style === 'random') integer(options.length, 6, 32, 'Длина имени')
  if (
    !['words', 'random'].includes(options.style) ||
    !['', '.', '_'].includes(options.separator)
  )
    throw new Error('Выберите формат имени пользователя.')
  let value: string
  if (options.style === 'words') {
    const words = dictionary.filter((w) => /^[a-z]{3,7}$/.test(w))
    if (!words.length)
      throw new Error('Не удалось загрузить словарь. Обновите страницу.')
    value =
      words[randomIndex(words.length)] +
      options.separator +
      words[randomIndex(words.length)]
  } else {
    const letters = 'abcdefghjkmnpqrstuvwxyz'
    value = Array.from({ length: options.length }, () => choose(letters)).join(
      '',
    )
  }
  value += Array.from({ length: options.digits }, () =>
    choose('0123456789'),
  ).join('')
  return { value, strength: null }
}
