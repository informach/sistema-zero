'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type {
  FerramentaDoEstado,
  NaoAbriuDaFaixaProps,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Botao, desde, Janela, Recado } from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Blocks, type LucideIcon, Mail, Map as Mapa } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { KidsBand } from '../kids-band'
import { AltoDaPagina } from './alto-da-pagina'
import { ChamarAdulto } from './chamar-adulto'
import { useCrianca, useFaixa } from './faixa'
import { altoDoCaminho } from './lugares'

/**
 * Algo não abriu: o que houve, o que continua guardado, "Tentar de novo" e UMA outra saída. As
 * telas dizem qual é a saída; daqui sai em que faixas ela vale. Onde não vale, Faísca e Explorador
 * chamam um adulto.
 */
type Saida = Readonly<{
  nome: string
  href: string
  icone: LucideIcon
  de?: AgeBand
  ate?: AgeBand
}>

const SAIDAS = {
  criar: { nome: 'Voltar para Criar', href: '/criar', icone: ArrowLeft, de: 'construtor' },
  aprender: { nome: 'Voltar para Aprender', href: '/trilhas', icone: ArrowLeft, de: 'construtor' },
  equipe: {
    nome: 'Falar com a equipe',
    href: '/recados',
    icone: Mail,
    de: 'explorador',
    ate: 'explorador',
  },
  jogos: { nome: 'Ver meus jogos', href: '/estudio', icone: Blocks, de: 'explorador' },
} as const satisfies Record<string, Saida>

type NomeDaSaida = keyof typeof SAIDAS

function OutraSaida({ saida }: { saida?: NomeDaSaida | Saida }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const qual: Saida | undefined = typeof saida === 'string' ? SAIDAS[saida] : saida
  // Sem faixa conhecida, vale a do meio.
  const minha = faixa ?? 'construtor'
  const vale = qual && desde(minha, qual.de ?? 'faisca') && (!qual.ate || desde(qual.ate, minha))
  if (!vale) return crianca ? <ChamarAdulto /> : null
  return (
    <Botao como={Link} papel="outro" icone={qual.icone} href={qual.href} prefetch={false}>
      {qual.nome}
    </Botao>
  )
}

type DaFalha = {
  titulo: string
  /** O que continua guardado. Sai no Ouvir: só frase da plataforma. */
  frase?: string
  saida?: NomeDaSaida | Saida
  /**
   * Sem ele, a página é relida no servidor. Quando a falha é estado de um componente do navegador
   * isso não basta (`router.refresh()` conserva o estado): passe a sua releitura.
   */
  tentarDeNovo?: () => void
}

export function NaoAbriu({
  titulo,
  frase = 'O que você fez continua guardado.',
  saida,
  tentarDeNovo,
  daPagina,
  className,
  nivel,
}: DaFalha & {
  /** A falha é da página inteira, e não de um pedaço dela. */
  daPagina?: boolean
  className?: string
  nivel?: 'h1' | 'h2' | 'h3'
}) {
  const router = useRouter()
  const [tentando, tentar] = useTransition()
  return (
    <Recado
      falha
      className={className}
      daPagina={daPagina}
      nivel={nivel}
      titulo={titulo}
      ouvir={frase ? [`${titulo}.`, frase] : [titulo]}
      acoes={
        <>
          <Botao
            papel="denovo"
            ocupado={tentando && 'Tentando de novo'}
            onClick={tentarDeNovo ?? (() => tentar(() => router.refresh()))}
          >
            Tentar de novo
          </Botao>
          <OutraSaida saida={saida} />
        </>
      }
    >
      {frase}
    </Recado>
  )
}

/** A página inteira não veio: o título e o Voltar ficam, e o recado entra no lugar do resto. */
export function PaginaNaoVeio({ pagina, ...falha }: DaFalha & { pagina?: string }) {
  const faixa = useFaixa()
  const caminho = usePathname() ?? '/'
  const alto = altoDoCaminho(caminho, faixa)
  const titulo = pagina ?? alto.titulo ?? alto.parte
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina titulo={titulo} fala={titulo ? [titulo] : null} voltar={alto.voltar} />
      <NaoAbriu {...falha} daPagina nivel={titulo ? 'h2' : 'h1'} />
    </KidsBand>
  )
}

