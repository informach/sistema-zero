import {
  Cartaz,
  Desenho,
  Estrelas,
  Foto,
  Ladrilho,
  Linha,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Bell,
  Blocks,
  Calculator,
  Check,
  CircleHelp,
  Clock,
  Coins,
  Copy,
  Film,
  Lock,
  Map as Mapa,
  Pencil,
  Percent,
  Play,
  Puzzle,
  Route,
  Search,
  Star,
  Wallet,
} from 'lucide-react'
import Link from '@/components/kids/learning-link'
import { areaDaTrilha } from '@/lib/aprender'
import { cn } from '@/lib/cn'
import type { AulaDoCurso } from '@/lib/curso'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import type { ParteDaAula } from '@/lib/partes-da-aula'
import { arteDoCurso, capaDoCurso, miniaturaDaFaisca } from './capa'

const desenhosPorMateria = new Map([
  ['educacao-financeira', [Coins, Wallet, Pencil, Search, Percent, Calculator]],
  ['matematica', [Calculator, Blocks, Puzzle, Pencil]],
  ['computacao', [Mapa, Route, Copy, Bell, CircleHelp, Film]],
])

const minutos = (n: number | null) => (n ? (n === 1 ? '1 minuto' : `${n} minutos`) : null)

/** O visto da feita, o play da de agora ou o número. O estado também vai escrito. */
function Marca({ aula, estrela }: { aula: AulaDoCurso; estrela?: boolean }) {
  if (aula.estado === 'feita') return <Ladrilho icone={Check} cor="amarelo" />
  if (aula.estado === 'agora') return <Ladrilho icone={Play} cor="verde" />
  if (estrela) return <Ladrilho icone={Star} cor="cinza" />
  return (
    <span aria-hidden className="kz-aula-numero">
      {aula.numero}
    </span>
  )
}

function SeloDaAula({ aula }: { aula: AulaDoCurso }) {
  if (aula.estado === 'feita')
    return (
      <Selo tipo="feito" icone={Check}>
        Feita
      </Selo>
    )
  if (aula.estado === 'agora')
    return (
      <Selo tipo="agora" icone={Play}>
        Agora
      </Selo>
    )
  return <Selo icone={aula.estado === 'trancada' ? Lock : Clock}>Depois</Selo>
}

/** Do Construtor em diante: uma linha por aula. A que ainda não abre diz qual vem antes. */
export function AulaEmLinha({ aula, raiz }: { aula: AulaDoCurso; raiz: string }) {
  const { estado } = aula
  const tempo = minutos(aula.minutos)
  if (estado === 'trancada')
    return (
      <Linha
        figura={<Marca aula={aula} />}
        nome={aula.titulo}
        frase={aula.anterior ? `Abre depois de “${aula.anterior}”` : 'Abre depois da aula anterior'}
        lado={<Desenho icone={Lock} />}
      />
    )
  return (
    <Linha
      como={Link}
      href={`${raiz}/${encodeURIComponent(aula.id)}`}
      prefetch={false}
      aria-current={estado === 'agora' ? 'step' : undefined}
      className={estado === 'agora' ? 'kz-aula-agora' : undefined}
      figura={<Marca aula={aula} />}
      nome={aula.titulo}
      frase={estado === 'feita' ? ['Feita', tempo].filter(Boolean).join(' · ') : tempo}
      lado={
        estado === 'feita' ? (
          <b className="text-(--sz-action)">Rever</b>
        ) : estado === 'agora' ? (
          <SeloDaAula aula={aula} />
        ) : null
      }
    />
  )
}

/** Até o Explorador: um cartão por aula, com a capa do curso e o Ouvir. */
export function AulaEmCartao({
  aula,
  raiz,
  capa,
  area,
  partes,
  comEstrelas,
}: {
  aula: AulaDoCurso
  raiz: string
  capa: string | null
  area: string | null
  /** Só na aula de agora. */
  partes: readonly ParteDaAula[]
  /** Na Faísca, quanto já foi feito são estrelas, sem frase. */
  comEstrelas: boolean
}) {
  const { estado } = aula
  const partesFeitas = partes.filter((parte) => parte.estado === 'feito').length
  const frase =
    estado === 'trancada'
      ? `Termine a aula ${aula.numero - 1} primeiro.`
      : estado === 'feita'
        ? 'Abra para rever'
        : partes.length
          ? `Parte ${Math.min(partesFeitas + 1, partes.length)} de ${partes.length}`
          : minutos(aula.minutos)
  const materia = areaDaTrilha(area)
  const icone = desenhosPorMateria.get(area ?? '')?.[aula.numero - 1] ?? materia.icone
  const imagem =
    capa ??
    (comEstrelas
      ? capaDoCurso(miniaturaDaFaisca(aula.titulo, area) ?? arteDoCurso('faisca', area, null))
      : null)
  const cartaz = {
    foto: (
      <Foto
        src={imagem}
        figura={<Ladrilho cor={materia.cor} icone={icone} />}
        className={cn(
          !imagem && `kz-aula-foto--${materia.cor}`,
          !comEstrelas && estado === 'trancada' && imagem && 'opacity-45 grayscale',
        )}
      />
    ),
    marca: <Marca aula={aula} estrela={comEstrelas} />,
    nome: aula.titulo,
    frase: comEstrelas ? null : frase,
    lado: (
      <ZappyOuvirButton
        textos={[`Aula ${aula.numero}: ${aula.titulo}.`, comEstrelas ? '' : (frase ?? '')]}
        rotulo={`Ouvir ${aula.titulo}`}
        compacto
      />
    ),
    className: estado === 'agora' ? 'kz-aula-agora' : undefined,
    children: comEstrelas ? (
      <>
        <Estrelas
          acesas={
            estado === 'feita'
              ? 3
              : partes.length
                ? estrelasDoCurso(partesFeitas, partes.length)
                : 0
          }
        />
        <span className="sr-only">
          {estado === 'feita' ? 'Feita' : estado === 'agora' ? 'Agora' : 'Depois'}
          {estado === 'trancada' ? `. ${frase}` : ''}
        </span>
      </>
    ) : (
      <SeloDaAula aula={aula} />
    ),
  }
  return (
    <li aria-current={estado === 'agora' ? 'step' : undefined}>
      {estado === 'trancada' ? (
        <Cartaz {...cartaz} />
      ) : (
        <Cartaz
          {...cartaz}
          como={Link}
          href={`${raiz}/${encodeURIComponent(aula.id)}`}
          prefetch={false}
        />
      )}
    </li>
  )
}
