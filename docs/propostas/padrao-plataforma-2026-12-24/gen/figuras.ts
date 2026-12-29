/** As figuras dos blocos e dos personagens da Cena Viva, tiradas do código do app: `bun gen/figuras.ts`. */
import { writeFileSync } from 'node:fs'
import { cenaIconColour } from '../../../../packages/core/src/cena-art/drawers.ts'
import { CENA_ICONS, type CenaIcon } from '../../../../packages/core/src/cena-art/icons.ts'
import { cenaReadyArt } from '../../../../packages/core/src/cena-art/index.ts'

const limpa = (svg: string) => svg.replace(/<\?xml[^>]*>/, '').replace(/ (width|height)="[\d.]+"/, '').replace(/ (width|height)="[\d.]+"/, '')
const blocos = Object.fromEntries((Object.keys(CENA_ICONS) as CenaIcon[]).map((n) => [n, { cor: cenaIconColour(n), svg: limpa(decodeURIComponent(CENA_ICONS[n].replace(/^data:image\/svg\+xml[^,]*,/, ''))) }]))
const artes = Object.fromEntries(['gato', 'estrela', 'passaro', 'robo', 'foguete'].map((n) => [n, limpa(cenaReadyArt(`pronta:${n}`)?.svg ?? '')]))
writeFileSync(new URL('figuras.json', import.meta.url), JSON.stringify({ blocos, artes }, null, 1))
