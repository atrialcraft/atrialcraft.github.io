'use client'

import dynamic from 'next/dynamic'

export const PasswordGeneratorLoader = dynamic(
  () =>
    import('./PasswordGenerator').then((module) => module.PasswordGenerator),
  {
    ssr: false,
    loading: () => (
      <p className="text-sm text-muted-foreground">Загружаю генератор…</p>
    ),
  },
)
