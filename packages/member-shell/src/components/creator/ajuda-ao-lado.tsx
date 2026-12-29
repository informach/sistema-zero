'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type HelpToolRef,
  type HelpTutorialEntry,
  searchHelpTutorials,
  type HelpTutorialView as Tutorial,
} from '@sistemazero/core/help'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import {
  ArrowLeft,
  ArrowUp,
  Blocks,
  BookOpen,
  Box,
  CircleHelp,
  Hand,
  Lightbulb,
  Move,
  Music,
  PaintBucket,
  Palette,
  Pencil,
  Play,
  Pointer,
} from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { apiGet } from '../../lib/api'
import {
  AvisoDeFalha,
  Botao,
  Campo,
  desde,
  EsperaCurta,
  Grade,
  Janela,
  Ladrilho,
  Linha,
  Lista,
  LugaresDoPainel,
  PainelDaPlataforma,
  PainelDoEditor,
  PassoAPasso,
  type PassoDaExplicacao,
  TituloDaParte,
  useChamarAdulto,
  usePecasDoKids,
} from '../kids'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { useFaiscaToolHost } from './faisca-tool-host'

export type FerramentaComAjuda = 'estudio' | 'pinta' | 'molda' | 'pensa' | 'sonora'

const COMO_FAZER = '/como-fazer'
/** De quem são os assuntos de "Como fazer". O Sonora ainda não tem os dele. */
const NA_BIBLIOTECA: Readonly<Partial<Record<FerramentaComAjuda, HelpToolRef>>> = {
  estudio: 'estudio-completo',
  pinta: 'pinta',
  molda: 'molda',
  pensa: 'pensa',
}

interface Explicacao {
  titulo: string
  passos: readonly PassoDaExplicacao[]
}
const p = (
  icone: PassoDaExplicacao['icone'],
  cor: PassoDaExplicacao['cor'],
  texto: string,
): PassoDaExplicacao => ({ icone, cor, texto })

/** O mesmo passo na fala de quem lê pouco, do Construtor em diante e das ferramentas originais. */
const fala = (faixa: AgeBand, crianca: string, depois: string, originais = depois) =>
  faixa === 'realizador' ? originais : desde(faixa, 'construtor') ? depois : crianca

