import type { AgeBand } from '@sistemazero/core/age-bands'
import { Botao, Cartao, desde, Estrelas, Selo } from '@sistemazero/member-shell/components/kids'
import { BedDouble, Coins, Compass, Shirt, Sparkles, Trophy, User } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, Suspense } from 'react'
import { OuvirTexto } from '../convivio/quem-fez'
import { KidsAvatar } from '../kids-avatar'
import { MudarNome } from './mudar-nome'

interface Pessoa {
  profileId: string
  nome: string
  foto: string | null
  /** O nome que a equipe deu à faixa. */
  nomeDaFaixa: string
  /** A fala ligada pela família: o microfone do apelido. */
  voz: boolean
}

/**
 * Quem eu sou, do Explorador em diante: o personagem, o nome e o quarto. Um bloco laranja até o
 * Inventor; do Arquiteto em diante, um cartão branco em que só o fundo do personagem tem cor.
 */
export function QuemEuSou({
  faixa,
  seloDaLiga,
  comecando = false,
  profileId,
  nome,
  foto,
  nomeDaFaixa,
  voz,
}: Pessoa & {
  faixa: AgeBand
  /** "Liga Prata", quando a liga está ligada e respondeu. */
  seloDaLiga: ReactNode
  /** No primeiro dia, o botão amarelo é o do recado que convida para a primeira aula. */
  comecando?: boolean
}) {
  return (
    <Cartao
      como="section"
      solto
      cor={desde(faixa, 'arquiteto') ? undefined : 'laranja'}
      aria-label="Quem eu sou"
      className="kz-eu"
    >
      <div className="kz-eu__personagem">
        {foto ? (
          <img src={foto} alt="Meu personagem" />
        ) : (
          <KidsAvatar
            name={nome}
            size="xl"
            className="size-36 ring-6 ring-white"
            label="Meu personagem"
          />
        )}
      </div>
      <div className="kz-eu__nome">
        <div className="kz-linha kz-eu__apelido">
          <h2 className="kz-titulo">{nome}</h2>
          {!desde(faixa, 'arquiteto') ? <OuvirTexto texto={nome} rotulo="Ouvir meu nome" /> : null}
        </div>
        <p className="kz-acoes">
          <Selo tipo="lembrete" icone={Compass}>
            {nomeDaFaixa}
          </Selo>
          {seloDaLiga}
        </p>
        <div className="kz-acoes">
          <Botao
            como={Link}
            href="/meu-avatar"
            prefetch={false}
            papel={comecando ? 'outro' : 'seguir'}
            icone={Shirt}
            grande={!desde(faixa, 'arquiteto')}
          >
            Mudar meu personagem
          </Botao>
          <MudarNome profileId={profileId} foto={foto} voz={voz} />
        </div>
      </div>
      <div className="kz-eu__quarto">
        <img src="/ilustra/explorador/quarto.svg" alt="" />
        <Botao como={Link} href="/quarto" prefetch={false} papel="outro" icone={BedDouble}>
          Arrumar meu quarto
        </Botao>
      </div>
    </Cartao>
  )
}

/** Quem eu sou na Faísca: o rosto redondo, as estrelas, as moedas e três botões. */
export function QuemEuSouNaFaisca({
  estrelas,
  moedas,
  profileId,
  nome,
  foto,
  nomeDaFaixa,
  voz,
}: Pessoa & {
  /** Uma por curso feito, até onde a pessoa já foi. */
  estrelas: number | Promise<number>
  moedas: string | null
}) {
  return (
    <Cartao como="section" cor="laranja" aria-label="Quem eu sou" className="kz-eu-faisca">
      <div className="kz-eu-faisca__alto">
        <span className="kz-eu-faisca__rosto">
          <KidsAvatar
            photoUrl={foto}
            name={nome}
            size="xl"
            className="size-full"
            label="Meu personagem"
          />
        </span>
        <div>
          <div className="kz-eu-faisca__nome">
            <h2 className="kz-titulo">{nome}</h2>
            <OuvirTexto texto={nome} rotulo="Ouvir meu nome" />
          </div>
          <p className="kz-acoes">
            <Selo tipo="lembrete" icone={Sparkles}>
              {nomeDaFaixa}
            </Selo>
            <span className="kz-eu-faisca__conta">
              {typeof estrelas === 'number' ? (
                <Contagem estrelas={estrelas} />
              ) : (
                <Suspense fallback={<span aria-hidden className="inline-block w-24" />}>
                  <EstrelasDaTrilha leitura={estrelas} />
                </Suspense>
              )}
            </span>
            {moedas && moedas !== '0' ? (
              <span className="kz-eu-faisca__conta">
                <Coins strokeWidth={2.6} aria-hidden />
                {moedas === '1' ? '1 moeda' : `${moedas} moedas`}
              </span>
            ) : null}
          </p>
        </div>
      </div>
      <div className="kz-eu-faisca__botoes">
        <Botao como={Link} href="/meu-avatar" prefetch={false} papel="outro" icone={User}>
          <span className="kz-eu-faisca__personagem">Meu personagem</span>
          <span className="kz-eu-faisca__curto">Personagem</span>
        </Botao>
        <Botao como={Link} href="/quarto" prefetch={false} papel="outro" icone={BedDouble}>
          Meu quarto
        </Botao>
        <MudarNome profileId={profileId} foto={foto} voz={voz} rotulo="Meu nome" />
      </div>
    </Cartao>
  )
}

async function EstrelasDaTrilha({ leitura }: { leitura: Promise<number> }) {
  return <Contagem estrelas={await leitura} />
}
function Contagem({ estrelas }: { estrelas: number }) {
  return (
    <>
      <Estrelas acesas={Math.min(3, estrelas)} lado="calc(var(--fx-ladrilho) * 0.55)" />
      <span className="kz-eu-faisca__legenda">
        {estrelas === 0 ? 'Vamos acender?' : estrelas === 1 ? '1 estrela' : `${estrelas} estrelas`}
      </span>
    </>
  )
}

export function SeloDaLiga({ nome }: { nome: string }) {
  return <Selo icone={Trophy}>{nome}</Selo>
}
