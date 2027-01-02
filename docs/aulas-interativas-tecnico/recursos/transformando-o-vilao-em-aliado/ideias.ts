/**
 * Lê o banco de ideias (`interesses.txt`): 85 assuntos, cinco usos da tela em cada um.
 * Linha da ideia: uso|fala|o que fazer|habilidade|sinal de que ele exercitou|o que a tela permite.
 * O texto é escrito com “ele”. Um ~ antes da palavra diz que aquele “ele” não é o filho.
 *
 * E a frase curta do dia corrido (`pistas.txt`), uma pra cada ideia, na mesma ordem.
 *
 * As duas valem de 8 a 11 anos. `idades.txt` traz as mesmas ideias pra até 7 anos e pra 12 ou mais,
 * e `plano-geral.txt` o que o Plano Telas Aliadas usa com qualquer assunto.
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

/** Até 7 anos, de 8 a 11, e 12 ou mais. */
export type Faixa = '7' | '8' | '12'
export type Dia = 'tempo' | 'corrido'

export const faixaDaIdade = (anos: number): Faixa => (anos <= 7 ? '7' : anos <= 11 ? '8' : '12')

/** A mesma ideia em outra idade: o dia com tempo e o dia corrido na mesma linha. */
export type IdeiaDaIdade = {
  assunto: string
  faixa: Faixa
  uso: string
  convite: string
  fazer: string
  sinalJunto: string
  frase: string
  sinal: string
  permite: string
  habilidade: string
}

/** As faixas 7 e 12. A de 8 a 11 é a de `lerIdeias` e `lerPistas`. */
export function lerIdades(): IdeiaDaIdade[] {
  const idades: IdeiaDaIdade[] = []
  let assunto = ''
  for (const linha of readFileSync(resolve(import.meta.dir, 'idades.txt'), 'utf8').split('\n')) {
    if (linha.startsWith('#')) continue
    if (linha.startsWith('@')) assunto = linha.slice(1)
    else if (linha.includes('|')) {
      const [
        faixa = '',
        uso = '',
        convite = '',
        fazer = '',
        sinalJunto = '',
        frase = '',
        sinal = '',
        permite = '',
        habilidade = '',
      ] = linha.split('|')
      idades.push({
        assunto,
        faixa: faixa as Faixa,
        uso,
        convite,
        fazer,
        sinalJunto,
        frase,
        sinal,
        permite,
        habilidade,
      })
    }
  }
  return idades
}

const naHora = (texto: string, quando: string) =>
  texto
    .replace('{quando}', quando)
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * O que o plano mostra num dia: a frase pronta, o que fazer junto (só no dia com tempo), o que
 * reparar, o que a tela permite e a habilidade. O texto sai com “ele”; `comPronome` troca.
 */
export function ideiaDoDia(
  assunto: string,
  uso: string,
  anos: number,
  dia: Dia,
  quando = '',
): { frase: string; fazer: string; sinal: string; permite: string; habilidade: string } {
  const faixa = faixaDaIdade(anos)
  const daqui = (i: { assunto: string; uso: string }) => i.assunto === assunto && i.uso === uso
  if (faixa === '8') {
    if (dia === 'corrido') {
      const pista = lerPistas().find(daqui)
      if (!pista) throw new Error(`Sem frase para ${assunto} ${uso}`)
      const frase = naHora(`${pista.olhar} ${pista.depois}.`, quando)
      const { sinal, permite, habilidade } = pista
      return { frase, fazer: '', sinal, permite, habilidade }
    }
    const ideia = lerIdeias().find(daqui)
    if (!ideia) throw new Error(`Sem ideia para ${assunto} ${uso}`)
    const { fala, fazer, sinal, permite, habilidade } = ideia
    return { frase: fala, fazer, sinal, permite, habilidade }
  }
  const ideia = lerIdades().find((i) => daqui(i) && i.faixa === faixa)
  if (!ideia) throw new Error(`Sem ideia para ${assunto} ${uso} ${faixa}`)
  const { permite, habilidade } = ideia
  return dia === 'tempo'
    ? { frase: ideia.convite, fazer: ideia.fazer, sinal: ideia.sinalJunto, permite, habilidade }
    : { frase: naHora(ideia.frase, quando), fazer: '', sinal: ideia.sinal, permite, habilidade }
}

/** `plano-geral.txt`, seção por seção: cada linha já separada nos campos dela. */
export function lerPlanoGeral(): Map<string, string[][]> {
  const secoes = new Map<string, string[][]>()
  let linhas: string[][] = []
  for (const linha of readFileSync(resolve(import.meta.dir, 'plano-geral.txt'), 'utf8').split(
    '\n',
  )) {
    if (!linha || linha.startsWith('#')) continue
    if (linha.startsWith('@')) {
      linhas = []
      secoes.set(linha.slice(1), linhas)
    } else linhas.push(linha.split('|'))
  }
  return secoes
}
