import type { Metadata } from 'next'

import { SimpleLayout } from '@/components/SimpleLayout'
import { AssemblyViewerLoader } from '@/components/assembly/AssemblyViewerLoader'

// Like the Zlynka preview, this page is unlisted and excluded from search indexing.
export const metadata: Metadata = {
  title: 'Сборка наличника «Верхний Судок» в 3D',
  description: 'Предварительный пошаговый показ наличника «Верхний Судок» по 3D-модели.',
  robots: { index: false, follow: false },
}

export default function VerhnijSudokAssemblyPage() {
  return (
    <SimpleLayout
      title="Сборка наличника «Верхний Судок» в 3D"
      intro="Нажмите на воспроизведение, чтобы посмотреть все этапы подряд, или листайте их кнопками. Модель можно крутить мышью или пальцем."
    >
      <AssemblyViewerLoader model="verhnij-sudok" />
    </SimpleLayout>
  )
}
