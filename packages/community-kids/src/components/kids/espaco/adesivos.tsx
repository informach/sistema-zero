import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import {
  Botao,
  Cartao,
  type CorDeFuncao,
  Figura,
  tinta,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Star } from 'lucide-react'
import Link from 'next/link'
import { Parte } from '../moldura/parte'

/** Os cursos das trilhas da pessoa, uma vez cada: as estrelas e os adesivos saem daqui. */
export function cursosDasTrilhas(view: LearnerTracksView | null) {
  if (!view) return []
  const vistos = new Set<string>()
  return [...view.official, ...view.free, ...view.review]
    .flatMap((trilha) => trilha.items)
    .filter((item) => {
      if (item.kind !== 'course' || vistos.has(item.id)) return false
      vistos.add(item.id)
      return true
    })
}

const GANHE = 'Faça uma aula e ganhe um adesivo!'

/** Antes do primeiro curso feito: o que falta para ganhar o primeiro adesivo. */
export function PrimeiroAdesivo() {
  return (
    <Cartao como="section" aria-labelledby="primeiro-adesivo" className="kz-chamada">
      <Figura>
        <Zappy pose="happy" />
      </Figura>
      <h2 id="primeiro-adesivo" className="kz-secao">
        {GANHE}
      </h2>
      <ZappyOuvirButton textos={[GANHE]} compacto />
      <Botao como={Link} href="/trilhas" prefetch={false} papel="seguir">
        Vamos!
      </Botao>
    </Cartao>
  )
}

const CORES: readonly CorDeFuncao[] = ['roxo', 'laranja', 'azul', 'verde', 'rosa', 'teal']
const LUGARES = 6

/** Um adesivo por curso feito. Os lugares vazios mostram que ainda dá para ganhar mais. */
export function Adesivos({ cursos }: { cursos: ReturnType<typeof cursosDasTrilhas> }) {
  if (!cursos.length) return null
  const feitos = cursos.filter((curso) => curso.done)
  const vagos = Math.max(0, Math.min(LUGARES, cursos.length) - feitos.length)
  return (
    <Cartao className="kz-parte-no-cartao">
      <Parte
        id="meus-adesivos"
        titulo="Meus adesivos"
        ouvir={['Meus adesivos', 'Cada curso que você termina vira um adesivo.']}
      >
        <ul className="kz-adesivos">
          {feitos.map((curso, i) => (
            <li key={curso.id}>
              {curso.coverImageUrl ? (
                <img src={curso.coverImageUrl} alt="" loading="lazy" />
              ) : (
                <span aria-hidden style={tinta(CORES[i % CORES.length] ?? 'roxo')}>
                  <Star />
                </span>
              )}
              {curso.title}
            </li>
          ))}
          {Array.from({ length: vagos }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: os lugares vazios são todos iguais
            <li key={`vago-${i}`} data-falta="" aria-hidden>
              <span>
                <Star />
              </span>
            </li>
          ))}
        </ul>
      </Parte>
    </Cartao>
  )
}
