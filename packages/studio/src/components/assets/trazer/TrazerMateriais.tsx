import { type JSX, type KeyboardEvent, useId, useMemo, useRef, useState } from 'react'
import { PROJECT_ASSET_LIMITS, type ProjectAsset, projectAssetBudgetChars } from '#core'
import { Button, Modal } from '#ui'
import { personalIdOf } from '../../../asset-library/personalSync'
import { useT } from '../../../studio/i18n'
import type { StudioMoldaCreationSummary } from '../../../studio/molda-library'
import type { StudioPintaDrawingSummary } from '../../../studio/pinta-library'
import type { StudioTeamArtSummary } from '../../../studio/team-library'
import { creation3DNoteKey, creationBlockedFor3D } from '../has3DConsumer'
import { useMoldaImporter } from '../importers/useMoldaImporter'
import { usePintaImporter } from '../importers/usePintaImporter'
import { useTeamImporter } from '../importers/useTeamImporter'
import { teamArtNeeds3D } from '../TeamImportDialog'
import { Miniatura, SeloDoItem, tipoComDetalhe } from './TrazerPecas'
import {
  bytesDoDataUrl,
  combinaComABusca,
  contarTipos,
  estadoDoItem,
  type ItemTrazer,
  itemDaCriacao,
  itemDaEquipe,
  itemDoDesenho,
  MOLDA_TIPOS,
  novoNaGaleria,
  ordenar,
  PINTA_TIPOS,
  passaNoUso,
  type TrazerFonte,
  type TrazerOrdem,
  type TrazerTipo,
  type TrazerUso,
  type TrazerVista,
  tamanhoDoProjeto,
  tamanhoLegivel,
} from './trazerModel'

/**
 * "Trazer materiais" do Arquiteto, do Visionário e do Realizador (16/12/2026, canvas "Trazer do
 * Pinta e do Molda: janelas por faixa"): UMA janela com as abas de fonte (Pinta, Molda, Equipe;
 * só as que o host fornece), os filtros à esquerda, marcar vários (clique, Espaço, Ctrl+A) e
 * trazer todos de uma vez (Enter ou o botão da barra). Cada item passa pelo mesmo importador da
 * janela de sempre, um por vez; o que já está no projeto é atualizado, nunca duplicado. Erro num
 * item não para os outros. Só JavaScript (o Python segue nas janelas de sempre).
 */
export interface TrazerMateriaisProps {
  onClose: () => void
  /** Depois de cada import (o painel relê "Meus desenhos"). */
  onImported?: () => void
  /** A aba que abre primeiro (a porta de onde veio). */
  fonteInicial?: TrazerFonte
  /** Trouxe alguma coisa: o nome do último (o Pro escolhe o material). */
  onBrought?: (nomes: string[]) => void
}

/** Os campos de texto onde as teclas da janela não valem. */
const emCampo = (alvo: EventTarget | null) =>
  alvo instanceof HTMLElement &&
  (alvo.tagName === 'INPUT' ||
    alvo.tagName === 'SELECT' ||
    alvo.tagName === 'TEXTAREA' ||
    alvo.isContentEditable)

interface Pausa {
  nome: string
  losses: string[]
  responder: (aceitar: boolean) => void
}

