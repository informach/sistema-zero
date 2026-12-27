import { AvisoDeFalha, BotaoDePainel, usePecasDoKids } from '@sistemazero/ui/kids'
import { ArrowLeft, Download } from 'lucide-react'
import { type JSX, type ReactNode, useMemo, useState } from 'react'
import type { ProjectAsset } from '#core'
import { Button } from '#ui'
import { personalIdOf } from '../../../asset-library/personalSync'
import { useT } from '../../../studio/i18n'
import type { StudioMoldaCreationSummary } from '../../../studio/molda-library'
import type { StudioPintaDrawingSummary } from '../../../studio/pinta-library'
import { creation3DNoteKey, creationBlockedFor3D } from '../has3DConsumer'
import { useMoldaImporter } from '../importers/useMoldaImporter'
import { usePintaImporter } from '../importers/usePintaImporter'
import { EstadoDaGaleria, RevisaoDaCriacao, textosDaGaleria } from '../pecasDaGaleria'
import { EmptyHint } from '../tabs/common'
import { DesenhoNoJogo } from './DesenhoNoJogo'
import { BarraDoTrazer, FiltroDeTipo, Miniatura, SeloDoItem, tipoComDetalhe } from './TrazerPecas'
import {
  assetDoItem,
  combinaComABusca,
  contarTipos,
  dataCurta,
  estadoDoItem,
  type ItemTrazer,
  itemDaCriacao,
  itemDoDesenho,
  MOLDA_TIPOS,
  type NoProjeto,
  novoNaGaleria,
  ordenar,
  PINTA_TIPOS,
  type TrazerOrdem,
  type TrazerTipo,
  type TrazerVista,
} from './trazerModel'

/**
 * "Trazer do Pinta / do Molda" no Construtor e no Inventor (16/12/2026, canvas "Trazer do Pinta e
 * do Molda: janelas por faixa"): uma PÁGINA dentro da janela "Materiais do jogo", no lugar da
 * janela empilhada. Busca, ordem, fichas de tipo com o número, grade ou lista e a prévia grande
 * do escolhido, com a dica do tipo e o botão. Trazer usa os mesmos importadores da janela de
 * sempre (`usePintaImporter`, `useMoldaImporter`). Só JavaScript: o Python segue na janela de
 * sempre (precisa da escolha de imagem).
 */
export interface TrazerPaginaProps {
  fonte: 'pinta' | 'molda'
  /** O + da fileira Cenários: só fundos e mapas, entra como cenário. */
  cenario?: boolean
  /** O Inventor: 6 por linha, lista primeiro e o nome de código na prévia. */
  inventor?: boolean
  onBack: () => void
  /** Trouxe: quem abriu volta para a aba certa com o nome. */
  onBrought: (nome: string) => void
  /** Depois de cada import (o painel relê "Meus desenhos"). */
  onImported?: () => void
}

export default function TrazerPagina(props: TrazerPaginaProps): JSX.Element {
  return props.fonte === 'pinta' ? <PaginaDoPinta {...props} /> : <PaginaDoMolda {...props} />
}

/** Os papéis do Pinta que viram cenário (o fundo e o mapa desenhado inteiro). */
const CENARIO_ROLES = new Set<StudioPintaDrawingSummary['role']>(['background', 'tilemap'])

