import type { AgeBand } from '@sistemazero/core/age-bands'
import { TelaDaFerramenta } from '@sistemazero/ui/kids'
import { VozDaFerramenta } from '@sistemazero/ui/kids/galeria'
import type { JSX, KeyboardEvent, ReactNode } from 'react'
import type { MoldaPlatformListen } from '../../appContext'

/** As faixas desta oficina: o Realizador usa a original (`SceneWorkshop`). */
export type FaixaDaOficina = Exclude<AgeBand, 'realizador'>

// Cada faixa soma ao que a anterior já tem.
const EXPLORADOR = 'mld-fx--explorador'
const CONSTRUTOR = `${EXPLORADOR} mld-fx--construtor`
const INVENTOR = `${CONSTRUTOR} mld-fx--inventor`
const ARQUITETO = `${INVENTOR} mld-fx--arquiteto`
const FAIXA: Record<FaixaDaOficina, string> = {
  faisca: '',
  explorador: EXPLORADOR,
  construtor: CONSTRUTOR,
  inventor: INVENTOR,
  arquiteto: ARQUITETO,
  visionario: `${ARQUITETO} mld-fx--visionario`,
}

/**
 * O Molda com um modelo aberto, da Faísca ao Visionário: a barra, a linha do trabalho (as peças, a
 * mesa e a coluna da direita) e o rodapé, de ponta a ponta. O painel aberto fica no lugar da coluna
 * da direita, e é nesse mesmo lugar que a ajuda da plataforma abre.
 */
export function TelaDoMolda({
  faixa,
  nome,
  tema,
  listen,
  barra,
  avisos,
  rodape,
  janelas,
  onKeyDown,
  children,
}: {
  faixa: FaixaDaOficina
  nome: string
  tema: 'light' | 'dark'
  /** O Ouvir da plataforma dentro da aula. */
  listen?: MoldaPlatformListen
  barra: ReactNode
  /** O que não foi guardado, embaixo da barra. */
  avisos?: ReactNode
  rodape?: ReactNode
  janelas?: ReactNode
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
  children: ReactNode
}): JSX.Element {
  return (
    <VozDaFerramenta daAula={listen}>
      <TelaDaFerramenta
        nome={nome}
        medeAltura
        data-molda-theme={tema}
        data-mld-faixa={faixa}
        onKeyDown={onKeyDown}
        className={`mld-fx ${FAIXA[faixa]}`}
        barra={barra}
        avisos={avisos}
        rodape={rodape}
        janelas={janelas}
      >
        {children}
      </TelaDaFerramenta>
    </VozDaFerramenta>
  )
}