export default function TrazerMateriais({
  onClose,
  onImported,
  fonteInicial,
  onBrought,
}: TrazerMateriaisProps): JSX.Element {
  const t = useT()
  const pinta = usePintaImporter({ onClose, onImported })
  const molda = useMoldaImporter({ onImported })
  const equipe = useTeamImporter({ onImported })
  const assets = pinta.assets

  const fontes = useMemo(
    () =>
      (['pinta', 'molda', 'equipe'] as const).filter((fonte) =>
        fonte === 'pinta'
          ? !!pinta.adapter
          : fonte === 'molda'
            ? !!molda.adapter
            : !!equipe.adapter,
      ),
    [pinta.adapter, molda.adapter, equipe.adapter],
  )
  const [fonte, setFonte] = useState<TrazerFonte>(
    fonteInicial && fontes.includes(fonteInicial as never) ? fonteInicial : (fontes[0] ?? 'pinta'),
  )

  const desenhos: StudioPintaDrawingSummary[] =
    pinta.load.phase === 'ready' ? pinta.load.drawings : []
  const criacoes: StudioMoldaCreationSummary[] =
    molda.load.phase === 'ready' ? molda.load.creations : []
  const artes: StudioTeamArtSummary[] = equipe.load.phase === 'ready' ? equipe.load.items : []
  const itensPorFonte = useMemo(
    () => ({
      pinta: desenhos.map(itemDoDesenho),
      molda: criacoes.map(itemDaCriacao),
      equipe: artes.map(itemDaEquipe),
    }),
    [desenhos, criacoes, artes],
  )
  const todos = useMemo(
    () => [...itensPorFonte.pinta, ...itensPorFonte.molda, ...itensPorFonte.equipe],
    [itensPorFonte],
  )
  const fase = (f: TrazerFonte) =>
    f === 'pinta' ? pinta.load.phase : f === 'molda' ? molda.load.phase : equipe.load.phase

  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState<TrazerOrdem>('novos')
  const [vista, setVista] = useState<TrazerVista>('grade')
  const [tipo, setTipo] = useState<TrazerTipo | null>(null)
  const [uso, setUso] = useState<TrazerUso>('qualquer')
  const [selecao, setMarcados] = useState<ReadonlySet<string>>(() => new Set())
  const [foco, setFoco] = useState<string | null>(null)
  const [trazendo, setTrazendo] = useState<{ i: number; n: number } | null>(null)
  const [pausa, setPausa] = useState<Pausa | null>(null)
  const [resultado, setResultado] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [agora] = useState(() => Date.now())
  const buscaRef = useRef<HTMLInputElement>(null)
  const ordemId = useId()

  const daFonte = itensPorFonte[fonte]
  const tiposDaFonte: readonly TrazerTipo[] =
    fonte === 'pinta' ? PINTA_TIPOS : fonte === 'molda' ? MOLDA_TIPOS : ['desenho', ...MOLDA_TIPOS]
  const contagens = useMemo(() => contarTipos(daFonte, (item) => item.tipo), [daFonte])
  const visiveis = useMemo(
    () =>
      ordenar(
        daFonte.filter(
          (item) =>
            (tipo === null || item.tipo === tipo) &&
            passaNoUso(estadoDoItem(item, assets), uso) &&
            combinaComABusca([item.name, item.projectName, item.byName, item.missionTitle], busca),
        ),
        ordem,
      ),
    [daFonte, tipo, uso, busca, ordem, assets],
  )
  const focado = todos.find((item) => item.key === foco) ?? null

  const usado = tamanhoDoProjeto(assets, projectAssetBudgetChars)
  const nomeNoProjeto = (item: ItemTrazer): string =>
    assets.find((asset) => item.libId && personalIdOf(asset) === item.libId)?.name ?? item.name
  const assetDe = (item: ItemTrazer): ProjectAsset | undefined =>
    item.libId ? assets.find((asset) => personalIdOf(asset) === item.libId) : undefined

  const blockedNote = (item: ItemTrazer) => {
    if (item.tipo !== 'modelo' && item.tipo !== 'ceu') return null
    const gate = item.fonte === 'equipe' ? equipe.gate : molda.gate
    return creationBlockedFor3D(item.tipo === 'modelo' ? 'model' : 'sky', gate)
      ? t(creation3DNoteKey(gate))
      : null
  }
  // A galeria pode retirar um arquivo apagado em outro aparelho durante a importação.
  // A seleção continua entre filtros e fontes, mas só conta o que ainda pode entrar.
  const marcados = new Set(
    todos.filter((item) => selecao.has(item.key) && !blockedNote(item)).map((item) => item.key),
  )

  const marcar = (key: string) => {
    setResultado(null)
    setMarcados((agora) => {
      const novo = new Set(agora)
      if (novo.has(key)) novo.delete(key)
      else novo.add(key)
      return novo
    })
  }

  const trocarFonte = (nova: TrazerFonte) => {
    setFonte(nova)
    setTipo(null)
    setUso('qualquer')
  }

  /** Um item, pelo importador da fonte dele. `true` = entrou. */
  const trazerUm = async (item: ItemTrazer): Promise<boolean> => {
    if (item.fonte === 'pinta') {
      const desenho = desenhos.find((d) => d.id === item.id)
      if (!desenho) return false
      const fim = await pinta.add(desenho, undefined, {
        refresh: estadoDoItem(item, assets) !== 'fora',
      })
      return fim === 'ok'
    }
    if (item.fonte === 'molda') {
      const criacao = criacoes.find((c) => c.id === item.id)
      if (!criacao || creationBlockedFor3D(criacao.kind, molda.gate)) return false
      let fim = await molda.add(criacao)
      if (fim === 'review') {
        // O pedido chega pelo estado do hook; a pergunta é feita na barra, uma vez por item.
        const revisao = await esperarRevisao(() => revisoes.current.molda)
        if (!revisao) return false
        const aceitar = await perguntar(item.name, revisao.losses)
        molda.setReview(null)
        if (!aceitar) return false
        fim = await molda.add(criacao, revisao.token)
      }
      return fim === 'ok'
    }
    const arte = artes.find((a) => a.id === item.id)
    if (!arte || (teamArtNeeds3D(arte.kind) && !equipe.has3D)) return false
    let fim = await equipe.add(arte)
    if (fim === 'review') {
      const revisao = await esperarRevisao(() => revisoes.current.equipe)
      if (!revisao) return false
      const aceitar = await perguntar(item.name, revisao.losses)
      equipe.setReview(null)
      if (!aceitar) return false
      fim = await equipe.add(arte, revisao.token)
    }
    return fim === 'ok'
  }

  // O hook guarda o pedido de revisão num estado: lê pela ref da última renderização.
  const revisoes = useRef({ molda: molda.review, equipe: equipe.review })
  revisoes.current = { molda: molda.review, equipe: equipe.review }
  const esperarRevisao = async <R,>(ler: () => R | null): Promise<R | null> => {
    for (let tentativa = 0; tentativa < 20; tentativa++) {
      const lido = ler()
      if (lido) return lido
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    return null
  }
  const perguntar = (nome: string, losses: string[]) =>
    new Promise<boolean>((responder) => {
      setPausa({
        nome,
        losses,
        responder: (aceitar) => {
          setPausa(null)
          responder(aceitar)
        },
      })
    })

  const trazerMarcados = async () => {
    if (trazendo || marcados.size === 0) return
    const fila = todos.filter((item) => marcados.has(item.key))
    const trazidos: ItemTrazer[] = []
    const falhas: string[] = []
    setResultado(null)
    for (const [i, item] of fila.entries()) {
      setTrazendo({ i: i + 1, n: fila.length })
      const entrou = await trazerUm(item).catch(() => false)
      if (entrou) trazidos.push(item)
      else falhas.push(item.name)
    }
    setTrazendo(null)
    setMarcados((agora) => {
      const novo = new Set(agora)
      for (const item of trazidos) novo.delete(item.key)
      return novo
    })
    setResultado(
      falhas.length > 0
        ? t('trazerMateriais.resultado.parcial', {
            ok: trazidos.length,
            n: fila.length,
            nomes: falhas.join(', '),
          })
        : trazidos.length === 1
          ? t('trazerMateriais.resultado.um')
          : t('trazerMateriais.resultado.n', { n: trazidos.length }),
    )
    if (trazidos.length > 0) onBrought?.(trazidos.map((item) => item.name))
  }

  const teclas = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === '/' && !emCampo(e.target)) {
      e.preventDefault()
      buscaRef.current?.focus()
      return
    }
    if (emCampo(e.target)) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      setMarcados((agora) => {
        const novo = new Set(agora)
        for (const item of visiveis) if (!blockedNote(item)) novo.add(item.key)
        return novo
      })
      return
    }
    if (e.key === 'Enter' && marcados.size > 0) {
      e.preventDefault()
      void trazerMarcados()
    }
  }

  const copiar = (texto: string) => {
    void navigator.clipboard
      ?.writeText(texto)
      .then(() => {
        setCopiado(true)
        setTimeout(() => setCopiado(false), 1500)
      })
      .catch(() => {})
  }

  const nota =
    fonte === 'pinta'
      ? t('trazerMateriais.nota.pinta')
      : fonte === 'molda'
        ? t('trazerMateriais.nota.molda')
        : t('trazerMateriais.nota.equipe')

  const barra = (
    <div className="sz-trazer-m__barra" data-sz-trazer-barra="">
      {pausa ? (
        <div role="alert" className="sz-trazer-m__pausa">
          <p className="font-semibold text-sz-fg">
            {t('trazerMateriais.revisao', { nome: pausa.nome })}
          </p>
          <ul className="list-disc pl-5 text-xs">
            {pausa.losses.map((loss) => (
              <li key={loss}>{loss}</li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button variant="primary" size="sm" onClick={() => pausa.responder(true)}>
              {t('trazerMateriais.revisao.aceitar')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => pausa.responder(false)}>
              {t('trazerMateriais.revisao.pular')}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="sz-trazer-m__marcados" role="status">
            <p className="font-semibold text-sz-fg">
              {trazendo
                ? t('trazerMateriais.trazendo', { i: trazendo.i, n: trazendo.n })
                : marcados.size === 0
                  ? t('trazerMateriais.marcados.nada')
                  : marcados.size === 1
                    ? t('trazerMateriais.marcados.um')
                    : t('trazerMateriais.marcados.n', { n: marcados.size })}
            </p>
            <p className="text-xs text-sz-fg-soft">
              {resultado ??
                (marcados.size === 0
                  ? t('trazerMateriais.marcados.dica')
                  : t('trazerMateriais.marcados.misturar'))}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={marcados.size === 0 || !!trazendo}
            onClick={() => setMarcados(new Set())}
          >
            {t('trazerMateriais.desmarcar')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={marcados.size === 0 || !!trazendo}
            onClick={() => void trazerMarcados()}
          >
            {marcados.size === 0
              ? t('trazerMateriais.trazer')
              : marcados.size === 1
                ? t('trazerMateriais.trazer.um')
                : t('trazerMateriais.trazer.n', { n: marcados.size })}
          </Button>
        </>
      )}
    </div>
  )

  return (
    <Modal
      open
      onClose={onClose}
      title={t('trazerMateriais.titulo')}
      // O `!` vence o `max-w-[640px]` da base do Modal (o `cn` só junta as classes).
      className="sz-trazer-m__janela w-[1240px] max-w-[96vw]!"
      footer={barra}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: os atalhos valem na janela inteira. */}
      <section className="sz-trazer-m" data-sz-trazer-materiais="" onKeyDown={teclas}>
        <div className="sz-trazer-m__topo">
          <div
            role="tablist"
            aria-label={t('trazerMateriais.fontes')}
            className="sz-trazer-m__fontes"
          >
            {fontes.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={fonte === f}
                onClick={() => trocarFonte(f)}
                className="sz-trazer-m__fonte"
              >
                {t(`trazerMateriais.fonte.${f}`)}
                {fase(f) === 'ready' ? ` · ${itensPorFonte[f].length}` : ''}
              </button>
            ))}
          </div>
          <p className="sz-trazer-m__tamanho">
            {t('trazerMateriais.tamanho', {
              usado: tamanhoLegivel(usado),
              total: tamanhoLegivel(PROJECT_ASSET_LIMITS.maxAssetsTotalChars),
            })}
          </p>
        </div>

        <div className="sz-trazer-m__corpo" role="tabpanel">
          <aside className="sz-trazer-m__filtros">
            <p className="sz-trazer-m__filtro-titulo">{t('trazerMateriais.filtro.tipo')}</p>
            <fieldset className="sz-trazer__grupo">
              <legend className="sr-only">{t('trazerMateriais.filtro.tipo')}</legend>
              <button
                type="button"
                aria-pressed={tipo === null}
                onClick={() => setTipo(null)}
                className="sz-trazer-m__filtro"
              >
                {t('trazer.todos')} <span className="sz-trazer__numero">{daFonte.length}</span>
              </button>
              {tiposDaFonte.map((cada) => (
                <button
                  key={cada}
                  type="button"
                  aria-pressed={tipo === cada}
                  onClick={() => setTipo(tipo === cada ? null : cada)}
                  className="sz-trazer-m__filtro"
                >
                  {t(`trazer.tipos.${cada}`)}{' '}
                  <span className="sz-trazer__numero">{contagens.get(cada) ?? 0}</span>
                </button>
              ))}
            </fieldset>
            <p className="sz-trazer-m__filtro-titulo">{t('trazerMateriais.filtro.uso')}</p>
            <fieldset className="sz-trazer__grupo">
              <legend className="sr-only">{t('trazerMateriais.filtro.uso')}</legend>
              {(['qualquer', 'este', 'nenhum'] as const).map((cada) => (
                <button
                  key={cada}
                  type="button"
                  aria-pressed={uso === cada}
                  onClick={() => setUso(cada)}
                  className="sz-trazer-m__filtro"
                >
                  {t(`trazerMateriais.uso.${cada}`)}
                </button>
              ))}
            </fieldset>
            <dl className="sz-trazer-m__atalhos" aria-label={t('trazerMateriais.atalhos')}>
              <dt>
                <kbd>/</kbd>
              </dt>
              <dd>{t('trazerMateriais.atalho.procurar')}</dd>
              <dt>
                <kbd>Espaço</kbd>
              </dt>
              <dd>{t('trazerMateriais.atalho.marcar')}</dd>
              <dt>
                <kbd>Ctrl + A</kbd>
              </dt>
              <dd>{t('trazerMateriais.atalho.todos')}</dd>
              <dt>
                <kbd>Enter</kbd>
              </dt>
              <dd>{t('trazerMateriais.atalho.trazer')}</dd>
            </dl>
          </aside>

          <div className="sz-trazer-m__principal">
            <div className="sz-trazer__barra">
              <input
                ref={buscaRef}
                type="search"
                name="trazer-materiais-busca"
                autoComplete="off"
                value={busca}
                onChange={(e) => setBusca(e.currentTarget.value)}
                aria-label={t(`trazerMateriais.busca.${fonte}`)}
                placeholder={`${t(`trazerMateriais.busca.${fonte}`)}  ( / )`}
                className="sz-trazer__busca"
              />
              <label htmlFor={ordemId} className="sz-trazer__rotulo">
                {t('trazer.ordem')}
              </label>
              <select
                id={ordemId}
                value={ordem}
                onChange={(e) => setOrdem(e.currentTarget.value as TrazerOrdem)}
                className="sz-trazer__ordem"
              >
                <option value="novos">{t('trazer.ordem.novos')}</option>
                <option value="antigos">{t('trazer.ordem.antigos')}</option>
                <option value="nome">{t('trazer.ordem.nome')}</option>
              </select>
              <fieldset className="sz-trazer__grupo sz-trazer__vistas">
                <legend className="sr-only">{t('trazer.vista')}</legend>
                {(['grade', 'lista'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={vista === v}
                    onClick={() => setVista(v)}
                    className="sz-trazer__vista"
                  >
                    {t(`trazerMateriais.vista.${v}`)}
                    {v === 'grade' ? (
                      // Some quando a janela estreita tira colunas (o número deixaria de valer).
                      <span className="sz-trazer-m__por-linha">
                        {' · '}
                        {t('trazerMateriais.vista.porLinha')}
                      </span>
                    ) : null}
                  </button>
                ))}
              </fieldset>
            </div>

            {fase(fonte) === 'loading' ? (
              <p role="status" className="text-sm text-sz-fg-soft">
                {t(
                  fonte === 'molda'
                    ? 'moldaImport.loading'
                    : fonte === 'equipe'
                      ? 'teamImport.loading'
                      : 'pintaImport.loading',
                )}
              </p>
            ) : null}
            {fase(fonte) === 'error' ? (
              <div role="alert" className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-sz-fg-soft">
                  {t(
                    fonte === 'molda'
                      ? 'moldaImport.loadError'
                      : fonte === 'equipe'
                        ? 'teamImport.loadError'
                        : 'pintaImport.loadError',
                  )}
                </p>
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={
                    fonte === 'molda'
                      ? molda.reload
                      : fonte === 'equipe'
                        ? equipe.reload
                        : pinta.reload
                  }
                >
                  {t('pintaImport.retry')}
                </Button>
              </div>
            ) : null}
            {fase(fonte) === 'ready' && daFonte.length === 0 ? (
              <p className="text-sm text-sz-fg-soft">
                {t(
                  fonte === 'molda'
                    ? 'moldaImport.empty'
                    : fonte === 'equipe'
                      ? 'teamImport.empty'
                      : 'pintaImport.empty',
                )}
              </p>
            ) : null}
            {fase(fonte) === 'ready' && daFonte.length > 0 && visiveis.length === 0 ? (
              <p className="text-sm text-sz-fg-soft">{t('pintaImport.noResults')}</p>
            ) : null}

            {visiveis.length > 0 ? (
              <ul
                className={
                  vista === 'grade'
                    ? 'sz-trazer__grade sz-trazer-m__grade'
                    : 'sz-trazer__lista sz-trazer-m__lista'
                }
                aria-label={t(`trazerMateriais.fonte.${fonte}`)}
              >
                {visiveis.map((item) => {
                  const estado = estadoDoItem(item, assets)
                  const asset = assetDe(item)
                  const marcado = marcados.has(item.key)
                  const bloqueio = blockedNote(item)
                  const detalhe = [
                    tipoComDetalhe(t, item),
                    asset ? tamanhoLegivel(bytesDoDataUrl(asset.dataUrl)) : null,
                    item.byName ? t('trazerMateriais.feitoPor', { nome: item.byName }) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        aria-pressed={marcado}
                        aria-disabled={bloqueio ? true : undefined}
                        title={bloqueio ?? undefined}
                        aria-label={t('trazerMateriais.marcar', { nome: nomeNoProjeto(item) })}
                        onClick={() => {
                          if (!bloqueio) marcar(item.key)
                          setFoco(item.key)
                        }}
                        onFocus={() => setFoco(item.key)}
                        className="sz-trazer__cartao sz-trazer-m__cartao"
                        data-marcado={marcado ? '' : undefined}
                      >
                        <span aria-hidden="true" className="sz-trazer-m__caixa">
                          {bloqueio ? '🔒' : marcado ? '✓' : ''}
                        </span>
                        <Miniatura item={item} />
                        <code className="sz-trazer__nome" title={nomeNoProjeto(item)}>
                          {nomeNoProjeto(item)}
                        </code>
                        <span className="sz-trazer__tipo">{detalhe}</span>
                        <SeloDoItem
                          fonte={item.fonte}
                          estado={estado}
                          novo={novoNaGaleria(item.updatedAt, estado, agora)}
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : null}
            <p className="sz-trazer-m__nota" aria-live="polite">
              {(focado?.fonte === fonte && blockedNote(focado)) || nota}
            </p>

            {focado ? (
              <section className="sz-trazer-m__detalhe" aria-label={t('trazer.previa')}>
                <Miniatura item={focado} />
                <div className="min-w-0 flex-1">
                  <code className="font-semibold text-sz-fg">{nomeNoProjeto(focado)}</code>
                  <p className="text-xs text-sz-fg-soft">
                    {[
                      tipoComDetalhe(t, focado),
                      focado.tamanho,
                      focado.byName ? t('trazerMateriais.feitoPor', { nome: focado.byName }) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <Button
                  variant="subtle"
                  size="sm"
                  aria-label={t('trazerMateriais.copiarNome', { nome: nomeNoProjeto(focado) })}
                  onClick={() => copiar(nomeNoProjeto(focado))}
                >
                  {copiado ? t('trazerMateriais.copiado') : t('trazerMateriais.copiar')}
                </Button>
              </section>
            ) : null}
          </div>
        </div>
      </section>
    </Modal>
  )
}