/** Três passos de cada ferramenta, com o nome que os botões têm na tela daquela faixa. */
const EXPLICACAO: Readonly<Record<FerramentaComAjuda, (faixa: AgeBand) => Explicacao>> = {
  estudio: (faixa) => ({
    titulo: 'Montar com os blocos',
    passos: [
      p(Blocks, 'laranja', 'Abra uma gaveta.'),
      p(Hand, 'roxo', fala(faixa, 'Leve um bloco para a mesa.', 'Arraste o bloco até encaixar.')),
      p(Play, 'verde', fala(faixa, 'Toque em Rodar.', 'Toque em Rodar e veja o que mudou.')),
    ],
  }),
  pinta: (faixa) =>
    faixa === 'faisca'
      ? {
          titulo: 'Vamos desenhar?',
          passos: [
            p(Pencil, 'azul', 'Escolha o lápis'),
            p(Palette, 'roxo', 'Escolha a cor'),
            p(Pointer, 'laranja', 'Passe o dedo'),
          ],
        }
      : {
          titulo: 'Pintar uma parte',
          passos: [
            p(
              PaintBucket,
              'verde',
              fala(faixa, 'Toque em Balde.', 'Escolha o Balde.', 'Escolha o Balde de tinta.'),
            ),
            p(Palette, 'roxo', fala(faixa, 'Escolha uma cor.', 'Escolha a cor.')),
            p(
              Pointer,
              'azul',
              fala(
                faixa,
                'Toque na parte do desenho.',
                'Toque na parte que vai mudar.',
                'Clique na parte que vai mudar.',
              ),
            ),
          ],
        },
  molda: (faixa) =>
    faixa === 'faisca'
      ? {
          titulo: 'Vamos montar?',
          passos: [
            p(Box, 'azul', 'Escolha uma peça'),
            p(Pointer, 'laranja', 'Toque nela na mesa'),
            p(ArrowUp, 'verde', 'Toque em Subir'),
          ],
        }
      : {
          titulo: 'Mudar uma peça',
          passos: [
            p(Pointer, 'azul', fala(faixa, 'Toque na peça.', 'Escolha a peça na mesa.')),
            p(Move, 'roxo', 'Escolha Mover, Girar ou Tamanho.'),
            p(
              Box,
              'teal',
              fala(faixa, 'Mude e veja de outro lado.', 'Mude um pouco e confira por outro lado.'),
            ),
          ],
        },
  pensa: (faixa) => ({
    titulo: 'Pôr uma ideia no quadro',
    passos: [
      p(Lightbulb, 'laranja', 'Toque em Ideia.'),
      p(Pencil, 'azul', 'Escreva o que você pensou.'),
      p(
        Move,
        'roxo',
        fala(faixa, 'Arraste para o lugar dela.', 'Arraste para perto do que combina com ela.'),
      ),
    ],
  }),
  sonora: (faixa) =>
    desde(faixa, 'construtor')
      ? {
          titulo: 'Montar a música',
          passos: [
            p(Music, 'rosa', 'Escolha um instrumento.'),
            p(Pointer, 'azul', 'Toque nas casas da grade. Cada coluna é um passo.'),
            p(Play, 'verde', 'Toque em Tocar e escute.'),
          ],
        }
      : {
          titulo: 'Vamos fazer uma música?',
          passos: [
            p(Music, 'rosa', 'Escolha o som'),
            p(Pointer, 'azul', 'Toque nas cores'),
            p(Play, 'verde', 'Aperte Tocar'),
          ],
        },
}

/** O que a barra da ferramenta recebe e o que o `ComAjudaAoLado` mostra. */
export interface AjudaAoLado {
  ferramenta: FerramentaComAjuda
  faixa: AgeBand | null
  aberta: boolean
  /** A marca d'água dos vídeos da ajuda, a mesma da página: "Perfil <começo do id>". */
  marca: string | null
  onFechar: () => void
}

/**
 * O "Me ajuda" e o "Como fazer" das ferramentas (25/12/2026): abrem ao lado do trabalho, sem
 * sair dele. `askHelp` vai no `hostChrome`, e o botão da barra chama o `onNavigate`; o `ajuda` vai no
 * `ComAjudaAoLado`, em volta da ferramenta. Fora do Kids não há ajuda na barra, como hoje.
 */
export function useAjudaAoLado(
  ferramenta: FerramentaComAjuda,
  faixa: AgeBand | null | undefined,
  editorAberto: boolean,
  viewerId?: string | null,
) {
  // No Estúdio só a Faísca abre em tela cheia: nas outras o menu fica recolhido na alça.
  const { askGuidance } = useFaiscaToolHost(
    faixa,
    editorAberto && (ferramenta !== 'estudio' || faixa === 'faisca'),
  )
  const doKids = usePecasDoKids()
  const [aberta, setAberta] = useState(false)
  useEffect(() => {
    if (!editorAberto) setAberta(false)
  }, [editorAberto])
  const askHelp = useMemo(
    () =>
      doKids && faixa
        ? {
            href: COMO_FAZER,
            label: kidsPlatformPresentation(faixa).helpLabel,
            open: aberta,
            ...(editorAberto ? { onNavigate: () => setAberta((antes) => !antes) } : {}),
          }
        : null,
    [doKids, faixa, editorAberto, aberta],
  )
  const marca = viewerId ? `Perfil ${viewerId.slice(0, 8)}` : null
  const ajuda = useMemo<AjudaAoLado>(
    () => ({ ferramenta, faixa: faixa ?? null, aberta, marca, onFechar: () => setAberta(false) }),
    [ferramenta, faixa, aberta, marca],
  )
  return { askHelp, askGuidance, ajuda }
}

