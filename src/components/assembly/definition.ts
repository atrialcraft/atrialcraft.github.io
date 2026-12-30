import type { Part, Step } from './steps'

export type AssemblyDefinition = {
  modelUrl: string
  parts: Part[]
  steps: Step[]
  colors?: Record<string, string>
  mirrorBodies?: string[]
  instructionHref?: string
  notice?: string
}
