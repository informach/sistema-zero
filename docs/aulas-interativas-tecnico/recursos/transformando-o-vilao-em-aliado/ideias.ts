/**
 * Lê o banco de ideias (`interesses.txt`): 85 assuntos, cinco usos da tela em cada um.
 * Linha da ideia: uso|fala|o que fazer|habilidade|sinal de que ele exercitou|o que a tela permite.
 * O texto é escrito com “ele”. Um ~ antes da palavra diz que aquele “ele” não é o filho.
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