/** Em volta da ferramenta: guarda o lugar do painel e mostra a ajuda quando ela está aberta. */
export function ComAjudaAoLado({
  ajuda: { ferramenta, faixa, aberta, marca, onFechar },
  children,
}: {
  ajuda: AjudaAoLado
  children: ReactNode
}) {
  return (
    <LugaresDoPainel>
      {children}
      {aberta && faixa ? (
        faixa === 'faisca' ? (
          <AjudaDaFaisca ferramenta={ferramenta} onFechar={onFechar} />
        ) : (
          <PainelDaPlataforma aoCeder={onFechar}>
            <PainelDaAjuda
              ferramenta={ferramenta}
              faixa={faixa}
              marca={marca}
              onFechar={onFechar}
            />
          </PainelDaPlataforma>
        )
      ) : null}
    </LugaresDoPainel>
  )
}

const VOLTAR: Readonly<Partial<Record<FerramentaComAjuda, string>>> = {
  pinta: 'Voltar ao desenho',
  sonora: 'Voltar à música',
}

/** Na Faísca, uma janela com três figuras: ler uma coluna ainda é difícil. */
function AjudaDaFaisca({ ferramenta, onFechar }: Pick<AjudaAoLado, 'ferramenta' | 'onFechar'>) {
  const chamarAdulto = useChamarAdulto()
  const { titulo, passos } = EXPLICACAO[ferramenta]('faisca')
  return (
    <Janela
      titulo={titulo}
      pose="speaking"
      largura="larga"
      aEsquerda={false}
      ouvir={[titulo, ...passos.map(({ texto }) => texto)]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" icone={Play} onClick={fechar}>
            {VOLTAR[ferramenta] ?? 'Voltar à mesa'}
          </Botao>
          {chamarAdulto?.({})}
        </>
      )}
    >
      <Grade colunas={3} noTablet={3}>
        {passos.map(({ icone, cor, texto }) => (
          <li key={texto} className="kz-carta kz-ajuda-figura">
            <Ladrilho icone={icone} cor={cor} />
            <b className="kz-nome">{texto}</b>
          </li>
        ))}
      </Grade>
    </Janela>
  )
}

