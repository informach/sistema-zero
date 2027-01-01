/**
 * Lê o banco de ideias (`interesses.txt`): 85 assuntos, cinco usos da tela em cada um.
 * Linha da ideia: uso|fala|o que fazer|habilidade|sinal de que ele exercitou|o que a tela permite.
 * O texto é escrito com “ele”. Um ~ antes da palavra diz que aquele “ele” não é o filho.
 *
 * E a frase curta do dia corrido (`pistas.txt`), uma pra cada ideia, na mesma ordem.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export type Ideia = {
  assunto: string
  nome: string
  uso: string
  fala: string
  fazer: string
  habilidade: string
  sinal: string
  permite: string
}

export type Pista = {
  assunto: string
  uso: string
  /** Onde olhar. A vírgula no fim, quando existe, é da frase inteira. */
  olhar: string
  /** Me conta depois, com a marca {quando} no lugar da hora que a pessoa escolhe. */
  depois: string
  sinal: string
  permite: string
  habilidade: string
}

const FEMININO: Array<[RegExp, string]> = [
  [/(?<!~)\b([Dd]?)ele\b/g, '$1ela'],
  [/(?<!~)\bEle\b/g, 'Ela'],
  [/\bseu filho\b/g, 'sua filha'],
  [/\bSeu filho\b/g, 'Sua filha'],
]

/** O mesmo texto pra um filho ou pra uma filha, já sem a marca ~. */
export function comPronome(texto: string, quem: 'ele' | 'ela'): string {
  const base =
    quem === 'ele' ? texto : FEMININO.reduce((t, [de, para]) => t.replace(de, para), texto)
  return base.replaceAll('~', '')
}

export function lerIdeias(): Ideia[] {
  const ideias: Ideia[] = []
  let assunto = ''
  let nome = ''
  for (const linha of readFileSync(resolve(import.meta.dir, 'interesses.txt'), 'utf8').split(
    '\n',
  )) {
    if (linha.startsWith('@')) [assunto = '', nome = ''] = linha.slice(1).split('|')
    else if (linha.includes('|')) {
      const [uso = '', fala = '', fazer = '', habilidade = '', sinal = '', permite = ''] =
        linha.split('|')
      ideias.push({
        assunto,
        nome,
        uso: uso.replace('*', ''),
        fala,
        fazer,
        habilidade,
        sinal,
        permite,
      })
    }
  }
  return ideias
}

/** As 425 frases do dia corrido. O que a tela permite e a habilidade vêm da ideia quando a linha não diz. */
export function lerPistas(): Pista[] {
  const ideias = new Map(lerIdeias().map((i) => [`${i.assunto}|${i.uso}`, i]))
  const pistas: Pista[] = []
  let assunto = ''
  for (const linha of readFileSync(resolve(import.meta.dir, 'pistas.txt'), 'utf8').split('\n')) {
    if (linha.startsWith('#')) continue
    if (linha.startsWith('@')) assunto = linha.slice(1)
    else if (linha.includes('|')) {
      const [uso = '', olhar = '', depois = '', sinal = '', permite = '', habilidade = ''] =
        linha.split('|')
      const ideia = ideias.get(`${assunto}|${uso}`)
      pistas.push({
        assunto,
        uso,
        olhar,
        depois,
        sinal,
        permite: permite || (ideia?.permite ?? ''),
        habilidade: habilidade || (ideia?.habilidade ?? ''),
      })
    }
  }
  return pistas
}

/** A frase inteira, com a hora escolhida: “Repara em quem empurra o avião antes do voo e me explica no jantar.” */
export function fraseDaPista({ olhar, depois }: Pick<Pista, 'olhar' | 'depois'>, quando: string) {
  return comPronome(`${olhar} ${depois.replace('{quando}', quando)}.`, 'ele')
}
