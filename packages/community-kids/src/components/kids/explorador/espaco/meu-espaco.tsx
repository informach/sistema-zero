import {
  Award,
  BedDouble,
  Compass,
  Flame,
  Layers,
  Medal,
  Shirt,
  SlidersHorizontal,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { cn } from '@/lib/cn'
import type { ConquistaDoExplorador } from '@/lib/conquistas-explorador'
import { corDa, FaiscaBotao } from '../../faisca/faisca-parts'
import { KidsAvatar } from '../../kids-avatar'
import { ZappyCoin } from '../../zappy-coin'
import { ExploradorSecao, Ladrilho } from '../pagina'
import { MudarNomeBotao } from './mudar-nome'
import { AvisoDaFamilia, Pilula, Porta } from './pecas'

const DIAS = (n: number) => (n === 1 ? '1 dia' : `${n} dias`)

/**
 * O Meu espaço do Explorador (proposta de 24/12/2026, prancha Espaco): quem eu sou, seis portas e o
 * que acabei de ganhar. O que antes ficava aberto na mesma página (conquistas, apoios, cores, férias)
 * mora agora atrás das portas. Com a sequência escondida pela família não há fogo nem a porta de
 * Dias seguidos; fora do acesso da conta, a porta da liga não existe.
 */
export function MeuEspaco({
  profileId,
  nome,
  fotoDoAvatar,
  faixa,
  liga,
  numeros,
  recorde,
  criacoes,
  conquistas,
  certificados,
  posicaoNaLiga,
  recentes,
  voz,
  avisos,
  numerosDoAlto,
}: {
  profileId: string
  nome: string
  fotoDoAvatar: string | null
  /** O nome da faixa ("Explorador"). */
  faixa: string
  /** "Liga Bronze", quando a liga está ligada e respondeu. */
  liga: string | null
  numeros: { dias: number | null; moedas: string | null; xp: number } | null
  /** O recorde de dias; `null` com a sequência escondida. */
  recorde: number | null
  /** A frase das criações e a dos certificados chegam depois (leituras à parte). */
  criacoes: ReactNode
  certificados: ReactNode
  conquistas: { ganhas: number; total: number } | null
  /** A frase da porta da liga; `null` esconde a porta. */
  posicaoNaLiga: string | null
  recentes: readonly ConquistaDoExplorador[]
  /** A fala ligada pela família (o microfone do apelido). */
  voz: boolean
  avisos?: ReactNode
  /** Dias, moedas e XP, no alto da página. */
  numerosDoAlto?: ReactNode
}) {
  return (
    <>
      <AltoDaPagina
        titulo="Meu espaço"
        fala={['Meu espaço', 'Aqui ficam o seu personagem, o seu quarto e tudo o que você já fez.']}
        numeros={numerosDoAlto}
      />
      {avisos}
      <section
        aria-label="Quem eu sou"
        className="fx-hero grid items-stretch md:grid-cols-[13rem_minmax(0,1fr)] xl:min-h-[24rem] xl:grid-cols-[16.5rem_minmax(0,1fr)_24rem]"
        style={corDa('espaco')}
      >
        <div className="grid min-h-44 place-items-center overflow-hidden bg-[#d97613] md:min-h-full">
          <KidsAvatar
            photoUrl={fotoDoAvatar}
            name={nome}
            size="xl"
            label="Meu personagem"
            className="size-36 shadow-[0_0_0_6px_#fff] md:size-44 xl:size-56"
          />
        </div>
        <div className="flex min-w-0 flex-col items-start justify-center gap-4 p-5 pb-6 md:p-8">
          <h2 className="sz-display m-0 text-4xl leading-tight [overflow-wrap:anywhere] md:text-5xl">
            {nome}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <Pilula icone={Compass}>{faixa}</Pilula>
            {liga ? (
              <Pilula icone={Trophy} className="bg-black/25 text-white">
                {liga}
              </Pilula>
            ) : null}
          </div>
          {numeros ? (
            <ul className="m-0 flex list-none flex-wrap gap-x-5.5 gap-y-2 p-0 font-black text-xl sm:hidden">
              {numeros.dias === null ? null : (
                <li className="flex items-center gap-2">
                  <Flame className="size-6.5" strokeWidth={2.4} aria-hidden />
                  {DIAS(numeros.dias)}
                </li>
              )}
              {numeros.moedas ? (
                <li className="flex items-center gap-2">
                  <ZappyCoin className="size-7" />
                  {numeros.moedas}
                  <span className="sr-only"> moedas</span>
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <Zap className="size-6.5" strokeWidth={2.4} aria-hidden />
                {numeros.xp.toLocaleString('pt-BR')} XP
              </li>
            </ul>
          ) : null}
          <div className="mt-1 flex w-full flex-col items-start gap-3.5">
            <FaiscaBotao
              href="/meu-avatar"
              amarelo
              className="fx-botao--ex max-sm:w-full"
              icone={<Shirt className="size-6" strokeWidth={2.6} aria-hidden />}
            >
              Mudar meu personagem
            </FaiscaBotao>
            <MudarNomeBotao profileId={profileId} fotoDoAvatar={fotoDoAvatar} voz={voz} />
          </div>
        </div>
        <Link
          href="/quarto"
          prefetch={false}
          className="relative block min-h-60 bg-[#cfe0fb] text-(--sz-ink) md:max-xl:col-span-2 md:max-xl:min-h-72"
        >
          <img
            src="/ilustra/explorador/quarto.svg"
            alt=""
            className="absolute inset-x-0 top-2 h-[calc(100%-6.25rem)] w-full object-contain"
          />
          <span className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-[1.25rem] bg-white px-3.5 py-3">
            <span className="sz-display min-w-0 flex-1 text-2xl">Meu quarto</span>
            <Ladrilho icone={BedDouble} cor="inicio" className="size-11.5" />
          </span>
        </Link>
      </section>

      <ul
        aria-label="As partes do meu espaço"
        className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 md:gap-5.5 xl:grid-cols-3"
      >
        <li>
          <Porta
            href="/criar/acervo"
            icone={Layers}
            cor="criar"
            titulo="Minhas criações"
            frase={criacoes}
          />
        </li>
        <li>
          <Porta
            href="/perfil/conquistas"
            icone={Medal}
            cor="ajuda"
            titulo="Minhas conquistas"
            frase={
              conquistas ? `${conquistas.ganhas} de ${conquistas.total}` : 'O que você já ganhou'
            }
          />
        </li>
        <li>
          <Porta
            href="/certificados"
            icone={Award}
            cor="aprender"
            titulo="Meus certificados"
            frase={certificados}
          />
        </li>
        {posicaoNaLiga ? (
          <li>
            <Porta
              href="/ranking#liga"
              icone={Trophy}
              cor="#8a5a34"
              titulo="Minha liga"
              frase={posicaoNaLiga}
            />
          </li>
        ) : null}
        {recorde === null ? null : (
          <li>
            <Porta
              href="/perfil/dias"
              icone={Flame}
              cor="espaco"
              titulo="Dias seguidos"
              frase={`Recorde: ${DIAS(recorde)}`}
            />
          </li>
        )}
        <li>
          <Porta
            href="/perfil/do-meu-jeito"
            icone={SlidersHorizontal}
            cor="#3a4a75"
            titulo="Do meu jeito"
            frase="Botões e cores"
          />
        </li>
      </ul>

      {recentes.length ? (
        <ExploradorSecao
          id="acabou-de-ganhar"
          titulo="Acabou de ganhar"
          verMais={{ href: '/perfil/conquistas', rotulo: 'Ver todas' }}
        >
          <ul className={cn('m-0 grid list-none gap-4 p-0 md:gap-5.5 lg:grid-cols-3')}>
            {recentes.map((conquista) => (
              <li key={conquista.slug} className="fx-carta flex items-center gap-4.5 p-4.5">
                <Ladrilho icone={conquista.icone} cor={conquista.cor} className="size-18.5" />
                <span className="min-w-0">
                  <span className="sz-display block text-2xl leading-tight">
                    {conquista.titulo}
                  </span>
                  <span className="block font-extrabold text-(--sz-ink-muted) text-[1.0625rem] leading-snug">
                    {conquista.frase}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </ExploradorSecao>
      ) : null}
      <AvisoDaFamilia />
    </>
  )
}