function PainelDaAjuda({
  ferramenta,
  faixa,
  marca,
  onFechar,
}: Pick<AjudaAoLado, 'ferramenta' | 'marca' | 'onFechar'> & { faixa: AgeBand }) {
  const chamarAdulto = useChamarAdulto()
  const [assuntos, setAssuntos] = useState<readonly HelpTutorialEntry[]>([])
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<HelpTutorialEntry | null>(null)
  const leitor = !desde(faixa, 'construtor')
  const { titulo, passos } = EXPLICACAO[ferramenta](faixa)

  // Sem a lista, os três passos e a saída do fim continuam aqui: a falha não vira aviso.
  useEffect(() => {
    let vale = true
    apiGet<{ tutorials: HelpTutorialEntry[] }>('/api/ajuda/assuntos').then(
      ({ tutorials }) => vale && setAssuntos(tutorials),
      () => {},
    )
    return () => {
      vale = false
    }
  }, [])

  const procurando = busca.trim().length >= 2
  const mostrados = useMemo(
    () =>
      procurando
        ? searchHelpTutorials([...assuntos], busca, 8).map(({ entry }) => entry)
        : assuntos
            .filter(({ toolRef }) => toolRef === NA_BIBLIOTECA[ferramenta])
            .sort((a, b) => a.position - b.position)
            .slice(0, leitor ? 2 : 3),
    [assuntos, busca, ferramenta, leitor, procurando],
  )
  const lista = (
    <Lista juntas>
      {mostrados.map((assunto) => (
        <Linha
          key={assunto.id}
          como="button"
          icone={CircleHelp}
          cor="amarelo"
          nome={assunto.title}
          onClick={() => setAberto(assunto)}
        />
      ))}
    </Lista>
  )

  if (aberto)
    return (
      <PainelDoEditor
        key={aberto.slug}
        titulo={aberto.title}
        onFechar={onFechar}
        ouvir={<ZappyOuvirButton compacto textos={[aberto.title, aberto.summary]} />}
        pe={
          <Botao papel="outro" cheio icone={ArrowLeft} onClick={() => setAberto(null)}>
            Voltar para a ajuda
          </Botao>
        }
      >
        <UmAssunto slug={aberto.slug} marca={marca} />
      </PainelDoEditor>
    )

  return (
    <PainelDoEditor
      titulo={kidsPlatformPresentation(faixa).helpLabel}
      onFechar={onFechar}
      ouvir={<ZappyOuvirButton compacto textos={[titulo, ...passos.map(({ texto }) => texto)]} />}
      pe={
        leitor && chamarAdulto ? (
          chamarAdulto({ cheio: true })
        ) : (
          <Botao
            como="a"
            papel="outro"
            cheio
            icone={BookOpen}
            href={COMO_FAZER}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver tudo em Como fazer
            <span className="kz-so-leitor"> (abre em outra aba)</span>
          </Botao>
        )
      }
    >
      {leitor ? null : (
        <Campo
          rotulo="Procurar"
          type="search"
          placeholder="O que você quer fazer?"
          autoComplete="off"
          value={busca}
          onChange={(evento) => setBusca(evento.currentTarget.value)}
        />
      )}
      {procurando ? (
        <div role="status">
          {mostrados.length ? lista : <p className="kz-apoio">Não achei. Tente outra palavra.</p>}
        </div>
      ) : (
        <>
          <TituloDaParte ouvir={null}>{titulo}</TituloDaParte>
          <PassoAPasso passos={passos} />
          {mostrados.length ? (
            <>
              <TituloDaParte ouvir={null}>
                {leitor ? 'Outras ajudas' : 'Para o que você está usando'}
              </TituloDaParte>
              {lista}
            </>
          ) : null}
        </>
      )}
    </PainelDoEditor>
  )
}

/**
 * O leitor traz o player de vídeo e o catálogo das aulas: vem com o assunto, e não com a ferramenta,
 * que abriria mais devagar por uma ajuda fechada.
 */
const lerAssunto = async (slug: string) => {
  const [tutorial, { HelpTutorialView: Leitor }] = await Promise.all([
    apiGet<Tutorial>(`/api/ajuda/assuntos/${encodeURIComponent(slug)}`),
    import('../help-tutorial-view'),
  ])
  return { tutorial, Leitor }
}

function UmAssunto({ slug, marca }: { slug: string; marca: string | null }) {
  const [tentativa, setTentativa] = useState(0)
  const [assunto, setAssunto] = useState<Awaited<ReturnType<typeof lerAssunto>> | 'falhou' | null>(
    null,
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: `tentativa` só pede a leitura de novo.
  useEffect(() => {
    let vale = true
    setAssunto(null)
    lerAssunto(slug).then(
      (lido) => vale && setAssunto(lido),
      () => vale && setAssunto('falhou'),
    )
    return () => {
      vale = false
    }
  }, [slug, tentativa])

  if (assunto === null) return <EsperaCurta>Buscando</EsperaCurta>
  if (assunto === 'falhou')
    return (
      <>
        <AvisoDeFalha>Esta ajuda não veio agora.</AvisoDeFalha>
        <Botao papel="denovo" onClick={() => setTentativa((antes) => antes + 1)}>
          Tentar de novo
        </Botao>
      </>
    )
  return <assunto.Leitor tutorial={assunto.tutorial} watermark={marca} headingLevel={3} />
}
