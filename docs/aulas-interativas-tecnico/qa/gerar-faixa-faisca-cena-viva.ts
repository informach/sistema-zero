/**
 * Grava os 7 cursos da trilha "Criação de Jogos · Faísca" feitos na Cena Viva, com os roteiros, as
 * cenas e os storyboards dos vídeos. As fontes são `faixa-faisca-cena-viva.ts` (as aulas) e
 * `faixa-faisca-cena-viva-videos.ts` (as falas e as cenas); o teste
 * `faixa-faisca-cena-viva.test.ts` reprova arquivo desatualizado.
 *
 * Uso: bun docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts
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
  manifestoDoCurso,
  modulosDoCurso,
  readmeDoCurso,
  trilhaDaFaixa,
} from './faixa-faisca-cena-viva'
import { arquivosDeProducao } from './faixa-faisca-cena-viva-producao'
import { formatarJson } from './formatar-json'
import { gravarArquivo } from './gravar-arquivo'

/** O conteúdo de cada arquivo do curso, como o gerador o grava (o teste compara com o disco). */
export function arquivosDoCurso(curso: (typeof CURSOS)[number]): Record<string, string> {
  const { manifest, inicio, pronto, paleta } = manifestoDoCurso(curso)
  return {
    'modulos.md': modulosDoCurso(curso),
    'README.md': readmeDoCurso(curso, paleta),
    'blocos.json': formatarJson({ [curso.palco]: paleta }),
    'aula-1.manifesto.json': formatarJson(manifest),
    ...Object.fromEntries(
      aulasDoCurso(curso)
        .slice(1)
        .map(({ numero }) => [
          `aula-${numero}.manifesto.json`,
          formatarJson(manifestoDoCurso(curso, numero).manifest),
        ]),
    ),
    [`${curso.slug}-inicio.szproject.json`]: formatarJson(inicio),
    [`${curso.slug}.szproject.json`]: formatarJson(pronto),
  }
}

/** O arquivo da trilha, na pasta da faixa (`scripts/cursos/trilha-por-faixa.ts --trilha`). */
export function arquivoDaTrilha(): string {
  return formatarJson(trilhaDaFaixa())
}

if (import.meta.main) {
  gravarArquivo(resolve(PASTA_CURSOS, APP_DA_FAIXA, ARQUIVO_DA_TRILHA), arquivoDaTrilha())
  for (const curso of CURSOS) {
    const pasta = resolve(PASTA_CURSOS, APP_DA_FAIXA, curso.slug)
    mkdirSync(pasta, { recursive: true })
    for (const [nome, texto] of Object.entries(arquivosDoCurso(curso)))
      gravarArquivo(resolve(pasta, nome), texto)
  }
  const faixa = resolve(PASTA_CURSOS, APP_DA_FAIXA)
  for (const [nome, texto] of Object.entries(arquivosDeProducao())) {
    mkdirSync(dirname(resolve(faixa, nome)), { recursive: true })
    gravarArquivo(resolve(faixa, nome), texto)
  }
  // As vozes do Zappy, do Dedé e da Debinha saem das regras comuns a todos os cursos.
  execFileSync('python', [resolve(faixa, 'producao-flat2d/conferir.py'), '--vozes'], {
    stdio: 'inherit',
    windowsHide: true,
  })
  console.log(
    `${CURSOS.length} cursos da faixa Faísca, os vídeos e a trilha gravados em docs/aulas-interativas/${APP_DA_FAIXA}.`,
  )
}