function PaginaDoPinta({
  cenario = false,
  inventor = false,
  onBack,
  onBrought,
  onImported,
}: TrazerPaginaProps): JSX.Element {
  const t = useT()
  const kids = usePecasDoKids()
  const [trazido, setTrazido] = useState<ItemTrazer | null>(null)
  const pinta = usePintaImporter({ onClose: onBack, onImported, cenario })
  const desenhos = useMemo(
    () =>
      pinta.load.phase === 'ready'
        ? pinta.load.drawings.filter((d) => !cenario || CENARIO_ROLES.has(d.role))
        : [],
    [pinta.load, cenario],
  )
  const porId = useMemo(() => new Map(desenhos.map((d) => [d.id, d])), [desenhos])
  const itens = useMemo(() => desenhos.map(itemDoDesenho), [desenhos])

  const acao = (item: ItemTrazer, estado: NoProjeto): AcaoDaPrevia => {
    const desenho = porId.get(item.id)
    const asset = assetDoItem(item.libId, pinta.assets)
    const trazendo = pinta.busyId === item.id
    const ocupado = pinta.busyId !== null
    const rodar = async (options?: { refresh?: boolean }) => {
      if (!desenho) return
      const fim = await pinta.add(desenho, undefined, options)
      if (fim === 'ok') {
        if (kids && !cenario) setTrazido(item)
        else onBrought(item.name)
      }
    }
    if (cenario || (estado === 'fora' && desenho?.role === 'background'))
      return {
        label: trazendo ? t('trazer.acao.trazendo') : t('trazer.acao.cenario'),
        disabled: ocupado,
        onClick: () => void rodar(),
      }
    if (estado === 'fora')
      return {
        label: trazendo ? t('trazer.acao.trazendo') : t('trazer.acao.adicionar'),
        disabled: ocupado,
        onClick: () => void rodar(),
      }
    // Já no jogo: "Atualizar" quando o Pinta mudou, e nos casos que a janela de sempre já deixava
    // trazer de novo (o mapa regional, o vetor que entrou como imagem).
    const podeAtualizar =
      estado === 'mudou' ||
      !!asset?.regional ||
      (desenho?.style === 'vector' && !!asset && !asset.dataUrl.startsWith('data:image/svg+xml'))
    if (podeAtualizar)
      return {
        label: trazendo ? t('trazer.acao.trazendo') : t('trazer.acao.atualizar'),
        disabled: ocupado,
        onClick: () => void rodar({ refresh: true }),
      }
    return { label: t('trazer.acao.jaEsta'), disabled: true, onClick: () => {} }
  }

  const dica = (item: ItemTrazer, estado: NoProjeto): string => {
    if (estado === 'mudou') return t('trazer.dica.mudou.pinta')
    if (estado === 'no-projeto') return t('trazer.dica.noProjeto')
    const desenho = porId.get(item.id)
    if (item.tipo === 'personagem')
      return desenho?.frames && desenho.frames > 1
        ? t('trazer.dica.personagem.quadros', { n: desenho.frames })
        : t('trazer.dica.personagem')
    return t(`trazer.dica.${item.tipo}`)
  }

  if (trazido)
    return (
      <DesenhoNoJogo
        desenho={trazido}
        continuar={() => onBrought(trazido.name)}
        trazerOutro={() => setTrazido(null)}
      />
    )
  return (
    <PaginaLayout
      fonte="pinta"
      titulo={t(cenario ? 'trazer.titulo.cenario' : 'trazer.titulo.pinta')}
      contagem={
        desenhos.length === 1
          ? t('trazer.contagem.pinta.um')
          : t('trazer.contagem.pinta', { n: desenhos.length })
      }
      busca={t('trazer.busca.pinta')}
      tipos={cenario ? ['cenario', 'mapa'] : PINTA_TIPOS}
      itens={itens}
      assets={pinta.assets}
      fase={pinta.load.phase}
      onRetry={pinta.reload}
      inventor={inventor}
      erro={pinta.error}
      acao={acao}
      dica={dica}
      onBack={onBack}
    />
  )
}

function PaginaDoMolda({
  inventor = false,
  onBack,
  onBrought,
  onImported,
}: TrazerPaginaProps): JSX.Element {
  const t = useT()
  const molda = useMoldaImporter({ onImported })
  const criacoes: StudioMoldaCreationSummary[] =
    molda.load.phase === 'ready' ? molda.load.creations : []
  const porId = useMemo(() => new Map(criacoes.map((c) => [c.id, c])), [criacoes])
  const itens = useMemo(() => criacoes.map(itemDaCriacao), [criacoes])

  const acao = (item: ItemTrazer, estado: NoProjeto): AcaoDaPrevia => {
    const criacao = porId.get(item.id)
    const trazendo = molda.busyId === item.id
    const ocupado = molda.busyId !== null
    if (criacao && creationBlockedFor3D(criacao.kind, molda.gate))
      return {
        label: t('trazer.acao.adicionar'),
        disabled: true,
        onClick: () => {},
        nota: t(creation3DNoteKey(molda.gate)),
      }
    if (estado === 'no-projeto')
      return { label: t('trazer.acao.jaEsta'), disabled: true, onClick: () => {} }
    return {
      label: trazendo
        ? t('trazer.acao.trazendo')
        : t(estado === 'mudou' ? 'trazer.acao.atualizar' : 'trazer.acao.adicionar'),
      disabled: ocupado,
      onClick: () => {
        if (!criacao) return
        void molda.add(criacao).then((fim) => {
          if (fim === 'ok') onBrought(item.name)
        })
      },
    }
  }

  const dica = (item: ItemTrazer, estado: NoProjeto): string => {
    if (estado === 'mudou') return t('trazer.dica.mudou.molda')
    if (estado === 'no-projeto') return t('trazer.dica.noProjeto')
    return t(`trazer.dica.${item.tipo}`)
  }

  const review = molda.review
  const revisao = review ? (
    <RevisaoDaCriacao
      nome={review.creation.name}
      perdas={review.losses}
      ocupado={molda.busyId !== null}
      onAceitar={() =>
        void molda.add(review.creation, review.token).then((fim) => {
          if (fim === 'ok') onBrought(review.creation.name)
        })
      }
      onDesistir={() => molda.setReview(null)}
    />
  ) : null

  return (
    <PaginaLayout
      fonte="molda"
      titulo={t('trazer.titulo.molda')}
      contagem={
        criacoes.length === 1
          ? t('trazer.contagem.molda.um')
          : t('trazer.contagem.molda', { n: criacoes.length })
      }
      busca={t('trazer.busca.molda')}
      tipos={MOLDA_TIPOS}
      itens={itens}
      assets={molda.assets}
      fase={molda.load.phase}
      onRetry={molda.reload}
      inventor={inventor}
      erro={molda.error}
      acao={acao}
      dica={dica}
      extraDaPrevia={revisao}
      onBack={onBack}
    />
  )
}

