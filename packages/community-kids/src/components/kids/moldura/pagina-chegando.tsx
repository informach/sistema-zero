'use client'

import { Espera } from '@sistemazero/member-shell/components/kids'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { voltaDuranteAbertura } from '../explorador/volta-ao-mapa'
import { KidsBand } from '../kids-band'
import { CREATORS_WALL_HREF, FRASE_DO_MURAL } from '../nav'
import { AltoDaPagina, type Volta } from './alto-da-pagina'
import { DEMORA, RetomarKids, Saidas, useRelogioDaEspera } from './esperas'
import { useFaixa, useJovem } from './faixa'
import { altoDoCaminho, aulaDoCaminho, lugarDoCaminho } from './lugares'

const recarregar = () => window.location.reload()

/** O título (e o Voltar, já funcionando) da página que chega, com a espera na cor dela. */
function Chegando({ caminho, origem }: { caminho: string; origem?: Volta | null }) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const { demorando, jaVista } = useRelogioDaEspera()
  const { cor, icone, abrindo } = lugarDoCaminho(caminho, faixa)
  const { titulo, voltar } = altoDoCaminho(caminho, faixa)
  const demora = DEMORA[jovem ? 'jovem' : 'crianca']
  const frase = demorando
    ? demora.titulo
    : caminho.startsWith('/bibliotecas/atividade/')
      ? 'Abrindo a atividade'
      : `Abrindo ${abrindo}`
  return (
    <KidsBand
      tone="creme"
      innerClassName="flex min-h-[calc(100dvh-var(--kids-barra))] flex-col gap-(--fx-vao)"
    >
      {/* O painel de Apoios vive no cabeçalho da página. Uma cópia aqui
          descartaria o pedido da criança assim que a página chegasse. */}
      <AltoDaPagina
        semApoios
        titulo={titulo}
        frase={caminho === CREATORS_WALL_HREF ? FRASE_DO_MURAL : undefined}
        fala={titulo ? [titulo] : null}
        voltar={origem === undefined ? voltar : origem}
      />
      <Espera
        cor={cor}
        icone={icone}
        jaVista={jaVista}
        titulo={frase}
        ouvir={demorando ? [`${frase}.`, demora.frase] : [frase]}
        acoes={demorando ? <Saidas tentarDeNovo={recarregar} /> : null}
      >
        {demorando ? demora.frase : null}
      </Espera>
    </KidsBand>
  )
}

function ChegandoNaAtividade({ caminho }: { caminho: string }) {
  const busca = useSearchParams()
  return <Chegando caminho={caminho} origem={voltaDuranteAbertura(busca) ?? undefined} />
}

/**
 * Qualquer página do Kids chegando, pelo endereço. O menu e o título já aparecem; só o miolo espera.
 * A aula usa a mesma espera da retomada, que vem logo depois: as duas são uma só para quem olha.
 */
export function PaginaChegando() {
  const caminho = usePathname() ?? '/'
  if (caminho.startsWith('/bibliotecas/atividade/')) {
    return (
      <Suspense fallback={<Chegando caminho={caminho} origem={null} />}>
        <ChegandoNaAtividade caminho={caminho} />
      </Suspense>
    )
  }
  const curso = aulaDoCaminho(caminho)
  if (!curso) return <Chegando caminho={caminho} />
  return <RetomarKids estado="lendo" aula="" voltar={curso} tentarDeNovo={recarregar} />
}
