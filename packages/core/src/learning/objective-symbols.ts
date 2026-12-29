import type { CenaIcon } from '../cena-art/icons'
import type { CenaDeed, CenaResultStep, CenaVivaResultRule } from './cena-viva-result'
import type { ProjectBlockPattern, SectionObjectiveRule } from './section-progression'

/**
 * Um objetivo contado em figuras, para quem ainda não lê a frase: o personagem e a figura do bloco,
 * as mesmas que a criança vê no Estúdio. "O gato pula quando você toca nele" vira gato, toque e pulo.
 *
 * As figuras repetem o que a frase já diz. O que a criança precisa descobrir (a seta, quantas casas,
 * quantas vezes) continua só na regra, que o navegador nunca recebe.
 */
export type ObjectiveSymbol = CenaIcon | `pronta:${string}`

const NO_MAXIMO = 5

const DO_FEITO: Readonly<Record<CenaDeed, CenaIcon>> = {
  walk: 'pegadas',
  jump: 'pular',
  meet: 'encostar',
  star: 'acrescentarEstrelas',
  sound: 'alto',
  note: 'nota',
  face: 'feliz',
  hide: 'sumir',
  'return-after-wait': 'esperar',
  'return-elsewhere': 'aparecer',
  'light-on': 'luzAcesa',
  'light-off': 'luzApagada',
  finish: 'fim',
  stop: 'alvo',
}

/** `sz_cv_andar` e `sz_frame_cv_tocar`, sem o prefixo. */
const DO_BLOCO: Readonly<Record<string, CenaIcon>> = {
  comecar: 'bandeira',
  tocar: 'toque',
  encostar: 'encostar',
  juntar: 'estrela',
  acender: 'luzAcesa',
  cena: 'cena',
  sinal: 'receberSinal',
  andar: 'pegadas',
  pular: 'pular',
  ir_ate: 'alvo',
  voltar: 'casa',
  desenho: 'poses',
  virar: 'virar',
  falar: 'fala',
  som: 'alto',
  nota: 'nota',
  repetir: 'repetir',
  sempre: 'sempre',
  esperar: 'esperar',
  se: 'se',
  repetir_ate: 'repetirAte',
  iniciar_estrelas: 'iniciarEstrelas',
  acrescentar_estrelas: 'acrescentarEstrelas',
  retirar_estrelas: 'retirarEstrelas',
  reiniciar_estrelas: 'reiniciarEstrelas',
  enviar_sinal: 'enviarSinal',
  mudar_cena: 'cena',
  fim: 'fim',
}

/** Os blocos em que a figura é a própria escolha, que a frase do objetivo já diz ("some", "cresce"). */
const DA_ESCOLHA: Readonly<Record<string, Readonly<Record<string, CenaIcon>>>> = {
  cara: { feliz: 'feliz', triste: 'triste', bravo: 'bravo', surpreso: 'surpreso' },
  mostrar: { aparecer: 'aparecer', sumir: 'sumir' },
  tamanho: { crescer: 'crescer', diminuir: 'diminuir' },
  luz: { acender: 'luzAcesa', apagar: 'luzApagada' },
}

const nomeDoBloco = (tipo: string) => /^sz_(?:frame_)?cv_(.+)$/.exec(tipo)?.[1]

function figuraDoBloco(bloco: ProjectBlockPattern): CenaIcon | undefined {
  const nome = nomeDoBloco(bloco.blockType)
  if (!nome) return undefined
  const escolhas = DA_ESCOLHA[nome]
  if (!escolhas) return DO_BLOCO[nome]
  const escolha = Object.values(bloco.fields ?? {}).find(
    (valor): valor is string => typeof valor === 'string' && valor in escolhas,
  )
  return escolha ? escolhas[escolha] : undefined
}

/** Quantos passos formam o trecho que se repete: "anda e pula" três vezes é um trecho de dois. */
function trecho(passos: readonly CenaResultStep[]): number {
  for (let tamanho = 1; tamanho <= passos.length / 2; tamanho++)
    if (
      passos.length % tamanho === 0 &&
      passos.every((passo, i) => passo.does === passos[i % tamanho]?.does)
    )
      return tamanho
  return passos.length
}

function doResultado({ start = [], tap }: CenaVivaResultRule): ObjectiveSymbol[] {
  const simbolos: ObjectiveSymbol[] = []
  let quem: string | undefined
  const personagem = (nome?: string) => {
    if (!nome?.startsWith('pronta:') || nome === quem) return
    quem = nome
    simbolos.push(nome as `pronta:${string}`)
  }
  const passos = tap?.steps ?? start
  if (tap) {
    personagem(tap.who)
    simbolos.push('toque')
  }
  const tamanho = trecho(passos)
  for (const [i, passo] of passos.slice(0, tamanho).entries()) {
    personagem(passo.who)
    if (i === 0 && tamanho < passos.length) simbolos.push('repetir')
    simbolos.push(DO_FEITO[passo.does])
    if (passo.near?.startsWith('pronta:')) simbolos.push(passo.near as `pronta:${string}`)
  }
  return simbolos
}

/** As figuras de um objetivo, na ordem da frase. Vazio quando a regra não é da Cena Viva. */
export function projectObjectiveSymbols(rule: SectionObjectiveRule): ObjectiveSymbol[] {
  if (rule.type === 'cenaVivaResult') return doResultado(rule).slice(0, NO_MAXIMO)
  if (rule.type !== 'usesBlock' || rule.count === 0) return []
  const figura = figuraDoBloco(rule)
  if (!figura) return []
  const dentro = rule.withinBlock && figuraDoBloco({ blockType: rule.withinBlock })
  return dentro ? [dentro, figura] : [figura]
}
