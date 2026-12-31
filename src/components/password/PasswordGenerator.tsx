'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowPathIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  EyeIcon,
  EyeSlashIcon,
  KeyIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  UserIcon,
  ChatBubbleBottomCenterTextIcon,
} from '@heroicons/react/24/outline'

import { Button } from '@/components/Button'
import { cn } from '@/lib/utils'
import {
  ambiguousCharacters,
  defaultPassword,
  defaultPhrase,
  defaultUsername,
  generatePassword,
  generatePhrase,
  generateUsername,
  symbolCharacters,
  type Generated,
  type PasswordOptions,
  type PhraseOptions,
  type UsernameOptions,
} from './generate'
import words from './words.json'

type Mode = 'password' | 'phrase' | 'username'
const modes = [
  { id: 'password', label: 'Пароль', icon: KeyIcon },
  {
    id: 'phrase',
    label: 'Парольная фраза',
    icon: ChatBubbleBottomCenterTextIcon,
  },
  { id: 'username', label: 'Имя пользователя', icon: UserIcon },
] as const
const panelClass =
  'rounded-2xl border border-border bg-card p-4 sm:p-6 dark:bg-muted/40'
const inputClass =
  'w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground outline-offset-2 dark:bg-muted'
const descriptions: Record<Mode, string> = {
  password:
    'Случайные буквы, цифры и знаки. Настройте под требования сайта или оставьте готовый вариант.',
  phrase:
    'Несколько случайных английских слов. Их проще запомнить, придумав небольшую историю. Начните с шести слов.',
  username:
    'Случайный псевдоним без имени и даты рождения. Доступность нужно проверить на сайте, где вы регистрируетесь.',
}

