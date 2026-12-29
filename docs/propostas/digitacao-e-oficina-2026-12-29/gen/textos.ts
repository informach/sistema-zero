/** Leva o texto que já existe (treinos livres e cursos de Digitação) para as pranchas. bun gen/textos.ts → gen/textos.json */
import { writeFileSync } from 'node:fs'
import { treinos } from '../../../../packages/core/src/activity-games/explorador/simulador/digitacao'
import { cursos } from '../../../aulas-interativas-tecnico/digitacao/conteudo'
writeFileSync(new URL('textos.json', import.meta.url), JSON.stringify({ treinos, cursos }))