/** O que cada ferramenta diz quando não abre: o nome dela e o que continua guardado. */
const FERRAMENTA: Readonly<Record<FerramentaDoEstado, { titulo: string; guardado: string }>> = {
  estudio: { titulo: 'O Estúdio não abriu agora', guardado: 'Seus jogos continuam guardados.' },
  pinta: { titulo: 'O Pinta não abriu agora', guardado: 'Seus desenhos continuam guardados.' },
  molda: { titulo: 'O Molda não abriu agora', guardado: 'Seus modelos continuam guardados.' },
  cenarios: { titulo: 'Os cenários não abriram agora', guardado: 'Eles continuam guardados.' },
  pensa: { titulo: 'O Pensa não abriu agora', guardado: 'Suas ideias continuam guardadas.' },
  sonora: { titulo: 'O Sonora não abriu agora', guardado: 'Suas músicas continuam guardadas.' },
  jogo: { titulo: 'O jogo não abriu agora', guardado: 'O que você fez continua guardado.' },
}
const daFerramenta = (ferramenta: FerramentaDoEstado) => {
  const { titulo, guardado } = FERRAMENTA[ferramenta]
  return { titulo, frase: `Pode ser a internet. ${guardado}` }
}

/** Não deu para conferir se a ferramenta abre para esta pessoa. Não é o mesmo que estar fechada. */
export function FerramentaNaoAbriu({ ferramenta }: { ferramenta: FerramentaDoEstado }) {
  return <PaginaNaoVeio {...daFerramenta(ferramenta)} saida="criar" />
}

export function MeuComputadorNaoAbriu() {
  return (
    <PaginaNaoVeio
      pagina="Meu Computador"
      titulo="O Meu Computador não abriu agora"
      frase="Não conseguimos conferir a sua faixa."
      saida="criar"
    />
  )
}

/** Um editor, um jogo ou um bloco da aula que não carregou, dentro da tela que o chamou. */
export function NaoAbriuKids({
  aoFecharJanela,
  ferramenta = 'jogo',
  titulo,
  detalhe,
  tentarDeNovo,
}: Omit<NaoAbriuDaFaixaProps, 'padrao'>) {
  const dela = daFerramenta(ferramenta)
  // Na aula, a saída é a da própria aula.
  const naAula = usePathname()?.startsWith('/cursos/') ?? false
  const faixa = useFaixa()
  if (faixa === 'faisca' && aoFecharJanela) {
    const nome = titulo ?? dela.titulo
    const frase = detalhe ?? dela.frase
    return (
      <Janela
        pose="thinking"
        titulo={nome}
        frase={frase}
        ouvir={[`${nome}.`, frase]}
        onFechar={aoFecharJanela}
        acoes={
          <>
            <Botao papel="denovo" onClick={tentarDeNovo}>
              Tentar de novo
            </Botao>
            <ChamarAdulto />
          </>
        }
      />
    )
  }
  return (
    <div className="kz-no-lugar">
      <NaoAbriu
        titulo={titulo ?? dela.titulo}
        frase={detalhe ?? dela.frase}
        saida={naAula || ferramenta === 'jogo' ? undefined : 'criar'}
        tentarDeNovo={tentarDeNovo}
      />
    </div>
  )
}

/** A ajuda não veio. Até o Explorador, a saída é falar com alguém. */
export function AjudaNaoVeio({ titulo = 'A ajuda não veio agora' }: { titulo?: string }) {
  return (
    <PaginaNaoVeio
      titulo={titulo}
      frase="Pode ter sido a internet. A equipe continua por perto em Recados."
      saida="equipe"
    />
  )
}

/** O mapa de uma biblioteca, no lugar dele. */
export function MapaNaoAbriu({
  voltar,
  tentarDeNovo,
}: {
  voltar: string
  tentarDeNovo: () => void
}) {
  return (
    <div className="kz-no-lugar">
      <NaoAbriu
        titulo="O mapa não abriu agora"
        frase="Suas estrelas estão guardadas."
        saida={
          voltar.startsWith('/trilhas/')
            ? { ...SAIDAS.aprender, nome: 'Voltar para a trilha', href: voltar }
            : 'aprender'
        }
        tentarDeNovo={tentarDeNovo}
      />
    </div>
  )
}

/** Uma atividade da biblioteca. `motivo`: o que o serviço respondeu, quando ele disse. */
export function AtividadeNaoAbriu({
  motivo,
  volta,
  tentarDeNovo,
}: {
  motivo: string | null
  volta: { href: string; label: string } | null
  tentarDeNovo: () => void
}) {
  return (
    <div className="kz-no-lugar">
      <NaoAbriu
        titulo="A atividade não abriu agora"
        frase={`${motivo ?? 'Pode ser a internet.'} O que você já fez está guardado.`}
        saida={volta ? { nome: volta.label, href: volta.href, icone: Mapa } : undefined}
        tentarDeNovo={tentarDeNovo}
      />
    </div>
  )
}
