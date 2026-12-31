import { SimpleLayout } from '@/components/SimpleLayout'
import { PasswordGeneratorLoader } from '@/components/password/PasswordGeneratorLoader'
import { createPageMetadata, getSiteUrl } from '@/lib/metadata'

export const metadata = {
  ...createPageMetadata({
    title: 'Генератор паролей',
    description:
      'Пароли, запоминаемые парольные фразы и имена пользователя. Настройки длины и состава, оценка стойкости и копирование. Генерация прямо в браузере.',
    page: 'key',
  }),
  alternates: { canonical: `${getSiteUrl()}/key` },
}

export default function PasswordPage() {
  return (
    <SimpleLayout
      title="Генератор паролей"
      intro="Пароль, фраза из случайных слов или имя пользователя. Выберите настройки и скопируйте результат — всё создаётся в вашем браузере."
      animateChildren={false}
    >
      <PasswordGeneratorLoader />
    </SimpleLayout>
  )
}
