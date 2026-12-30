import type { AssemblyDefinition } from './definition'
import type { Part, Step, Vec } from './steps'

// Body numbers follow the supplied STEP file. See scripts/convert-sudok-step.mjs.
// This is a geometric preview, not a confirmed gluing/fastening sequence.
const front: Vec = [0, 0, 0.35]
const behind: Vec = [0, 0, -0.35]
const crown = { offset: (): Vec => [0, 0.32, 0.12], joins: 11 }
const parts: Part[] = [
  { bodies: ['b00'], appears: 0, from: [0, 0, 0] },
  { bodies: ['b15', 'b17', 'b19'], appears: 1, from: front },
  { bodies: ['b16', 'b18', 'b20'], appears: 2, from: front },
  { bodies: ['b05', 'b06'], appears: 3, from: front },
  { bodies: ['b01'], appears: 4, from: behind },
  { bodies: ['b02'], appears: 5, from: behind },
  { bodies: ['b07'], appears: 6, from: [0, 0.2, 0], group: crown },
  { bodies: ['b08'], appears: 7, from: [0, 0.2, 0], group: crown },
  { bodies: ['b09'], appears: 8, from: [0, 0.2, 0], group: crown },
  { bodies: ['b10', 'b11', 'b12'], appears: 9, from: front, group: crown },
  { bodies: ['b13', 'b14', 'b21'], appears: 10, from: [0, 0.2, 0.2], group: crown },
  { bodies: ['b04'], appears: 12, from: behind },
  { bodies: ['b03'], appears: 13, from: [0, 0, -0.5] },
]
const steps: Step[] = [
  { number: 0, title: 'Лицевая рама', text: 'Начинаем показ с лицевого слоя рамы. Все детали показаны в положении из чертежа.' },
  { number: 1, title: 'Наружные планки', text: 'На лицевой стороне появляются две боковые планки и нижняя поперечная.' },
  { number: 2, title: 'Внутренние планки', text: 'Вторая пара боковых планок и нижняя планка дополняют обрамление проёма.' },
  { number: 3, title: 'Резные накладки', text: 'Две растительные накладки располагаются на верхних участках боковых стоек.' },
  { number: 4, title: 'Средний слой рамы', text: 'За лицевой рамой появляется средний слой с совпадающим наружным контуром.', view: 'back' },
  { number: 5, title: 'Задний слой рамы', text: 'Третий слой завершает основу рамы. С обратной стороны остаётся место под зеркало.', view: 'back' },
  { number: 6, title: 'Нижняя полка навершия', text: 'Навершие показано отдельно над рамой. Сначала появляется нижняя горизонтальная деталь.', focus: 'crown' },
  { number: 7, title: 'Средняя полка навершия', text: 'Вторая горизонтальная деталь располагается над первой и выступает за её края.', focus: 'crown' },
  { number: 8, title: 'Верхняя полка навершия', text: 'Третья, самая широкая полка завершает ступенчатое основание навершия.', focus: 'crown' },
  { number: 9, title: 'Нижние резные детали', text: 'Под полками появляются длинный лицевой подзор и две короткие боковые детали.', focus: 'crown' },
  { number: 10, title: 'Верхние резные детали', text: 'Над полками располагаются лицевой гребень и две боковые резные детали.', focus: 'crown' },
  { number: 11, title: 'Навершие на раме', text: 'Собранное навершие перемещается на своё место в верхней части рамы.' },
  { number: 12, title: 'Зеркало', text: 'Прямоугольная вставка показана как зеркало в углублении с обратной стороны рамы.', view: 'back' },
  { number: 13, title: 'Задняя крышка', text: 'Крышка закрывает зеркало с обратной стороны. Способ крепления в этом показе не задан.', view: 'back' },
  { number: 14, title: 'Наличник целиком', text: 'Все 22 тела из STEP-файла на своих местах. Модель можно поворачивать и рассматривать с разных сторон.' },
]

export const verhnijSudok: AssemblyDefinition = {
  modelUrl: '/models/verhnij-sudok-assembly.glb',
  parts,
  steps,
  colors: { b00: '#d8b685', b03: '#cdab7c' },
  mirrorBodies: ['b04'],
  notice: 'Предварительный показ по 3D-модели. Порядок сборки и способы крепления ещё уточняются.',
}
