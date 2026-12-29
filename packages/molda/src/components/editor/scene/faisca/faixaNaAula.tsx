/**
 * A tela da faixa dentro do bloco de aula (`FAIXA_NA_AULA`, decisão de 17/12/2026: os blocos de aula
 * de todas as faixas usam a tela da faixa de quem estuda). O `<MoldaLesson>` põe o provedor; fora da
 * aula não há provedor e tudo vale.
 *
 * TODA casca de faixa (Faísca ao Arquiteto) lê daqui o que a aula permite:
 * - `pode(família)`: o portão de ferramentas de sempre (`useMoldaToolAccess`, que o `<MoldaLesson>`
 *   alimenta com `allowTools` × `toolAccess`). Peças: `model.pieces`; cor: `model.finish`/
 *   `paint.brush`; Animar: `animate.create`; ponto de giro: `model.pivot`; malha e puxar:
 *   `model.components`; espelho: `model.mirror`; arquivos: `files.export`/`files.import`. Ação de
 *   família trancada SOME da casca (nunca aparece desligada), como na oficina comum.
 * - `aoTerminar`: na aula, o "Pronto!" da faixa envia o bloco (`true` = enviado, mostra a festa).
 * - Sem "Trazer de volta" na aula: trocaria o modelo do bloco por outro (o id do bloco é fixo).
 * - `listen`: o Ouvir da plataforma (a voz do Zappy, só no Kids). Na aula não há `MoldaApp`, então
 *   o host do bloco o passa por aqui; só frases da plataforma, nunca texto da criança.
 *
 * O bloco só olhando (`readOnly`) não chega aqui: o `SceneWorkshopHost` abre a oficina comum.
 */
import type { LessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import { createContext, type JSX, type ReactNode, useContext, useMemo } from 'react'
import type { MoldaToolFamilyId } from '../../../../core/toolFamilies'
import type { MoldaPlatformListen } from '../../../appContext'
import { useMoldaToolAccess } from '../../../toolAccess'

export interface MoldaFaixaNaAulaValue {
  naAula: boolean
  aoTerminar?: () => Promise<boolean>
  listen?: MoldaPlatformListen
  /** A Proposta da parte (Visionário, 18/12/2026; `lessonBrief` do `<MoldaLesson>`). */
  proposta?: LessonBriefView
}

const MoldaFaixaNaAulaContext = createContext<MoldaFaixaNaAulaValue>({ naAula: false })

export function MoldaFaixaNaAulaProvider({
  aoTerminar,
  listen,
  proposta,
  children,
}: {
  aoTerminar?: () => Promise<boolean>
  listen?: MoldaPlatformListen
  proposta?: LessonBriefView | undefined
  children: ReactNode
}): JSX.Element {
  const value = useMemo(
    () => ({
      naAula: true,
      ...(aoTerminar ? { aoTerminar } : {}),
      ...(listen ? { listen } : {}),
      ...(proposta ? { proposta } : {}),
    }),
    [aoTerminar, listen, proposta],
  )
  return (
    <MoldaFaixaNaAulaContext.Provider value={value}>{children}</MoldaFaixaNaAulaContext.Provider>
  )
}

export interface MoldaFaixaNaAula extends MoldaFaixaNaAulaValue {
  pode: (family: MoldaToolFamilyId) => boolean
}

/** Só o que o provedor pôs (sem o portão de ferramentas): o `SceneWorkshopHost` decide a casca por ele. */
export function useMoldaFaixaNaAulaValue(): MoldaFaixaNaAulaValue {
  return useContext(MoldaFaixaNaAulaContext)
}

export function useMoldaFaixaNaAula(): MoldaFaixaNaAula {
  const value = useContext(MoldaFaixaNaAulaContext)
  const access = useMoldaToolAccess()
  return { ...value, pode: (family) => access.can(family) }
}

/**
 * O portão das cascas de faixa: fora da aula tudo vale (a casca não muda nada); na aula, só o que a
 * professora liberou (`pode`). A ação de família trancada SOME (quem chama não desenha o botão).
 * Cor: `model.finish` OU `paint.brush` (pintar a peça inteira é cor e acabamento).
 */
export interface MoldaFaixaPode {
  naAula: boolean
  /** Na aula, o envio do bloco (`true` = enviado, mostra a festa). */
  aoTerminar?: () => Promise<boolean>
  pode: (family: MoldaToolFamilyId) => boolean
  /** Cor da peça (`model.finish` ou `paint.brush`). */
  cor: boolean
  /** Peças: pôr, tirar, mover, girar e tamanho (`model.pieces`). */
  pecas: boolean
  /** Levar a criação para fora (`files.export`): baixar o arquivo, o .glb e a imagem. */
  arquivos: boolean
}

export function useMoldaFaixaPode(): MoldaFaixaPode {
  const aula = useMoldaFaixaNaAula()
  const pode = (family: MoldaToolFamilyId) => !aula.naAula || aula.pode(family)
  return {
    naAula: aula.naAula,
    ...(aula.naAula && aula.aoTerminar ? { aoTerminar: aula.aoTerminar } : {}),
    pode,
    cor: pode('model.finish') || pode('paint.brush'),
    pecas: pode('model.pieces'),
    arquivos: pode('files.export'),
  }
}
