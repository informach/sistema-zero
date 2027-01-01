import type { illustrations } from './visual/illustrations.mjs'
export function familyPeople(v: typeof illustrations): {
  draw(id: string, face: string, num?: string): string
  retrato(body: string, id: string): string
}
