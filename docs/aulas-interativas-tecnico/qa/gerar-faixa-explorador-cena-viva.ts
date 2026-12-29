/**
 * Grava os oito cursos da trilha "Criação de Jogos · Explorador", com os roteiros, as cenas, os
 * storyboards e os textos para voz. Fontes: `faixa-explorador-cena-viva.ts` (as aulas),
 * `faixa-explorador-cena-viva-videos.ts` (as falas e as cenas) e, no quiz ilustrado,
 * `packages/member-shell/src/lib/figuras-cena-viva.ts`. O teste `faixa-explorador-cena-viva.test.ts`
 * reprova arquivo desatualizado.
 *
 * Uso: bun docs/aulas-interativas-tecnico/qa/gerar-faixa-explorador-cena-viva.ts
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { PASTA_CURSOS } from './caminhos'
import {
  APP_DA_FAIXA,
  ARQUIVO_DA_TRILHA,
  aulasDoCurso,
  CURSOS,
  type CursoExplorador,
  manifestoDoCurso,
  modulosDoCurso,
  readmeDoCurso,
  trilhaDaFaixa,
} from './faixa-explorador-cena-viva'
import { arquivosDeProducao } from './faixa-explorador-cena-viva-producao'
import { formatarJson } from './formatar-json'
import { gravarArquivo } from './gravar-arquivo'

function arquivosDoCurso(curso: CursoExplorador): Record<string, string> {
  const { pronto, paleta, etapas } = manifestoDoCurso(curso)
  return {
    'modulos.md': modulosDoCurso(curso),
    'README.md': readmeDoCurso(curso, paleta),
    'blocos.json': formatarJson({ [curso.palco]: paleta }),
    ...Object.fromEntries(
      aulasDoCurso(curso).map(({ numero }) => [
        `aula-${numero}.manifesto.json`,
        formatarJson(manifestoDoCurso(curso, numero).manifest),
      ]),
    ),
    [`${curso.slug}-inicio.szproject.json`]: formatarJson(etapas[0]),
    [`${curso.slug}.szproject.json`]: formatarJson(pronto),
  }
}

/** Todos os arquivos gerados da trilha, pelo caminho a partir da pasta dela. */
export function arquivosDaTrilha(): Record<string, string> {
  return {
    [ARQUIVO_DA_TRILHA]: formatarJson(trilhaDaFaixa()),
    ...arquivosDeProducao(),
    ...Object.fromEntries(
      CURSOS.flatMap((curso) =>
        Object.entries(arquivosDoCurso(curso)).map(([nome, texto]) => [
          `${curso.slug}/${nome}`,
          texto,
        ]),
      ),
    ),
  }
}

if (import.meta.main) {
  const pasta = resolve(PASTA_CURSOS, APP_DA_FAIXA)
  for (const [nome, texto] of Object.entries(arquivosDaTrilha())) {
    mkdirSync(dirname(resolve(pasta, nome)), { recursive: true })
    gravarArquivo(resolve(pasta, nome), texto)
  }
  // As vozes do Zappy, do Dedé e da Debinha saem das regras comuns a todos os cursos.
  execFileSync('python', [resolve(pasta, 'producao-flat2d/conferir.py'), '--vozes'], {
    stdio: 'inherit',
    windowsHide: true,
  })
  console.log(`${CURSOS.length} cursos gravados em docs/aulas-interativas/${APP_DA_FAIXA}.`)
}
