import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import type { SceneJeitoVersaoPublicada } from './versao-publicada'

/**
 * A versão publicada (`jeito-versao-publicada`, Aula 8 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da `jeito-folha-quadros`. Antes de cada teste a fala
 * pergunta e diz o que olhar; o que aconteceu só aparece na fala de DEPOIS dele. As chaves começam
 * com `jeito-versao-publicada-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-versao-publicada.tsx`):
 * "Enviar e compartilhar", "Enter" e "Pedra bate na nave". A frase da vitória é uma escolha ("troque a frase").
 * ⚠️ Cada convite cabe em qualquer estado (o da atualização pede a frase diferente antes; o do
 * teste começa pelo Enter). São 18 falas.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DA_PUBLICADA = [
  'snapshot',
  'change-not-published',
  'republish-updates',
  'full-test-path',
] as const
type MetaDaPublicada = (typeof METAS_DA_PUBLICADA)[number]

const CURTO: Record<MetaDaPublicada, string> = {
  snapshot: 'copia',
  'change-not-published': 'muda',
  'republish-updates': 'atualiza',
  'full-test-path': 'teste',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDaPublicada, string> = {
  snapshot:
    'O Mural guardou uma cópia do jogo do projeto, igualzinha, do jeito que estava na hora de compartilhar.',
  'change-not-published':
    'A frase mudou no projeto, e o Mural continuou com a frase de antes: a cópia do Mural não muda sozinha.',
  'republish-updates':
    'Com a versão nova enviada e compartilhada outra vez, a cópia do Mural trocou pela versão de agora, com a frase nova.',
  'full-test-path':
    'A abertura esperou o Enter, a partida contou os acertos e as vidas, o resultado apareceu e o Enter recomeçou com zero acertos e três vidas.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDaPublicada, string> = {
  snapshot:
    'O que o Mural guarda? Clique em Enviar e compartilhar e compare o projeto com o Mural.',
  'change-not-published':
    'E se o projeto mudar depois de compartilhar? Com o jogo no Mural, troque a frase da vitória do projeto e compare com o Mural.',
  'republish-updates':
    'Como levar a mudança para o Mural? Com a frase do projeto diferente da do Mural, clique em Enviar e compartilhar e compare outra vez.',
  'full-test-path':
    'Tudo funciona junto? Clique em Enter, jogue até a vitória ou o fim de jogo e clique em Enter de novo. Olhe a abertura, a partida, o resultado e o recomeço.',
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DA_PUBLICADA.flatMap((visto) =>
    METAS_DA_PUBLICADA.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-versao-publicada-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DA_PUBLICADA.map((meta) => [`jeito-versao-publicada-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_VERSAO_PUBLICADA_SPEECH: Readonly<Record<string, string>> = {
  'jeito-versao-publicada-start':
    'O projeto está de um lado, e o Mural, do outro, ainda vazio. O que você acha que o Mural guarda quando você compartilha? Clique em Enviar e compartilhar e compare o projeto com o Mural.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-versao-publicada-complete':
    'Você testou tudo. Compartilhar guarda uma cópia do jogo daquele instante; mudar o projeto não muda o Mural, e enviar a versão nova e compartilhar outra vez troca a cópia pela versão de agora. E a partida inteira, da abertura ao recomeço, mostra se tudo funciona junto. Pode continuar testando quando quiser.',
}

type Publicada = Pick<SceneJeitoVersaoPublicada, 'frase' | 'mural' | 'versao' | 'tela' | 'last'>

/** Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor. */
export function testesDaPublicadaAgora(v: Publicada): MetaDaPublicada[] {
  const testes: MetaDaPublicada[] = []
  if (v.last === 'publicar') testes.push(v.versao === 1 ? 'snapshot' : 'republish-updates')
  if (v.last === 'frase' && v.mural !== null && v.mural !== v.frase)
    testes.push('change-not-published')
  if (v.last === 'enter' && v.tela === 'inicio') testes.push('full-test-path')
  return testes
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta. Fora disso, a fala pede o próximo teste.
 */
export function jeitoVersaoPublicadaGuidance(
  state: Pick<SceneState, 'jeitoVersaoPublicada' | 'evidence'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const v = state.jeitoVersaoPublicada
  const falta = METAS_DA_PUBLICADA.find((meta) => !feita(meta))
  if (!falta) return 'jeito-versao-publicada-complete'
  const agora = testesDaPublicadaAgora(v).filter(viu)[0]
  if (agora && agora !== falta) return `jeito-versao-publicada-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'snapshot' && v.mural === null && !METAS_DA_PUBLICADA.some(viu))
    return 'jeito-versao-publicada-start'
  return `jeito-versao-publicada-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_VERSAO_PUBLICADA: GuiaLivre = {
  speech: JEITO_VERSAO_PUBLICADA_SPEECH,
  guidance: (state, has, activity) =>
    jeitoVersaoPublicadaGuidance(state, metaFeita(activity, [...METAS_DA_PUBLICADA], has), has),
}