interface AcaoDaPrevia {
  label: string
  disabled: boolean
  onClick: () => void
  /** Uma frase embaixo do botão (o modelo que pede o Jogo 3D). */
  nota?: string
}

interface PaginaLayoutProps {
  fonte: 'pinta' | 'molda'
  titulo: string
  contagem: string
  busca: string
  tipos: readonly TrazerTipo[]
  itens: readonly ItemTrazer[]
  assets: readonly ProjectAsset[]
  fase: 'loading' | 'error' | 'ready'
  onRetry: () => void
  inventor: boolean
  erro: string | null
  acao: (item: ItemTrazer, estado: NoProjeto) => AcaoDaPrevia
  dica: (item: ItemTrazer, estado: NoProjeto) => string
  extraDaPrevia?: ReactNode
  onBack: () => void
}

function PaginaLayout({
  fonte,
  titulo,
  contagem,
  busca: buscaPlaceholder,
  tipos,
  itens,
  assets,
  fase,
  onRetry,
  inventor,
  erro,
  acao,
  dica,
  extraDaPrevia,
  onBack,
}: PaginaLayoutProps): JSX.Element {
  const t = useT()
  const kids = usePecasDoKids()
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState<TrazerOrdem>('novos')
  const [vista, setVista] = useState<TrazerVista>(inventor ? 'lista' : 'grade')
  const [tipo, setTipo] = useState<TrazerTipo | null>(null)
  const [escolhido, setEscolhido] = useState<string | null>(null)
  // A hora do "Novo no Pinta" e do "hoje, 14:02" fica parada enquanto a página está aberta.
  const [agora] = useState(() => Date.now())

  const contagens = useMemo(() => contarTipos(itens, (item) => item.tipo), [itens])
  const visiveis = useMemo(
    () =>
      ordenar(
        itens.filter(
          (item) =>
            (tipo === null || item.tipo === tipo) &&
            combinaComABusca([item.name, item.projectName], busca),
        ),
        ordem,
      ),
    [itens, tipo, busca, ordem],
  )
  // Sem escolha (ou com o escolhido fora do filtro), a prévia mostra o primeiro da lista.
  const atual = visiveis.find((item) => item.key === escolhido) ?? visiveis[0] ?? null
  const estadoDe = (item: ItemTrazer) => estadoDoItem(item, assets)

  return (
    <section
      className="sz-trazer"
      data-sz-trazer-pagina={fonte}
      data-sz-trazer-inventor={inventor ? '' : undefined}
      aria-label={titulo}
    >
      <div className="sz-trazer__topo">
        {kids ? (
          <BotaoDePainel icone={ArrowLeft} aria-label={t('trazer.voltar')} onClick={onBack}>
            {t('trazer.materiais')}
          </BotaoDePainel>
        ) : (
          <>
            <button
              type="button"
              className="sz-trazer__voltar"
              aria-label={t('trazer.voltar')}
              onClick={onBack}
            >
              <span aria-hidden="true">←</span> {t('trazer.materiais')}
            </button>
            <span aria-hidden="true" className="text-sz-fg-soft">
              /
            </span>
          </>
        )}
        <h3 className="sz-trazer__titulo">{titulo}</h3>
        {fase === 'ready' ? <span className="sz-trazer__contagem">{contagem}</span> : null}
      </div>

      <BarraDoTrazer
        nome="trazer-busca"
        rotulo={buscaPlaceholder}
        busca={busca}
        onBusca={setBusca}
        ordem={ordem}
        onOrdem={setOrdem}
        vista={vista}
        onVista={setVista}
        nomeDaVista={(v) => t(`trazer.vista.${v}`)}
      />

      <FiltroDeTipo
        legenda={t('trazer.tipos')}
        tipos={tipos}
        total={itens.length}
        contagens={contagens}
        tipo={tipo}
        onTipo={setTipo}
      />

      <div className="sz-trazer__corpo">
        <div className="sz-trazer__galeria">
          <EstadoDaGaleria
            fase={fase}
            quantos={itens.length}
            visiveis={visiveis.length}
            textos={textosDaGaleria(t, `${fonte}Import`)}
            onRetry={onRetry}
          />
          {visiveis.length > 0 ? (
            <ul
              className={vista === 'grade' ? 'sz-trazer__grade' : 'sz-trazer__lista'}
              aria-label={titulo}
            >
              {visiveis.map((item) => {
                const estado = estadoDe(item)
                const novo = novoNaGaleria(item.updatedAt, estado, agora)
                const marcado = atual?.key === item.key
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      aria-pressed={marcado}
                      aria-label={item.name}
                      onClick={() => setEscolhido(item.key)}
                      className="sz-trazer__cartao"
                    >
                      <Miniatura item={item} />
                      <span className="sz-trazer__nome" title={item.name}>
                        {item.name}
                      </span>
                      <span className="sz-trazer__tipo">{tipoComDetalhe(t, item)}</span>
                      {vista === 'lista' ? (
                        <>
                          <span className="sz-trazer__tamanho">{item.tamanho ?? ''}</span>
                          <span className="sz-trazer__data">
                            {typeof item.updatedAt === 'number'
                              ? dataCurta(item.updatedAt, agora)
                              : ''}
                          </span>
                        </>
                      ) : null}
                      <SeloDoItem fonte={fonte} estado={estado} novo={novo} />
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>

        <aside className="sz-trazer__previa" aria-label={t('trazer.previa')}>
          <p className="sz-trazer__previa-rotulo">{t('trazer.previa')}</p>
          {atual ? (
            <Previa
              item={atual}
              fonte={fonte}
              estado={estadoDe(atual)}
              assets={assets}
              inventor={inventor}
              acao={acao(atual, estadoDe(atual))}
              dica={dica(atual, estadoDe(atual))}
              erro={erro}
              extra={extraDaPrevia}
            />
          ) : (
            <EmptyHint>{t('trazer.previa.vazia')}</EmptyHint>
          )}
        </aside>
      </div>
    </section>
  )
}

function Previa({
  item,
  fonte,
  estado,
  assets,
  inventor,
  acao,
  dica,
  erro,
  extra,
}: {
  item: ItemTrazer
  fonte: 'pinta' | 'molda'
  estado: NoProjeto
  assets: readonly ProjectAsset[]
  inventor: boolean
  acao: AcaoDaPrevia
  dica: string
  erro: string | null
  extra?: ReactNode
}): JSX.Element {
  const t = useT()
  const kids = usePecasDoKids()
  // O nome de código é o do material no projeto (pode ter ganhado sufixo); fora dele, o da galeria.
  const nomeDeCodigo =
    assets.find((asset) => item.libId && personalIdOf(asset) === item.libId)?.name ?? item.name
  const noProjeto =
    estado === 'fora'
      ? t('trazer.noProjeto.nao')
      : estado === 'mudou'
        ? t(`trazer.noProjeto.mudou.${fonte}`)
        : t('trazer.noProjeto.sim')
  return (
    <div className="sz-trazer__previa-corpo">
      <Miniatura item={item} grande />
      <h4 className="sz-trazer__previa-nome">{item.name}</h4>
      <dl className="sz-trazer__fatos">
        <dt>{t('trazer.campo.tipo')}</dt>
        <dd>{tipoComDetalhe(t, item)}</dd>
        {item.tamanho ? (
          <>
            <dt>{t('trazer.campo.tamanho')}</dt>
            <dd>{item.tamanho}</dd>
          </>
        ) : null}
        <dt>{t('trazer.campo.noProjeto')}</dt>
        <dd data-sz-trazer-estado={estado}>{noProjeto}</dd>
        {inventor ? (
          <>
            <dt>{t('trazer.campo.codigo')}</dt>
            <dd>
              <code>{nomeDeCodigo}</code>
            </dd>
          </>
        ) : null}
      </dl>
      <p className="sz-trazer__dica">{dica}</p>
      {erro ? (
        kids ? (
          <AvisoDeFalha>{erro}</AvisoDeFalha>
        ) : (
          <p role="alert" className="sz-trazer__erro">
            {erro}
          </p>
        )
      ) : null}
      {extra ?? (
        <>
          <Button
            variant="primary"
            icone={Download}
            disabled={acao.disabled}
            onClick={acao.onClick}
            className="sz-trazer__acao"
          >
            {acao.label}
          </Button>
          {acao.nota ? <EmptyHint>{acao.nota}</EmptyHint> : null}
        </>
      )}
    </div>
  )
}
