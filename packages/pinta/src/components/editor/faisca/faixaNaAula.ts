/**
 * A tela da faixa dentro do bloco de aula (`FAIXA_NA_AULA`, decisão de 17/12/2026: os blocos de aula
 * de todas as faixas usam a tela da faixa de quem estuda). TODA casca de faixa (vetor e pixel, da
 * Faísca ao Arquiteto) lê daqui o que a aula permite, em vez de olhar o `lesson` por conta própria:
 *
 * - `liberada(id)`: a curadoria da professora (`allowTools` → `useToolCuration`), com os ids do
 *   `core/toolCuration.ts` (vetor: `select|reshape|pan|brush|eraser|fill|pen|rect|ellipse|line|
 *   polygon|star|text|picker`; pixel: `pencil|eraser|fill|recolor|select|line|rect|ellipse|picker|
 *   mirror|flipH|flipV|rotate`). Ferramenta não liberada SOME da casca (nunca aparece travada).
 * - `podeExportar` / `podeRedimensionar`: o que o bloco deixou (`lesson.allowExport/allowResize`).
 *   Sem exportar somem Baixar, Exportar imagem, "Trazer de volta" e os arquivos do painel Arquivo;
 *   sem redimensionar some "Ajustar o quadro ao desenho".
 * - `aoTerminar`: na aula, o "Pronto!" envia o bloco (o `onFinish` do `<PintaLesson>`).
 *
 * Fora da aula tudo vale (`naAula: false`, tudo liberado).
 */
import type { LessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import { useMemo } from 'react'
import { isToolAllowed } from '../../../core/toolCuration'
import { usePintaApp } from '../../appContext'
import { useToolCuration } from '../editorContext'

export interface FaixaNaAula {
  naAula: boolean
  liberada: (toolId: string) => boolean
  podeExportar: boolean
  podeRedimensionar: boolean
  aoTerminar?: () => Promise<boolean>
  /** A Proposta da parte (só na aula, quando o bloco a traz). */
  proposta?: LessonBriefView
}

export function useFaixaNaAula(): FaixaNaAula {
  const { lesson } = usePintaApp()
  const allow = useToolCuration()
  // ⚠️ Fora da aula a curadoria NÃO vale aqui: o Pinta livre do Kids também manda `allowTools` (o
  // `essencialDaFaixa` da Faísca e do Explorador), e a tela da faixa fora da aula não muda.
  // Memorizado: as cascas usam `liberada` em `useMemo`/efeitos.
  return useMemo(
    () => ({
      naAula: !!lesson,
      liberada: (toolId: string) => !lesson || isToolAllowed(allow, toolId),
      podeExportar: !lesson || lesson.allowExport,
      podeRedimensionar: !lesson || lesson.allowResize,
      aoTerminar: lesson?.onFinish,
      ...(lesson?.proposta ? { proposta: lesson.proposta } : {}),
    }),
    [lesson, allow],
  )
}
