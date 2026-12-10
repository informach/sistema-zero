/**
 * Grava os 7 cursos da trilha "Criação de Jogos · Faísca" feitos na Cena Viva (C7, a parte antes
 * da ligação com a plataforma). A fonte é `faixa-faisca-cena-viva.ts`; o teste
 * `faixa-faisca-cena-viva.test.ts` reprova arquivo desatualizado.
 *
 * Uso: bun docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts
 */
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { PASTA_CURSOS } from './caminhos'
import {
  APP_DA_FAIXA,
  ARQUIVO_DA_TRILHA,
  CURSOS,
  manifestoDoCurso,
  modulosDoCurso,
  readmeDoCurso,
  trilhaDaFaixa,
} from './faixa-faisca-cena-viva'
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
  console.log(
    `${CURSOS.length} cursos da faixa Faísca e a trilha gravados em docs/aulas-interativas/${APP_DA_FAIXA}.`,
  )
}
