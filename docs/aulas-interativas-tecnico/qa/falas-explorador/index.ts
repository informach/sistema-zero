/** As falas dos vídeos da trilha, um arquivo por curso, na ordem da trilha. A receita está em `gestos.ts`. */
import { oRoboExplorador } from './1-o-robo-explorador'
import { cadeOPassaro } from './2-cade-o-passaro'
import { oPeixeVaiEVolta } from './3-o-peixe-vai-e-volta'
import { guardaEstrelas } from './4-guarda-estrelas'
import { decolaFoguete } from './5-decola-foguete'
import { oResgateDoSapo } from './6-o-resgate-do-sapo'
import { oFogueteNaMesa3d } from './7-o-foguete-na-mesa-3d'
import { meuJogoDeExplorador } from './8-meu-jogo-de-explorador'
import type { FalasDoCurso } from './gestos'

export const FALAS: readonly FalasDoCurso[] = [
  oRoboExplorador,
  cadeOPassaro,
  oPeixeVaiEVolta,
  guardaEstrelas,
  decolaFoguete,
  oResgateDoSapo,
  oFogueteNaMesa3d,
  meuJogoDeExplorador,
]