function Checkbox({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-foreground"
      />
      <span>
        <span className="font-medium text-foreground">{label}</span>
        {hint && (
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {hint}
          </span>
        )}
      </span>
    </label>
  )
}
function NumberField({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
}) {
  return (
    <label
      className={cn('block text-sm font-medium', disabled && 'opacity-40')}
    >
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        disabled={disabled}
        value={Number.isNaN(value) ? '' : value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        className={cn(inputClass, 'mt-1.5 tabular-nums')}
      />
    </label>
  )
}
function Length({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div>
      <div className="flex items-end gap-5">
        <label className="min-w-0 flex-1 pb-3">
          <span className="sr-only">{label}: ползунок</span>
          <input
            type="range"
            min={min}
            max={max}
            step={1}
            value={
              Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : min
            }
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full accent-foreground"
          />
        </label>
        <div className="w-32 shrink-0">
          <NumberField {...{ label, value, min, max, onChange }} />
        </div>
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted-foreground">
        <span>От {min}</span>
        <span>До {max}</span>
      </div>
    </div>
  )
}

export function PasswordGenerator() {
  const [mode, setMode] = useState<Mode>('password')
  const [password, setPassword] = useState<PasswordOptions>(defaultPassword)
  const [phrase, setPhrase] = useState<PhraseOptions>(defaultPhrase)
  const [username, setUsername] = useState<UsernameOptions>(defaultUsername)
  const [ready, setReady] = useState(false)
  const [result, setResult] = useState<(Generated & { key: string }) | null>(
    null,
  )
  const [error, setError] = useState('')
  const [hidden, setHidden] = useState(false)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )
  const output = useRef<HTMLTextAreaElement>(null)
  const version = useRef(0)
  const key = JSON.stringify([
    mode,
    mode === 'password' ? password : mode === 'phrase' ? phrase : username,
  ])
  const current = result?.key === key ? result : null

  const regenerate = useCallback(() => {
    version.current++
    setCopyStatus('idle')
    try {
      const generated =
        mode === 'password'
          ? generatePassword(password)
          : mode === 'phrase'
            ? generatePhrase(phrase, words)
            : generateUsername(username, words)
      setResult({ ...generated, key })
      setError('')
    } catch (e) {
      setResult(null)
      setError(
        e instanceof Error
          ? e.message
          : 'Не получилось создать результат. Попробуйте ещё раз.',
      )
    }
  }, [mode, password, phrase, username, key])

  useEffect(() => {
    // Coalesce slider changes into one generation per frame, after hydration.
    const frame = requestAnimationFrame(() => {
      // Client navigation keeps earlier analytics scripts alive. Start a clean
      // document before creating any secret; Analytics is disabled on this route.
      if (
        window.atrialAnalyticsStarted ||
        document.querySelector(
          '#yandex-metrika, #google-analytics, #telegram-pixel, script[src*="googletagmanager.com/gtag"], script[src*="mc.yandex.ru/metrika"], script[src*="telegram.org/js/pixel"]',
        )
      ) {
        window.location.reload()
        return
      }
      setReady(true)
      regenerate()
    })
    return () => cancelAnimationFrame(frame)
  }, [regenerate])
  useEffect(() => {
    if (copyStatus !== 'copied') return
    const timer = setTimeout(() => setCopyStatus('idle'), 2500)
    return () => clearTimeout(timer)
  }, [copyStatus])
  useEffect(() => {
    if (copyStatus === 'failed' && !hidden) {
      output.current?.focus()
      output.current?.select()
    }
  }, [copyStatus, hidden])

  async function copy() {
    if (!current) return
    const copiedVersion = version.current
    try {
      await navigator.clipboard.writeText(current.value)
      if (version.current === copiedVersion) setCopyStatus('copied')
    } catch {
      if (version.current === copiedVersion) {
        setHidden(false)
        setCopyStatus('failed')
      }
    }
  }
  const updatePassword = (patch: Partial<PasswordOptions>) =>
    setPassword((p) => ({ ...p, ...patch }))
  const updatePhrase = (patch: Partial<PhraseOptions>) =>
    setPhrase((p) => ({ ...p, ...patch }))
  const updateUsername = (patch: Partial<UsernameOptions>) =>
    setUsername((p) => ({ ...p, ...patch }))
  const strength = current?.strength
  const strengthColors = [
    'bg-red-500',
    'bg-amber-500',
    'bg-emerald-500',
    'bg-emerald-500',
  ]

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <aside
        className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1"
        aria-label="Результат генерации"
      >
        <section
          className={cn(panelClass, 'ym-hide-content')}
          data-private="true"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">
              {mode === 'password'
                ? 'Ваш пароль'
                : mode === 'phrase'
                  ? 'Ваша парольная фраза'
                  : 'Ваше имя пользователя'}
            </h2>
            <button
              type="button"
              onClick={() => setHidden(!hidden)}
              aria-label={hidden ? 'Показать результат' : 'Скрыть результат'}
              aria-pressed={hidden}
              className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {hidden ? (
                <EyeIcon className="size-5" />
              ) : (
                <EyeSlashIcon className="size-5" />
              )}
            </button>
          </div>
          <textarea
            ref={output}
            readOnly
            value={current ? (hidden ? '••••••••••••' : current.value) : ''}
            rows={mode === 'phrase' ? 5 : 3}
            placeholder={
              ready ? 'Выберите настройки' : 'Подготавливаю генератор…'
            }
            aria-label="Сгенерированный результат"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            data-private="true"
            data-1p-ignore="true"
            data-lpignore="true"
            wrap="soft"
            className="ym-hide-content mt-4 block w-full resize-none rounded-xl border border-border bg-muted/40 p-4 font-mono text-xl leading-relaxed break-all text-foreground outline-offset-2"
          />
          <p className="mt-2 text-xs text-muted-foreground tabular-nums">
            {current
              ? `${current.value.length} символов${mode === 'phrase' ? ` · ${phrase.words} слов` : ''}`
              : '\u00a0'}
          </p>
          {error && (
            <p
              role="alert"
              className="mt-3 text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Button
              type="button"
              onClick={copy}
              disabled={!current}
              className="min-h-11 disabled:opacity-40"
            >
              {copyStatus === 'copied' ? (
                <CheckIcon className="size-4" />
              ) : (
                <ClipboardDocumentIcon className="size-4" />
              )}
              {copyStatus === 'copied' ? 'Скопировано' : 'Скопировать'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={regenerate}
              disabled={!ready}
              className="min-h-11 disabled:opacity-40"
            >
              <ArrowPathIcon className="size-4" />
              Ещё вариант
            </Button>
          </div>
          <p
            role="status"
            aria-live="polite"
            className="mt-2 text-xs text-muted-foreground"
          >
            {copyStatus === 'failed'
              ? 'Не удалось скопировать автоматически. Текст выделен — скопируйте его вручную.'
              : copyStatus === 'copied'
                ? 'Результат скопирован в буфер обмена.'
                : '\u00a0'}
          </p>
          {strength && (
            <div className="mt-4 border-t border-border pt-5">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ShieldCheckIcon className="size-4" />
                {strength.label}
              </div>
              <div
                className="mt-3 flex gap-1.5"
                role="meter"
                aria-label="Оценка стойкости"
                aria-valuemin={0}
                aria-valuemax={4}
                aria-valuenow={strength.level}
                aria-valuetext={strength.label}
              >
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    className={cn(
                      'h-1.5 flex-1 rounded-full',
                      n <= strength.level
                        ? strengthColors[strength.level - 1]
                        : 'bg-muted',
                    )}
                  />
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {strength.hint}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Оценка учитывает длину и случайность генерации. Она не
                гарантирует защиту от фишинга, утечек или повторного
                использования.
              </p>
            </div>
          )}
        </section>
        <p className="px-1 text-xs leading-relaxed text-muted-foreground">
          Для фраз используется{' '}
          <a
            href="https://www.eff.org/dice"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            словарь EFF
          </a>{' '}
          из 7776 слов,{' '}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            CC BY 4.0
          </a>
          .
        </p>
      </aside>
      <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
        <section className={panelClass} aria-label="Настройки генератора">
          <div
            className="-mx-1 grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
            role="group"
            aria-label="Что сгенерировать"
          >
            {modes.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id)
                  setCopyStatus('idle')
                }}
                aria-pressed={mode === id}
                className={cn(
                  'flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-xs font-medium transition sm:flex-row sm:gap-1.5 sm:px-3',
                  mode === id
                    ? 'bg-card text-foreground shadow-sm dark:bg-background'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <p className="mt-5 border-b border-border pb-5 text-sm text-muted-foreground">
            {descriptions[mode]}
          </p>
          <div className="mt-5 space-y-6">
            {mode === 'password' && (
              <>
                <Length
                  label="Длина"
                  value={password.length}
                  min={4}
                  max={128}
                  onChange={(length) => updatePassword({ length })}
                />
                <fieldset>
                  <legend className="mb-3 text-sm font-medium">Символы</legend>
                  <div className="grid grid-cols-2 gap-4">
                    <Checkbox
                      label="A–Z"
                      hint="Заглавные буквы"
                      checked={password.uppercase}
                      onChange={(uppercase) => updatePassword({ uppercase })}
                    />
                    <Checkbox
                      label="a–z"
                      hint="Строчные буквы"
                      checked={password.lowercase}
                      onChange={(lowercase) => updatePassword({ lowercase })}
                    />
                    <Checkbox
                      label="0–9"
                      hint="Цифры"
                      checked={password.digits}
                      onChange={(digits) => updatePassword({ digits })}
                    />
                    <Checkbox
                      label={symbolCharacters}
                      hint="Спецсимволы"
                      checked={password.symbols}
                      onChange={(symbols) => updatePassword({ symbols })}
                    />
                  </div>
                </fieldset>
                <div className="grid grid-cols-2 gap-4">
                  <NumberField
                    label="Минимум цифр"
                    value={password.minDigits}
                    min={0}
                    max={128}
                    disabled={!password.digits}
                    onChange={(minDigits) => updatePassword({ minDigits })}
                  />
                  <NumberField
                    label="Минимум спецсимволов"
                    value={password.minSymbols}
                    min={0}
                    max={128}
                    disabled={!password.symbols}
                    onChange={(minSymbols) => updatePassword({ minSymbols })}
                  />
                </div>
                <Checkbox
                  label="Избегать неоднозначных символов"
                  hint={`Не использовать ${ambiguousCharacters.split('').join('  ')}`}
                  checked={password.avoidAmbiguous}
                  onChange={(avoidAmbiguous) =>
                    updatePassword({ avoidAmbiguous })
                  }
                />
                <details className="border-t border-border pt-4">
                  <summary className="cursor-pointer text-sm font-medium">
                    Дополнительные исключения
                  </summary>
                  <label className="mt-3 block text-sm text-muted-foreground">
                    Какие символы убрать
                    <input
                      type="text"
                      maxLength={100}
                      value={password.exclude}
                      onChange={(e) =>
                        updatePassword({ exclude: e.target.value })
                      }
                      placeholder="Например, %&"
                      autoComplete="off"
                      spellCheck={false}
                      className={cn(inputClass, 'mt-1.5 font-mono')}
                    />
                  </label>
                </details>
              </>
            )}
            {mode === 'phrase' && (
              <>
                <Length
                  label="Слов в фразе"
                  value={phrase.words}
                  min={4}
                  max={12}
                  onChange={(count) => updatePhrase({ words: count })}
                />
                <label className="block text-sm font-medium">
                  Разделитель
                  <select
                    value={phrase.separator}
                    onChange={(e) =>
                      updatePhrase({
                        separator: e.target.value as PhraseOptions['separator'],
                      })
                    }
                    className={cn(inputClass, 'mt-1.5')}
                  >
                    <option value="-">Дефис —</option>
                    <option value=" ">Пробел</option>
                    <option value=".">Точка .</option>
                    <option value="_">Подчёркивание _</option>
                  </select>
                </label>
                <Checkbox
                  label="Каждое слово с заглавной буквы"
                  checked={phrase.capitalize}
                  onChange={(capitalize) => updatePhrase({ capitalize })}
                />
                <Checkbox
                  label="Добавить две случайные цифры"
                  hint="Если сайт требует цифры в пароле"
                  checked={phrase.addNumber}
                  onChange={(addNumber) => updatePhrase({ addNumber })}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Слова выбираются независимо из словаря EFF. Фраза может быть
                  бессмысленной — это нормально. Больше слов даёт больший запас
                  стойкости.
                </p>
              </>
            )}
            {mode === 'username' && (
              <>
                <fieldset>
                  <legend className="mb-3 text-sm font-medium">Формат</legend>
                  <div className="flex flex-wrap gap-4">
                    {(
                      [
                        { id: 'words', label: 'Два слова' },
                        { id: 'random', label: 'Случайные буквы' },
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="radio"
                          name="username-style"
                          className="size-4 accent-foreground"
                          checked={username.style === item.id}
                          onChange={() => updateUsername({ style: item.id })}
                        />
                        {item.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {username.style === 'words' ? (
                  <label className="block text-sm font-medium">
                    Между словами
                    <select
                      value={username.separator}
                      onChange={(e) =>
                        updateUsername({
                          separator: e.target
                            .value as UsernameOptions['separator'],
                        })
                      }
                      className={cn(inputClass, 'mt-1.5')}
                    >
                      <option value=".">Точка .</option>
                      <option value="_">Подчёркивание _</option>
                      <option value="">Без разделителя</option>
                    </select>
                  </label>
                ) : (
                  <Length
                    label="Букв в имени"
                    value={username.length}
                    min={6}
                    max={32}
                    onChange={(length) => updateUsername({ length })}
                  />
                )}
                <NumberField
                  label="Цифры в конце"
                  value={username.digits}
                  min={0}
                  max={6}
                  onChange={(digits) => updateUsername({ digits })}
                />
                <p className="text-xs text-muted-foreground">
                  Имя пользователя публичное. Не используйте его как пароль.
                </p>
              </>
            )}
          </div>
        </section>
        <section className={cn(panelClass, 'text-sm text-muted-foreground')}>
          <h2 className="flex items-center gap-2 font-medium text-foreground">
            <LockClosedIcon className="size-4" />
            Остаётся у вас
          </h2>
          <p className="mt-3">
            Генерация происходит на вашем устройстве. На этой странице отключены
            аналитика и запись посещений. Результаты не сохраняются на сайте и
            исчезнут после обновления страницы.
          </p>
          <p className="mt-3">
            После копирования значение остаётся в буфере обмена — его может
            сохранять ваш менеджер буфера. Для хранения паролей лучше
            использовать менеджер паролей.
          </p>
        </section>
      </div>
    </div>
  )
}
