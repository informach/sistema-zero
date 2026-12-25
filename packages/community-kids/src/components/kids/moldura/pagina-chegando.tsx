'use client'

import { Espera } from '@sistemazero/member-shell/components/kids'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { KidsBand } from '../kids-band'
import { AltoDaPagina } from './alto-da-pagina'
import { DEMORA, RetomarKids, Saidas, useRelogioDaEspera } from './esperas'
import { useFaixa, useJovem } from './faixa'
import { altoDoCaminho, aulaDoCaminho, lugarDoCaminho } from './lugares'

const recarregar = () => window.location.reload()

/** O título (e o Voltar, já funcionando) da página que chega, com a espera na cor dela. */
function Chegando({ caminho, area }: { caminho: string; area?: string }) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const { demorando, jaVista } = useRelogioDaEspera()
  const { cor, icone, abrindo } = lugarDoCaminho(caminho, faixa)
  const { titulo, voltar } = altoDoCaminho(caminho, faixa)
  const demora = DEMORA[jovem ? 'jovem' : 'crianca']
  const frase = demorando ? demora.titulo : `Abrindo ${abrindo}`
  return (
    <KidsBand
      tone="creme"
      innerClassName={cn(
        'flex min-h-[calc(100dvh-var(--kids-barra))] flex-col gap-(--fx-vao)',
        area,
      )}
    >
      <AltoDaPagina titulo={titulo} fala={titulo ? [titulo] : null} voltar={voltar} />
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

/**
 * Qualquer página do Kids chegando, pelo endereço. O menu e o título já aparecem; só o miolo espera.
 * A aula usa a mesma espera da retomada, que vem logo depois: as duas são uma só para quem olha.
 */
export function PaginaChegando({
  area,
}: {
  /** A faixa da página, quando ela é mais larga que as outras. */
  area?: string
}) {
  const caminho = usePathname() ?? '/'
  const curso = aulaDoCaminho(caminho)
  if (!curso) return <Chegando caminho={caminho} area={area} />
  return <RetomarKids estado="lendo" aula="" voltar={curso} tentarDeNovo={recarregar} />
}
