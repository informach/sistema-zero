'use client'

import {
  BarraDePartes,
  Botao,
  BotaoComFigura,
  desde,
  type EstadoDaParte,
  Estrelas,
  Fechar,
  Progresso,
} from '@sistemazero/member-shell/components/kids'
import { CircleHelp, Coins, ListChecks } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { XP_SOURCE_VALUES } from '@/lib/xp-sources'
import { useFaixa } from '../moldura/faixa'

/** O "Me ajuda" e o "Preciso de ajuda": abre o pedido desta parte. */
function PedirAjuda({ nome, aoPedir }: { nome: string; aoPedir: () => boolean }) {
  const router = useRouter()
  // A aula que não oferece o pedido leva à página da ajuda.
  const pedir = () => {
    if (!aoPedir()) router.push('/como-fazer')
  }
  return (
    <BotaoComFigura
      acao="ajuda"
      emPeNoCelular={nome === 'Me ajuda' ? true : 'Ajuda'}
      onClick={pedir}
    >
      {nome}
    </BotaoComFigura>
  )
}

/** Abre em outra aba, e a aula fica onde estava. */
function ComoFazer() {
  return (
    <Botao
      como="a"
      href="/como-fazer"
      target="_blank"
      rel="noopener"
      papel="outro"
      icone={CircleHelp}
      emPeNoCelular
    >
      Como fazer
    </Botao>
  )
}

/** Abre a lista de aulas onde ela é uma gaveta. No computador quem abre é a alça da lateral. */
function VerAulas({ aberta, onAbrir }: { aberta: boolean; onAbrir: () => void }) {
  return (
    <Botao
      papel="outro"
      icone={ListChecks}
      emPeNoCelular
      className="lg:hidden"
      aria-expanded={aberta}
      aria-controls="kids-lesson-outline"
      onClick={onAbrir}
    >
      Aulas
    </Botao>
  )
}

/**
 * O alto da aula, o mesmo nas sete faixas: sair, quanto falta e a ajuda. A Faísca vê a barra inteira
 * e três estrelas, e a ajuda dela fica no pé. Do Explorador em diante a barra tem um pedaço por parte;
 * do Construtor em diante entra o nome da aula e, do Arquiteto em diante, "Parte 2 de 5".
 */
export function AltoDaAula({
  curso,
  aula,
  partes,
  percentual,
  estrelas,
  moedas,
  aoPedirAjuda,
  aulas,
}: {
  curso: { readonly href: string; readonly titulo: string }
  aula: string
  partes: readonly EstadoDaParte[]
  /** Na Faísca, e na aula de uma parte só. */
  percentual: number
  estrelas: number
  /** `null` esconde. */
  moedas: number | null
  /** Abre o pedido de ajuda da parte; `false` quando a aula não oferece. */
  aoPedirAjuda: () => boolean
  /** A lista de aulas do curso, na tela menor. */
  aulas: { readonly aberta: boolean; readonly onAbrir: () => void }
}) {
  const faixa = useFaixa() ?? 'construtor'
  const faisca = faixa === 'faisca'
  const jovem = desde(faixa, 'arquiteto')
  const agora = partes.indexOf('agora')
  return (
    <header className="kz-aula-alto">
      <Fechar
        como={Link}
        href={curso.href}
        prefetch={false}
        rotulo={`Sair da aula e voltar ao curso ${curso.titulo}`}
      />
      {desde(faixa, 'construtor') ? (
        <div className="kz-aula-alto__nome">
          <b className="kz-nome">{aula}</b>
          {jovem && partes.length > 1 && agora >= 0 ? (
            <span className="kz-apoio">
              Parte {agora + 1} de {partes.length}
            </span>
          ) : null}
        </div>
      ) : null}
      {faisca || partes.length < 2 ? (
        <Progresso feito={percentual} total={100} rotulo="Quanto da aula você já fez" />
      ) : (
        <BarraDePartes estados={partes} />
      )}
      {/* No celular as estrelas cedem lugar para a barra. */}
      {faisca ? (
        <Estrelas acesas={estrelas} lado="min(calc(var(--fx-ladrilho) * 0.8), 7.5vw)" />
      ) : null}
      {/* Na tela estreita os números cedem o lugar às ações, como no alto das páginas. */}
      {moedas !== null && !faisca && !jovem ? (
        <span className="kz-numero max-lg:hidden" data-de="moedas">
          <Coins strokeWidth={2.6} aria-hidden />
          {moedas}
          <span className="sr-only"> moedas</span>
        </span>
      ) : null}
      {faixa === 'arquiteto' ? (
        <b className="flex-none text-(--sz-action) max-lg:hidden">
          +{XP_SOURCE_VALUES.aula} XP<span className="sr-only"> ao concluir esta aula</span>
        </b>
      ) : null}
      {faisca ? null : jovem ? (
        <ComoFazer />
      ) : (
        <PedirAjuda
          nome={faixa === 'explorador' ? 'Me ajuda' : 'Preciso de ajuda'}
          aoPedir={aoPedirAjuda}
        />
      )}
      <VerAulas {...aulas} />
    </header>
  )
}
