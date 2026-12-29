import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { desde, FAIXAS } from '../regua'
import { alvoDe, lugarDaTecla, marks } from './teclas'

/** O que o Zappy diz: a frase forte e, se couber, a linha de baixo. */
export type Fala = readonly [frase: string, apoio?: string]
/** A letra solta não fica sozinha na linha de baixo ("toque no E"), nem o valor longe do cifrão. */
export const juntaALetra = (texto: string) =>
  texto.replace(/ (?=[^\p{Ll}\s“][.,:?]?(?:\s|$))|(?<=R\$) (?=\d)/gu, '\u00a0')
export const umaFrase = ([frase, apoio]: Fala, entre = ' ') =>
  apoio ? `${frase}${entre}${apoio}` : frase
/** A resposta no lugar do pedido, que já está escrito na folha: não há o que ler duas vezes. */
export const noLugarDoPedido = (
  tipo: 'certa' | 'quase',
  [frase = '', apoio]: readonly (string | undefined)[],
) => ({
  tipo,
  texto: juntaALetra(frase),
  apoio: apoio && juntaALetra(apoio),
  noLugar: true,
})

const SINAIS: Record<string, readonly [artigo: 'o' | 'a' | 'os' | 'as', nome: string]> = {
  ' ': ['o', 'espaço'],
  ',': ['a', 'vírgula'],
  '.': ['o', 'ponto'],
  ';': ['o', 'ponto e vírgula'],
  ':': ['os', 'dois pontos'],
  '/': ['a', 'barra'],
  '\\': ['a', 'barra invertida'],
  '|': ['a', 'barra em pé'],
  '?': ['o', 'ponto de interrogação'],
  '!': ['o', 'ponto de exclamação'],
  '-': ['o', 'hífen'],
  _: ['o', 'traço de baixo'],
  '=': ['o', 'sinal de igual'],
  '+': ['o', 'sinal de mais'],
  '*': ['o', 'sinal de vezes'],
  '%': ['o', 'sinal de porcentagem'],
  $: ['o', 'cifrão'],
  '@': ['a', 'arroba'],
  '#': ['a', 'cerquilha'],
  '&': ['o', 'e comercial'],
  '(': ['o', 'parêntese que abre'],
  ')': ['o', 'parêntese que fecha'],
  '[': ['o', 'colchete que abre'],
  ']': ['o', 'colchete que fecha'],
  '{': ['a', 'chave que abre'],
  '}': ['a', 'chave que fecha'],
  '"': ['as', 'aspas'],
  "'": ['o', 'apóstrofo'],
  '<': ['o', 'sinal de menor'],
  '>': ['o', 'sinal de maior'],
  '´': ['o', 'acento agudo'],
  '`': ['o', 'acento grave'],
  '~': ['o', 'til'],
  '^': ['o', 'acento circunflexo'],
  '¨': ['o', 'trema'],
}
const ate = (faixa: AgeBand, ultima: AgeBand) => FAIXAS.indexOf(faixa) <= FAIXAS.indexOf(ultima)
const nomeDe = (c: string) => SINAIS[c] ?? (['o', c.toUpperCase()] as const)
/** "o K", "a vírgula" */
const oNome = (c: string) => nomeDe(c).join(' ')
/** "O K", "A vírgula" */
const ONome = (c: string) => {
  const texto = oNome(c)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
const noNome = (c: string) => `n${oNome(c)}`
const doNome = (c: string) => `d${oNome(c)}`
const eLetra = (c: string) => /^\p{L}$/u.test(c)
const eNumero = (c: string) => /^\d$/.test(c)
const ePalavra = (frase: string) => /^\p{L}+$/u.test(frase)
const maiuscula = (c: string) => c !== c.toLowerCase()
/** O acento da letra, sem contar o Ç, que tem tecla própria. */
const acentoDe = (c: string) =>
  c.toLowerCase() === 'ç'
    ? undefined
    : Object.keys(marks).find((m) => marks[m] === c.normalize('NFD')[1])
const semAcento = (c: string) => (acentoDe(c) ? (c.normalize('NFD')[0] ?? c) : c)

/** O pedido da rodada. A linha de baixo é a pista curta que a rodada traz. */
export function pedidoDaRodada(faixa: AgeBand, frase: string, pista?: string): Fala {
  if (faixa === 'faisca')
    return [
      eNumero(frase.charAt(0))
        ? 'Ache o número igual e toque nele.'
        : 'Ache a letra igual e toque nela.',
    ]
  const apoio = pista && (/[.!?]$/.test(pista) ? pista : `${pista}.`)
  // A frase que já traz o ponto não ganha outro depois das aspas.
  const ponto = /[.!?]$/.test(frase) ? '' : '.'
  return [
    ate(faixa, 'construtor') && ePalavra(frase)
      ? `Digite a palavra “${frase}”.`
      : `Digite “${frase}”${ponto}`,
    apoio,
  ]
}

/** No Meu Computador a pessoa escolhe a missão: o pedido fala da folha, e não de cada frase. */
export function pedidoDoTreino(faixa: AgeBand, frase: string): Fala {
  if (faixa === 'faisca') return pedidoDaRodada(faixa, frase)
  if (faixa === 'explorador')
    return ['Digite o que aparece na folha.', 'Volte a F e J entre as palavras.']
  return [
    'Digite o texto da folha.',
    faixa === 'construtor'
      ? 'Volte à base entre as palavras.'
      : 'A linha embaixo mostra o dedo da vez.',
  ]
}

/** O sinal novo é explicado na hora em que aparece. `null`: vale o pedido da rodada. */
export function aSeguir(faixa: AgeBand, frase: string, i: number): Fala | null {
  const c = frase[i]
  if (!i || c === undefined) return null
  const antes = frase.charAt(i - 1)
  if (faixa === 'faisca')
    return [
      `${antes === c ? 'Toque no' : 'Agora toque no'} ${c.toUpperCase()}${antes === c ? ' de novo' : ''}.`,
    ]
  const acento = acentoDe(c)
  const letra = semAcento(c)
  if (acento) {
    const agudo = acento === '´' || acento === '~'
    const fim = maiuscula(letra)
      ? agudo
        ? `Toque ${noNome(acento)}. Depois, segure o Shift e toque ${noNome(letra)}.`
        : `Segure o Shift, toque ${acento === '^' ? 'no til' : 'no acento'} e depois ${noNome(letra)}.`
      : agudo
        ? `Toque ${acento === '~' ? 'no til' : 'no acento'} e depois ${noNome(letra)}.`
        : `Segure o Shift e toque ${acento === '^' ? 'no til' : 'no acento'}. Solte e toque ${noNome(letra)}.`
    return [
      agudo && !maiuscula(letra)
        ? `Agora ${oNome(acento)}.`
        : `${c.toUpperCase()} com ${nomeDe(acento)[1]}.`,
      fim,
    ]
  }
  if (c.toLowerCase() === 'ç')
    return ['Agora o Ç.', maiuscula(c) ? 'Segure o Shift e toque no Ç.' : 'Ele fica ao lado do L.']
  if (c === ' ')
    return faixa === 'explorador'
      ? ['Agora o espaço.', 'Toque na barra comprida com o polegar.']
      : null
  if (eLetra(c))
    return maiuscula(c) && ate(faixa, 'inventor')
      ? [`Agora o ${c} maiúsculo.`, `Segure o Shift e toque no ${c}.`]
      : null
  if (eNumero(c))
    return faixa === 'construtor' && !/[\d.,:/]/.test(antes)
      ? [`Agora o ${c}.`, 'Os números ficam na fileira de cima.']
      : null
  const { tecla, shift } = alvoDe(c)
  const aspas = c === '"' && [...frase.slice(0, i)].filter((x) => x === '"').length % 2
  const titulo =
    c === '('
      ? 'Abra os parênteses.'
      : c === ')'
        ? 'Feche os parênteses.'
        : c === '"'
          ? aspas
            ? 'Feche as aspas.'
            : 'Abra as aspas.'
          : `Agora ${oNome(c)}.`
  if (shift) return [titulo, `Segure o Shift e toque ${noNome(tecla)}.`]
  return [
    titulo,
    c === ',' && eLetra(antes)
      ? 'Ela vem logo depois da palavra, sem espaço antes.'
      : (
          {
            ',': 'Ela fica ao lado do M.',
            '.': 'Ele fica ao lado da vírgula.',
            ';': 'Ele fica ao lado do ponto.',
            '/': 'Ela fica ao lado do ponto e vírgula.',
            '-': 'Ele fica ao lado do zero.',
            '=': 'Ele fica no fim da fileira dos números.',
          } as Record<string, string>
        )[c],
  ]
}

const DEDOS = [
  'mindinho esquerdo',
  'anelar esquerdo',
  'médio esquerdo',
  'indicador esquerdo',
  'polegar',
  'polegar',
  'indicador direito',
  'médio direito',
  'anelar direito',
  'mindinho direito',
]
/** "Indicador esquerdo", para a linha do dedo. */
export const nomeDoDedo = (dedo: number) => {
  const nome = DEDOS[dedo] ?? ''
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

/** Onde está a tecla certa, partindo da que foi tocada. */
function ondeFica(faixa: AgeBand, certa: string, tocada: string): string {
  const O = ONome(certa)
  if (certa === ' ') return 'O espaço é a barra comprida, embaixo.'
  const [fc, cc] = lugarDaTecla(certa) ?? [-1, 0]
  const [ft, ct] = lugarDaTecla(tocada) ?? [-1, 0]
  if (fc < 0 || ft < 0 || tocada === ' ')
    return fc === 0
      ? `${O} fica na fileira dos números.`
      : `${O} fica na fileira ${['', 'de cima', 'do meio', 'de baixo'][fc] ?? 'do meio'}.`
  const lado = cc > ct ? 'direita' : 'esquerda'
  const longe = Math.abs(cc - ct)
  if (fc !== ft) {
    if (fc === 0) return `${O} fica na fileira dos números.`
    const n = Math.abs(fc - ft)
    return `${O} fica ${n === 1 ? 'uma fileira' : `${n === 2 ? 'duas' : 'três'} fileiras`} ${fc < ft ? 'acima' : 'abaixo'}.`
  }
  if (desde(faixa, 'inventor') && longe < 4)
    return `${O} fica ${['', 'uma tecla', 'duas teclas', 'três teclas'][longe]} à ${lado}.`
  if (longe > 1)
    return `${O} fica na mesma fileira, ${desde(faixa, 'inventor') ? 'à' : 'mais para a'} ${lado}.`
  if (faixa === 'explorador') return `${O} fica logo ao lado, à ${lado}.`
  const dele = nomeDe(tocada)[0].startsWith('a') ? 'dela' : 'dele'
  return `${O} é a tecla do lado ${lado === 'direita' ? 'direito' : 'esquerdo'} ${dele}.`
}

/** Tocou na tecla errada: qual foi e como achar a certa. Nada volta ao começo. */
export function trocou(
  faixa: AgeBand,
  { tocou, esperada, caps }: { tocou: string; esperada: string; caps?: boolean },
): Fala {
  if (faixa === 'faisca') {
    const procure = eNumero(esperada)
      ? `Procure o número ${esperada}.`
      : `Procure a letra ${esperada.toUpperCase()}.`
    if (eNumero(tocou)) return [`Esse é o número ${tocou}. ${procure}`]
    return [eLetra(tocou) ? `Essa é a letra ${tocou.toUpperCase()}. ${procure}` : procure]
  }
  const acento = acentoDe(esperada)
  const letra = semAcento(esperada)
  if (acento && tocou.toLowerCase() === letra.toLowerCase())
    return [
      `Faltou ${oNome(acento)}.`,
      `Primeiro ${acento === '~' ? 'o til' : acento === '^' ? 'o Shift e o til' : acento === '`' ? 'o Shift e o acento' : 'o acento'}, depois ${oNome(letra)}.`,
    ]
  const mesma = tocou !== esperada && tocou.toLowerCase() === esperada.toLowerCase()
  if (mesma)
    return maiuscula(esperada)
      ? ['Essa letra é maiúscula.', `Segure o Shift e toque no ${esperada}.`]
      : [
          'Essa letra é minúscula.',
          `${caps ? 'Desligue o Caps' : 'Solte o Shift'} e toque no ${esperada.toUpperCase()}.`,
        ]
  const alvo = alvoDe(acento ? acento : esperada)
  const outro = alvoDe(tocou)
  if (alvo.tecla === outro.tecla && alvo.shift !== outro.shift)
    return alvo.shift
      ? ['Faltou o Shift.', `Segure o Shift e toque ${noNome(alvo.tecla)}.`]
      : ['Dessa vez é sem o Shift.', `Solte o Shift e toque ${noNome(alvo.tecla)}.`]
  const certa = acento ?? esperada
  const sinal = (c: string) => !eLetra(c) && !eNumero(c)
  const titulo = desde(faixa, 'arquiteto')
    ? `Entrou ${sinal(tocou) ? oNome(tocou) : tocou.toUpperCase()} no lugar ${sinal(certa) ? doNome(certa) : `de ${certa.toUpperCase()}`}.`
    : faixa === 'inventor'
      ? `Entrou ${eLetra(tocou) || eNumero(tocou) ? `um ${tocou.toUpperCase()}` : oNome(tocou)} no lugar ${doNome(certa)}.`
      : `Você tocou ${noNome(tocou)}.`
  if (alvo.shift && !eLetra(certa))
    return [titulo, `${ONome(certa)}: segure o Shift e toque ${noNome(alvo.tecla)}.`]
  if (desde(faixa, 'arquiteto'))
    return [
      titulo,
      certa === ' '
        ? 'O espaço é do polegar.'
        : `${eLetra(alvo.tecla) ? `A letra ${alvo.tecla.toUpperCase()}` : ONome(alvo.tecla)} é do ${DEDOS[alvo.dedo]}.`,
    ]
  return [titulo, ondeFica(faixa, alvo.tecla, outro.tecla)]
}

/** Só o que dá para afirmar olhando a palavra. */
function comentario(frase: string): string | undefined {
  if (!ePalavra(frase)) return
  const fora = [...new Set(frase.toLowerCase())].filter(
    (c) => lugarDaTecla(alvoDe(semAcento(c)).tecla)?.[0] !== 2,
  )
  if (!fora.length && !acentoDaFrase(frase)) return 'Todas as letras ficam na fileira do meio.'
  if (fora.length === 1 && fora[0] && !acentoDaFrase(frase))
    return `Só ${oNome(fora[0])} saiu da fileira do meio.`
}
const acentoDaFrase = (frase: string) => [...frase].some(acentoDe)

/** A rodada terminou certa. */
export function rodadaCerta(faixa: AgeBand, frase: string): Fala {
  if (faixa === 'faisca') {
    const numeros = eNumero(frase.charAt(0))
    if (frase.length === 1)
      return [
        numeros
          ? `Isso! Você achou o número ${frase}.`
          : `Isso! Você achou a letra ${frase.toUpperCase()}.`,
      ]
    return [numeros ? 'Isso! Você achou todos os números.' : 'Isso! Você achou todas as letras.']
  }
  const palavra = ePalavra(frase)
  const apoio = comentario(frase)
  if (faixa === 'explorador') return [`Isso! Você escreveu “${frase}”.`, apoio]
  if (faixa === 'construtor')
    return [
      palavra ? `Isso! A palavra “${frase}” está certinha.` : 'Isso! O texto está certinho.',
      apoio,
    ]
  if (faixa === 'inventor')
    return [`Certo. Você escreveu “${frase}”${/[.!?]$/.test(frase) ? '' : '.'}`, apoio]
  return [palavra ? `A palavra “${frase}” está certa.` : 'O texto está certo.', apoio]
}

const QUANTAS = ['', 'uma', 'duas', 'três', 'quatro', 'cinco']
const QUANTOS = ['', 'um', 'dois', 'três', 'quatro', 'cinco']
/** A última rodada da aula: fala de todas. */
export function aulaCerta(faixa: AgeBand, frases: readonly string[]): Fala {
  const n = frases.length
  if (n < 2 || n > 5) return rodadaCerta(faixa, frases.at(-1) ?? '')
  if (faixa === 'faisca') {
    if (frases.every((f) => f.length === 1 && eLetra(f)))
      return [`Isso! Você achou as ${QUANTAS[n]} letras.`]
    if (frases.every((f) => f.length === 1)) return [`Isso! Você achou os ${QUANTOS[n]} números.`]
    return [`Isso! Você fez as ${QUANTAS[n]} rodadas.`]
  }
  const palavras = frases.every(ePalavra)
  const nome = palavras ? `as ${QUANTAS[n]} palavras` : `os ${QUANTOS[n]} textos`
  if (faixa === 'explorador')
    return [`Isso! Você escreveu ${nome}.`, 'Quer fazer de novo ou seguir?']
  const Nome = nome.charAt(0).toUpperCase() + nome.slice(1)
  const estao = `${Nome} estão ${palavras ? 'certas' : 'certos'}.`
  return [
    faixa === 'construtor' ? `Isso! ${estao}` : faixa === 'inventor' ? `Certo. ${estao}` : estao,
  ]
}

/** O fim do treino no Meu Computador. */
export function treinoCerto(faixa: AgeBand, frase: string): Fala {
  if (faixa === 'faisca')
    return [eNumero(frase.charAt(0)) ? 'Isso! Quer outro número?' : 'Isso! Quer outra letra?']
  if (faixa === 'explorador') return ['Isso! Você escreveu tudo.', 'Quer fazer de novo ou seguir?']
  if (faixa === 'construtor')
    return ['Isso! O texto está certinho.', 'Quer fazer de novo ou seguir?']
  return [
    faixa === 'inventor' ? 'Certo. O texto está completo.' : 'O texto está completo.',
    'Faça de novo ou siga para a próxima frase.',
  ]
}

/** As duas teclas que mais trocaram, para "Para treinar mais". */
export function teclasParaTreinar(
  contagens: readonly Record<string, readonly [certas: number, trocas: number]>[],
  quantas = 2,
): string[] {
  const trocas = new Map<string, number>()
  for (const contagem of contagens)
    for (const [c, [, n]] of Object.entries(contagem)) {
      const k = c === ' ' ? 'Espaço' : c.toUpperCase()
      if (n) trocas.set(k, (trocas.get(k) ?? 0) + n)
    }
  return [...trocas]
    .sort((a, b) => b[1] - a[1])
    .slice(0, quantas)
    .map(([k]) => k)
}
export const juntas = (teclas: readonly string[]) =>
  teclas.length < 2 ? (teclas[0] ?? '') : `${teclas.slice(0, -1).join(', ')} e ${teclas.at(-1)}`
