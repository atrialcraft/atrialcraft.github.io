import type { AssemblyDefinition } from './definition'
import { parts, steps } from './steps'

export const zlynka: AssemblyDefinition = {
  modelUrl: '/models/zlynka-assembly.glb',
  parts,
  steps,
  colors: { b04: '#d8b685', b05: '#d8b685', b06: '#cdab7c' },
  mirrorBodies: ['b28'],
  instructionHref: '/instructions/zlynka',
}
