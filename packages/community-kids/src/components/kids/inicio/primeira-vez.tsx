import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import {
  Balao,
  Botao,
  Cartao,
  Cartaz,
  Destaque,
  desde,
  Foto,
  Grade,
  Ladrilho,
  Linha,
  Selo,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { CircleHelp, ClipboardCheck, Copy, Link2, Palette, Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { itemHref, mainTrack } from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import type { HomeAction } from '@/lib/home-model'
import type { DadosDoInicio } from '@/lib/inicio'
import { CenaDaFerramenta } from '../cena-da-ferramenta'
import { casas, cenaComposta } from '../faisca/cena-art'
import { arteDaFamilia, Familia } from '../moldura/familia'
import { Parte } from '../moldura/parte'
import { PerguntaDaExperiencia, PerguntaDoTema } from './pergunta'

/** A etapa que a trilha sugere. Uma ferramenta sugerida não vale: ela já é outro caminho da tela. */
const daTrilha = (acao: HomeAction | null) =>
  acao && acao.kind !== 'tool' && acao.kind !== 'creation' ? acao : null

const COMBINADOS = [
  { texto: 'Um adulto fica com você.', figura: <Familia arte="adulto" faixa="faisca" /> },
  { texto: 'Toque em Ouvir para escutar.', figura: <Zappy pose="speaking" /> },
  { texto: 'Errou? Dá para voltar.', figura: <Zappy pose="happy" /> },
] as const

/** Os três combinados da Faísca. Vêm depois das portas: primeiro o que dá para fazer. */
export function Combinados() {
  return (
    <Grade>
      {COMBINADOS.map(({ texto, figura }) => (
        <li key={texto}>
          <Cartao className="flex h-full items-center gap-4 sm:flex-col">
            <span
              aria-hidden
              className="grid size-20 shrink-0 place-items-center sm:h-32 sm:w-36 [&_.kz-familia]:size-full [&_.kz-familia]:object-contain"
            >
              {figura}
            </span>
            <div className="kz-linha w-full flex-1 justify-between">
              <p>{texto}</p>
              <ZappyOuvirButton textos={[texto]} rotulo={`Ouvir: ${texto}`} compacto />
            </div>
          </Cartao>
        </li>
      ))}
    </Grade>
  )
}

function DaFaisca({ model, nome, temPinta }: DadosDoInicio) {
  const convite = 'Eu sou o Zappy! Vamos começar?'
  const trilha = daTrilha(model.primary)
  return (
    <Destaque
      lugar="inicio"
      id="inicio-comecar"
      pose="happy"
      sobre={convite}
      ouvir={[convite, ...(trilha ? [`${trilha.title}.`] : [])]}
      titulo={trilha?.title ?? (nome ? `Oi, ${nome}!` : 'Vamos criar!')}
      arte={
        <img
          src={arteDaFamilia('familia', 'faisca')}
          alt=""
          className="bg-[color-mix(in_oklab,var(--sz-action)_28%,white)]"
          style={{ objectFit: 'contain', objectPosition: '50% 100%' }}
        />
      }
      acoes={
        <>
          <Botao
            papel="seguir"
            grande
            como={Link}
            href={trilha?.href ?? '/trilhas'}
            prefetch={false}
          >
            Começar
          </Botao>
          <Botao
            papel="outro"
            grande
            icone={temPinta ? Palette : Sparkles}
            como={Link}
            href={temPinta ? '/pinta' : '/criar'}
            prefetch={false}
          >
            {temPinta ? 'Quero desenhar' : 'Quero criar'}
          </Botao>
        </>
      }
    />
  )
}

/** Um caminho para começar: o cartão inteiro abre. */
function Caminho({
  href,
  arte,
  nome,
  frase,
  selo,
}: {
  href: string
  arte: ReactNode
  nome: string
  frase?: string | null
  selo?: ReactNode
}) {
  return (
    <li>
      <Cartaz
        como={Link}
        href={href}
        prefetch={false}
        foto={arte}
        selo={selo}
        nome={nome}
        frase={frase}
      />
    </li>
  )
}

function DoExplorador({ faixa, model, temPinta, viewerId, preferencias }: DadosDoInicio) {
  const trilha = daTrilha(model.primary)
  const fala = 'Eu sou o Zappy! Aqui a gente faz jogos. Escolha por onde começar!'
  return (
    <>
      <Balao pose="happy" ouvir={[fala]}>
        {fala}
      </Balao>
      <Parte
        id="inicio-caminhos"
        titulo="Por onde você quer começar?"
        ouvir={[
          'Por onde você quer começar?',
          trilha?.title ?? 'Meu primeiro jogo',
          temPinta ? 'Desenhar um personagem' : 'Criar do meu jeito',
        ]}
      >
        <Grade colunas={2}>
          <Caminho
            href={trilha?.href ?? '/trilhas'}
            arte={
              trilha?.coverImageUrl ? (
                <Foto src={trilha.coverImageUrl} />
              ) : (
                <CenaDaFerramenta ferramenta="estudio-completo" />
              )
            }
            nome={trilha?.title ?? 'Meu primeiro jogo'}
            frase={trilha ? trilha.description : 'Escolha uma trilha e faça o primeiro jogo.'}
          />
          <Caminho
            href={temPinta ? '/pinta' : '/criar'}
            arte={<CenaDaFerramenta ferramenta="pinta" />}
            nome={temPinta ? 'Desenhar um personagem' : 'Criar do meu jeito'}
            frase={temPinta ? 'Ele pode entrar no seu jogo.' : 'Escolha uma ferramenta e comece.'}
          />
        </Grade>
      </Parte>
      <PerguntaDaExperiencia faixa={faixa} viewerId={viewerId} preferencias={preferencias} />
    </>
  )
}

function DosProjetos(props: DadosDoInicio) {
  const { faixa, model, temPinta, temPensa, viewerId, preferencias } = props
  const inventor = desde(faixa, 'inventor')
  const trilha = daTrilha(model.primary)
  const fala = inventor
    ? 'Primeiro a gente faz uma versão pequena que funciona.'
    : 'Escolha um projeto pequeno. Você monta uma versão que funciona e depois melhora.'
  return (
    <>
      <Balao pose="happy" ouvir={[fala]}>
        {fala}
      </Balao>
      <nav aria-label="Escolha como começar">
        <Grade colunas={temPensa ? 3 : 2}>
          <Caminho
            href={trilha?.href ?? '/trilhas'}
            arte={
              <Foto
                src={
                  trilha?.coverImageUrl ??
                  cenaComposta({
                    fundo: 'praia',
                    extras: casas(700, 1060, 470),
                    pecas: [
                      { id: 'gato', x: 420, y: 440, escala: 2.2 },
                      { id: 'estrela', x: 980, y: 420, escala: 1.4 },
                    ],
                  })
                }
              />
            }
            selo={<Selo tipo="agora">Primeiro projeto</Selo>}
            nome={trilha?.title ?? 'Começar a trilha'}
            frase="Monte uma versão pequena e teste uma regra."
          />
          <Caminho
            href={temPinta ? '/pinta' : '/criar'}
            arte={<CenaDaFerramenta ferramenta="pinta" />}
            selo={<Selo>Arte</Selo>}
            nome={temPinta ? 'Personagem animado' : 'Criar do seu jeito'}
            frase={
              temPinta
                ? 'Desenhe o herói em quadros e use no seu jogo.'
                : 'Escolha uma ferramenta e organize as partes.'
            }
          />
          {temPensa ? (
            <Caminho
              href="/pensa"
              arte={<CenaDaFerramenta ferramenta="pensa" />}
              selo={<Selo>Plano</Selo>}
              nome="Plano do meu jogo"
              frase="Organize as partes antes de montar."
            />
          ) : null}
        </Grade>
      </nav>
      <PerguntaDaExperiencia faixa={faixa} viewerId={viewerId} preferencias={preferencias} />
      {inventor ? <PerguntaDoTema viewerId={viewerId} tema={preferencias.projectTheme} /> : null}
    </>
  )
}

const COMPARAR = [
  { icone: Link2, cor: 'azul', texto: 'Defina como as partes se conectam.' },
  { icone: Copy, cor: 'roxo', texto: 'Compare duas soluções com um critério.' },
  { icone: ClipboardCheck, cor: 'verde', texto: 'Teste o conjunto e revise a decisão.' },
] as const

/** Os primeiros itens ainda não feitos da trilha, com até dois temas da faixa em cada um. */
function Ideias({
  trilhas,
  model,
}: { trilhas: LearnerTracksView | null } & Pick<DadosDoInicio, 'model'>) {
  const trilha = trilhas ? mainTrack(trilhas) : null
  const itens = (trilha?.items ?? []).filter((item) => !item.done).slice(0, 3)
  const fundos = ['floresta', 'noite', 'praia'] as const
  return (
    <Parte id="inicio-ideias" titulo="Escolha uma ideia para desenvolver">
      {itens.length && trilha ? (
        <Grade>
          {itens.map((item, i) => (
            <Caminho
              key={item.id}
              href={itemHref(item, fromTrack(trilha.id)) ?? `/trilhas/${trilha.id}`}
              arte={
                <Foto
                  src={
                    item.coverImageUrl ??
                    cenaComposta({
                      fundo: fundos[i] ?? 'praia',
                      pecas: [{ id: 'gato', x: 560, y: 440, escala: 2 }],
                    })
                  }
                />
              }
              selo={
                <span className="flex flex-wrap gap-1.5">
                  {(item.pedagogicalClassifications ?? [])
                    .filter(({ ageBand }) => ageBand === 'arquiteto')
                    .slice(0, 2)
                    .map(({ topic }) => (
                      <Selo key={topic}>{topic}</Selo>
                    ))}
                </span>
              }
              nome={item.title}
              frase={item.subtitle}
            />
          ))}
        </Grade>
      ) : (
        <Botao
          papel="seguir"
          grande
          como={Link}
          href={model.primary?.href ?? '/trilhas'}
          prefetch={false}
          className="w-fit"
        >
          {model.primary?.title ?? 'Abrir Aprender'}
        </Botao>
      )}
    </Parte>
  )
}

function DoArquiteto({ faixa, trilhas, model, viewerId, preferencias }: DadosDoInicio) {
  return (
    <>
      <Ideias trilhas={trilhas} model={model} />
      <PerguntaDaExperiencia faixa={faixa} viewerId={viewerId} preferencias={preferencias} />
      <Parte id="inicio-comparar" titulo="Compare e integre suas soluções">
        <Grade>
          {COMPARAR.map(({ icone, cor, texto }) => (
            <li key={texto}>
              <div className="kz-linha">
                <Ladrilho icone={icone} cor={cor} />
                <p className="min-w-0">{texto}</p>
              </div>
            </li>
          ))}
        </Grade>
      </Parte>
    </>
  )
}

function DasMaiores({ faixa, model, viewerId, preferencias }: DadosDoInicio) {
  const { primary } = model
  return (
    <>
      <Destaque
        lugar="inicio"
        id="inicio-comecar"
        ouvir={null}
        sobre={
          faixa === 'visionario'
            ? 'Comece pelos fundamentos com um projeto guiado.'
            : 'Aprenda criando um projeto.'
        }
        titulo={primary?.title ?? 'Escolha por onde começar'}
        arte={primary?.coverImageUrl}
        acoes={
          <Botao
            papel="seguir"
            grande
            como={Link}
            href={primary?.href ?? '/trilhas'}
            prefetch={false}
          >
            {primary ? 'Conhecer a proposta' : 'Abrir Aprender'}
          </Botao>
        }
      >
        <p>
          {primary?.description ??
            'Veja as trilhas em Aprender ou peça orientação à equipe em Recados.'}
        </p>
      </Destaque>
      <PerguntaDaExperiencia faixa={faixa} viewerId={viewerId} preferencias={preferencias} />
      <Grade colunas={2} noTablet={2}>
        <Linha
          como={Link}
          href="/criar"
          prefetch={false}
          icone={Sparkles}
          cor="roxo"
          nome="Ver minhas criações e ferramentas"
        />
        <Linha
          como={Link}
          href="/como-fazer"
          prefetch={false}
          icone={CircleHelp}
          cor="amarelo"
          nome="Como fazer"
        />
      </Grade>
    </>
  )
}

/** Quem acabou de chegar: por onde começar e, do Explorador em diante, o que já fez antes. */
export function PrimeiraVez(props: DadosDoInicio) {
  const { faixa } = props
  if (faixa === 'faisca') return <DaFaisca {...props} />
  if (faixa === 'explorador') return <DoExplorador {...props} />
  if (faixa === 'arquiteto') return <DoArquiteto {...props} />
  if (desde(faixa, 'visionario')) return <DasMaiores {...props} />
  return <DosProjetos {...props} />
}
