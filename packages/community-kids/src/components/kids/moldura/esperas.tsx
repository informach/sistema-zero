'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { RetomarAulaProps } from '@sistemazero/member-shell/components/estados/cartao-de-espera'
import {
  type EsperaDaFaixaProps,
  FRASE_DA_ESPERA,
  type MomentoDaEspera,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import {
  BarraDePartes,
  Botao,
  desde,
  Espera,
  EsperaCurta,
  Fechar,
  Progresso,
  Recado,
  Voltar,
} from '@sistemazero/member-shell/components/kids'
import { ASSUNTO } from '@sistemazero/ui/kids/galeria/assunto'
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  BookOpen,
  Box,
  Lightbulb,
  type LucideIcon,
  Palette,
  Pencil,
  Play,
  Star,
  Video,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import { usePlatformBand } from '../platform-supports'
import { ChamarAdulto } from './chamar-adulto'
import { useCrianca, useFaixa, useJovem } from './faixa'
import { corDaEspera, useFiguraDaEspera } from './figuras-da-espera'
import { PortaDaGaleria } from './porta-da-galeria'

/**
 * As esperas das sete faixas: a mesma cena em todo lugar, com o Zappy pensando ao lado do que vai
 * abrir. Depois de 8 segundos a cena continua e entram a frase e os botões. Do Arquiteto em diante,
 * a cena num cartão menor e uma frase que explica.
 *
 * ⚠️ O Ouvir daqui só lê frases FIXAS da plataforma (elas vão ao serviço de voz).
 */
const DEMORA_MS = 8000

/** Quantas esperas estão na tela, e desde quando: uma logo depois da outra é uma espera só. */
let naTela = 0
let desdeQuando = 0

/**
 * O relógio de uma espera. A rota espera e, em seguida, a própria tela espera o pacote da
 * ferramenta: a segunda entra sem sumir (`jaVista`) e continua contando de onde a primeira estava.
 */
export function useRelogioDaEspera(novaTentativa = false) {
  const [{ jaVista, inicio }] = useState(() => ({
    jaVista: !novaTentativa && naTela > 0,
    inicio: !novaTentativa && naTela > 0 ? desdeQuando : Date.now(),
  }))
  const [demorando, setDemorando] = useState(false)
  useEffect(() => {
    if (naTela === 0) desdeQuando = inicio
    naTela += 1
    const relogio = window.setTimeout(
      () => setDemorando(true),
      jaVista ? Math.max(0, DEMORA_MS - (Date.now() - inicio)) : DEMORA_MS,
    )
    return () => {
      naTela -= 1
      window.clearTimeout(relogio)
    }
  }, [inicio, jaVista])
  return { demorando, jaVista }
}

/** O que a espera diz depois de 8 segundos. */
export const DEMORA = {
  crianca: {
    titulo: 'Está demorando um pouco',
    frase: 'Pode ser a internet. O que você fez continua guardado.',
  },
  jovem: {
    titulo: 'Está demorando mais que o normal',
    frase: 'Pode ser a sua internet. Seu trabalho continua guardado.',
  },
} as const

/** Tentar de novo e a saída: chamar um adulto até o Explorador, voltar nas outras faixas. */
export function Saidas({
  tentarDeNovo,
  voltar,
  aoVoltar,
}: {
  tentarDeNovo: () => void
  voltar?: string
  aoVoltar?: () => void
}) {
  const crianca = useCrianca()
  return (
    <>
      <Botao papel="denovo" onClick={tentarDeNovo}>
        Tentar de novo
      </Botao>
      {crianca ? (
        <ChamarAdulto />
      ) : voltar ? (
        <Botao como={Link} papel="outro" icone={ArrowLeft} href={voltar} prefetch={false}>
          Voltar para o curso
        </Botao>
      ) : (
        <Botao papel="outro" icone={ArrowLeft} onClick={aoVoltar ?? (() => window.history.back())}>
          Voltar
        </Botao>
      )}
    </>
  )
}

const FERRAMENTAS: readonly MomentoDaEspera[] = ['estudio', 'pinta', 'molda', 'cenarios', 'pensa']

/** Do Arquiteto em diante, uma frase conta o que está acontecendo. */
function fraseDoJovem(momento: MomentoDaEspera): string | null {
  if (momento === 'jogo') return 'A primeira vez pode levar alguns segundos.'
  if (momento === 'atividade') return 'Suas respostas ficam guardadas a cada etapa.'
  return FERRAMENTAS.includes(momento) ? 'Seus projetos ficam guardados na sua conta.' : null
}

type Pedido = Omit<EsperaDaFaixaProps, 'padrao'> & {
  tentarDeNovo?: () => void
  aoVoltar?: () => void
  novaTentativa?: boolean
  cor?: React.ComponentProps<typeof Espera>['cor']
}

/** A cena, na tela que abre ou dentro de um bloco da aula (`lugar="parte"`). */
function EsperaNoLugar({
  ferramenta: momento = 'jogo',
  frase,
  lugar = 'tela',
  galeria,
  projeto,
  capa,
  novaTentativa,
  aoVoltar,
  cor,
  tentarDeNovo = () => window.location.reload(),
}: Pedido) {
  const jovem = useJovem()
  const { demorando, jaVista } = useRelogioDaEspera(novaTentativa)
  const figura = useFiguraDaEspera(momento, capa)
  const faixa = usePlatformBand()
  const ferramenta =
    galeria &&
    faixa &&
    lugar === 'tela' &&
    (momento === 'pinta' || momento === 'estudio' || momento === 'molda' || momento === 'pensa')
      ? momento
      : null
  if (ferramenta && !demorando) {
    const { icone, cor } = ASSUNTO[ferramenta]
    const nome = frase ?? FRASE_DA_ESPERA[ferramenta]
    return (
      <PortaDaGaleria ferramenta={ferramenta}>
        <Espera
          cor={cor}
          icone={faixa === 'faisca' ? undefined : icone}
          jaVista={jaVista}
          titulo={nome}
          ouvir={faixa === 'faisca' ? [nome] : null}
        />
      </PortaDaGaleria>
    )
  }
  const demora = DEMORA[jovem ? 'jovem' : 'crianca']
  const titulo = demorando ? demora.titulo : (frase ?? FRASE_DA_ESPERA[momento])
  const texto = demorando
    ? demora.frase
    : momento === 'personagem'
      ? 'Leva só um pouquinho.'
      : jovem
        ? fraseDoJovem(momento)
        : null
  const cena = (
    <Espera
      {...figura}
      cor={cor ?? figura.cor}
      dentro={lugar === 'parte'}
      jaVista={jaVista}
      titulo={titulo}
      ouvir={texto ? [`${titulo}.`, texto] : [titulo]}
      acoes={
        demorando ? (
          <Saidas tentarDeNovo={tentarDeNovo} aoVoltar={projeto?.voltar ?? aoVoltar} />
        ) : null
      }
    >
      {texto}
    </Espera>
  )
  if (projeto && momento === 'estudio' && lugar === 'tela') {
    return (
      <section className="kz-abrindo-projeto" aria-label="Estúdio">
        <header className="kz-barra">
          <Voltar como="button" rotulo="Voltar para Meus jogos" onClick={projeto.voltar} />
          <h1 className="kz-nome min-w-0 flex-1 truncate" title={projeto.nome}>
            {projeto.nome}
          </h1>
          <span className="kz-linha kz-apoio">
            <Blocks aria-hidden />
            Estúdio
          </span>
        </header>
        <div className="kz-no-lugar">{cena}</div>
      </section>
    )
  }
  if (ferramenta) return <PortaDaGaleria ferramenta={ferramenta}>{cena}</PortaDaGaleria>
  return lugar === 'parte' ? cena : <div className="kz-no-lugar">{cena}</div>
}

/** A espera de um editor, de um jogo ou de um pedaço da tela. `linha`: só a frase e os pontinhos. */
export function EsperaKids(pedido: Pedido) {
  const { ferramenta: momento = 'jogo', frase, lugar } = pedido
  if (lugar !== 'linha') return <EsperaNoLugar {...pedido} />
  return (
    <EsperaCurta cor={corDaEspera(momento)} comZappy={momento === 'confere'}>
      {frase ?? FRASE_DA_ESPERA[momento]}
    </EsperaCurta>
  )
}

const ACHANDO: Readonly<Record<AgeBand, string>> = {
  faisca: 'Achando onde você parou',
  explorador: 'Achando onde você parou',
  construtor: 'Achando a parte em que você parou',
  inventor: 'Buscando a parte em que você parou',
  arquiteto: 'Voltando para a parte em que você parou',
  visionario: 'Retomando de onde você parou',
  realizador: 'Retomando sua aula de onde você parou',
}

/** O desenho de cada parte da aula, pelo que ela tem de principal. */
const DESENHO_DA_PARTE: Readonly<Record<string, LucideIcon>> = {
  video: Video,
  studio: Blocks,
  pinta: Palette,
  molda: Box,
  pensa: Lightbulb,
  quiz: Pencil,
  conheca: Play,
  rich_text: BookOpen,
  ebook: BookOpen,
  materials: BookOpen,
}
/** Enquanto não se sabe as partes da aula. */
const UMA_AULA = ['video', 'studio', 'conheca', 'quiz', 'fim']

/**
 * O alto da aula no lugar dele, já com a saída. As partes aparecem todas por fazer: em qual a pessoa
 * parou é o que está sendo lido.
 */
function Retomada({
  aula,
  voltar,
  partes,
  children,
}: Pick<Partial<RetomarAulaProps>, 'aula' | 'voltar'> & {
  /** `null` depois da falha: não há barra. Sem dizer, ainda não se sabe quantas são. */
  partes?: number | null
  children: ReactNode
}) {
  const faixa = useFaixa()
  return (
    <div className="kz-retomada">
      <div className="kz-aula-alto">
        {voltar ? (
          <Fechar como={Link} href={voltar} rotulo="Sair da aula" prefetch={false} />
        ) : null}
        {aula && faixa && desde(faixa, 'construtor') ? (
          <div className="kz-aula-alto__nome">
            <b className="kz-nome">{aula}</b>
          </div>
        ) : null}
        {partes === null ? null : (
          <span className="contents" aria-hidden>
            {partes && partes > 1 && faixa !== 'faisca' ? (
              <BarraDePartes estados={Array.from({ length: partes }, () => 'depois')} />
            ) : (
              <Progresso feito={0} total={100} rotulo="Quanto da aula você já fez" />
            )}
          </span>
        )}
      </div>
      {children}
      {/* O pé da aula, parado enquanto ela não chega. */}
      <div className="sz-lesson-sections" aria-hidden>
        <div className="sz-lesson-nav sz-lesson-nav-immersive">
          <div className="mx-auto flex w-full max-w-7xl justify-end">
            <Botao papel="terminar" icone={ArrowRight} iconeNoFim disabled>
              Próxima parte
            </Botao>
          </div>
        </div>
      </div>
    </div>
  )
}

/** A aula lendo de onde a pessoa parou: as partes dela acendem uma por uma embaixo do Zappy. */
export function RetomarKids({ estado, aula, conteudos, voltar, tentarDeNovo }: RetomarAulaProps) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const crianca = useCrianca()
  const { demorando, jaVista } = useRelogioDaEspera()
  if (estado === 'falhou') {
    const titulo = crianca ? 'Não achei onde você parou' : 'Não encontrei a parte em que você parou'
    const frase = crianca
      ? 'O que você fez continua guardado. Vamos tentar de novo?'
      : 'O que você fez continua guardado. Tente de novo para abrir a aula.'
    return (
      <Retomada aula={aula} voltar={voltar} partes={null}>
        <Recado
          falha
          daPagina="verde"
          nivel="h2"
          className="flex-1"
          titulo={titulo}
          ouvir={[`${titulo}.`, frase]}
          acoes={<Saidas tentarDeNovo={tentarDeNovo} voltar={voltar} />}
        >
          {frase}
        </Recado>
      </Retomada>
    )
  }
  const demora = DEMORA[jovem ? 'jovem' : 'crianca']
  const titulo = demorando ? demora.titulo : ACHANDO[faixa ?? 'construtor']
  const texto = demorando
    ? demora.frase
    : crianca
      ? null
      : 'Seu progresso está guardado na sua conta.'
  return (
    <Retomada aula={aula} voltar={voltar} partes={conteudos?.length}>
      <Espera
        cor="verde"
        partes={(conteudos ?? UMA_AULA)
          .slice(0, 8)
          .map((conteudo) => DESENHO_DA_PARTE[conteudo] ?? Star)}
        jaVista={jaVista}
        titulo={titulo}
        ouvir={texto ? [`${titulo}.`, texto] : [titulo]}
        acoes={demorando ? <Saidas tentarDeNovo={tentarDeNovo} voltar={voltar} /> : null}
      >
        {texto}
      </Espera>
    </Retomada>
  )
}
