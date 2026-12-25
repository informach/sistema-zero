import { Abas, Desenho, Filtro, Procurar, Selo, usePecasDoKids } from '@sistemazero/ui/kids'
import { Grid2x2, List } from 'lucide-react'
import { type JSX, type ReactNode, type RefObject, useId } from 'react'
import { useT } from '../../../studio/i18n'
import { FIGURA_DO_TIPO } from '../pecasDaGaleria'
import {
  type ItemTrazer,
  type NoProjeto,
  TIPO_EMOJI,
  type TrazerFonte,
  type TrazerOrdem,
  type TrazerTipo,
  type TrazerVista,
} from './trazerModel'

/** A figura do cartão: a miniatura da galeria ou o desenho do tipo. */
export function Miniatura({
  item,
  grande = false,
}: {
  item: ItemTrazer
  grande?: boolean
}): JSX.Element {
  const kids = usePecasDoKids()
  if (item.thumb)
    return (
      <img
        src={item.thumb}
        alt=""
        loading="lazy"
        className={grande ? 'sz-trazer__figura sz-trazer__figura--grande' : 'sz-trazer__figura'}
        style={item.pixel ? { imageRendering: 'pixelated' } : undefined}
      />
    )
  return (
    <span
      aria-hidden="true"
      className={
        grande
          ? 'sz-trazer__figura sz-trazer__figura--grande sz-trazer__figura--emoji'
          : 'sz-trazer__figura sz-trazer__figura--emoji'
      }
    >
      {kids ? <Desenho icone={FIGURA_DO_TIPO[item.tipo].icone} /> : TIPO_EMOJI[item.tipo]}
    </span>
  )
}

/** "Novo no Pinta", "No projeto" ou "No projeto · mudou no Pinta". Nada nos outros casos. */
export function SeloDoItem({
  fonte,
  estado,
  novo,
}: {
  fonte: TrazerFonte
  estado: NoProjeto
  novo: boolean
}): JSX.Element | null {
  const t = useT()
  const kids = usePecasDoKids()
  const de = fonte === 'molda' ? 'molda' : 'pinta'
  const selo =
    estado === 'mudou'
      ? ({ tipo: 'lembrete', antigo: 'mudou', texto: t(`trazer.selo.mudou.${de}`) } as const)
      : estado === 'no-projeto'
        ? ({ tipo: 'feito', antigo: 'no', texto: t('trazer.selo.noProjeto') } as const)
        : novo && fonte !== 'equipe'
          ? ({ tipo: 'novo', antigo: 'novo', texto: t(`trazer.selo.novo.${de}`) } as const)
          : null
  if (!selo) return null
  return kids ? (
    <Selo tipo={selo.tipo}>{selo.texto}</Selo>
  ) : (
    <span className={`sz-trazer__selo sz-trazer__selo--${selo.antigo}`}>{selo.texto}</span>
  )
}

/** A linha "Tipo · detalhe" do cartão. */
export function tipoComDetalhe(t: (key: string) => string, item: ItemTrazer): string {
  const tipo = t(`trazer.tipo.${item.tipo}`)
  return item.detalhe ? `${tipo} · ${item.detalhe}` : tipo
}

const ORDENS = ['novos', 'antigos', 'nome'] as const
const VISTAS = ['grade', 'lista'] as const

/** Procurar, a ordem e o jeito de ver a galeria: a mesma barra nas duas janelas. */
export function BarraDoTrazer({
  nome,
  rotulo,
  atalho,
  caixa,
  busca,
  onBusca,
  ordem,
  onOrdem,
  vista,
  onVista,
  nomeDaVista,
}: {
  /** O `name` da caixa de procurar. */
  nome: string
  rotulo: string
  /** Fora do Kids: a tecla que leva à caixa, escrita dentro dela. */
  atalho?: string
  caixa?: RefObject<HTMLInputElement | null>
  busca: string
  onBusca: (busca: string) => void
  ordem: TrazerOrdem
  onOrdem: (ordem: TrazerOrdem) => void
  vista: TrazerVista
  onVista: (vista: TrazerVista) => void
  nomeDaVista: (vista: TrazerVista) => ReactNode
}): JSX.Element {
  const t = useT()
  const ordemId = useId()
  if (usePecasDoKids())
    return (
      <div className="sz-trazer__barra">
        <Procurar caixa={caixa} rotulo={rotulo} valor={busca} onMudar={onBusca} />
        <Filtro
          emLista
          rotulo={t('trazer.ordem')}
          opcoes={ORDENS.map((id) => ({ id, nome: t(`trazer.ordem.${id}`) }))}
          aberta={ordem}
          onAbrir={onOrdem}
        />
        <Abas
          rotulo={t('trazer.vista')}
          abas={VISTAS.map((id) => ({
            id,
            nome: t(`trazer.vista.${id}`),
            icone: id === 'grade' ? Grid2x2 : List,
          }))}
          aberta={vista}
          onAbrir={onVista}
        />
      </div>
    )
  return (
    <div className="sz-trazer__barra">
      <input
        ref={caixa}
        type="search"
        name={nome}
        autoComplete="off"
        value={busca}
        onChange={(e) => onBusca(e.currentTarget.value)}
        aria-label={rotulo}
        placeholder={atalho ? `${rotulo}  ( ${atalho} )` : rotulo}
        className="sz-trazer__busca"
      />
      <label htmlFor={ordemId} className="sz-trazer__rotulo">
        {t('trazer.ordem')}
      </label>
      <select
        id={ordemId}
        value={ordem}
        onChange={(e) => onOrdem(e.currentTarget.value as TrazerOrdem)}
        className="sz-trazer__ordem"
      >
        {ORDENS.map((id) => (
          <option key={id} value={id}>
            {t(`trazer.ordem.${id}`)}
          </option>
        ))}
      </select>
      <fieldset className="sz-trazer__grupo sz-trazer__vistas">
        <legend className="sr-only">{t('trazer.vista')}</legend>
        {VISTAS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={vista === id}
            onClick={() => onVista(id)}
            className="sz-trazer__vista"
          >
            {nomeDaVista(id)}
          </button>
        ))}
      </fieldset>
    </div>
  )
}

/** Mostrar só um tipo, com quantos há de cada: em fichas (a página) ou em coluna (a janela). */
export function FiltroDeTipo({
  legenda,
  tipos,
  total,
  contagens,
  tipo,
  onTipo,
  emColuna = false,
}: {
  legenda: string
  tipos: readonly TrazerTipo[]
  total: number
  contagens: ReadonlyMap<TrazerTipo, number>
  tipo: TrazerTipo | null
  onTipo: (tipo: TrazerTipo | null) => void
  emColuna?: boolean
}): JSX.Element {
  const t = useT()
  const ficha = emColuna ? 'sz-trazer-m__filtro' : 'sz-trazer__ficha'
  return (
    <fieldset className={`sz-trazer__grupo ${emColuna ? '' : 'sz-trazer__fichas'}`}>
      <legend className="sr-only">{legenda}</legend>
      <button
        type="button"
        aria-pressed={tipo === null}
        onClick={() => onTipo(null)}
        className={ficha}
      >
        {t('trazer.todos')} <span className="sz-trazer__numero">{total}</span>
      </button>
      {tipos.map((cada) => (
        <button
          key={cada}
          type="button"
          aria-pressed={tipo === cada}
          onClick={() => onTipo(tipo === cada ? null : cada)}
          className={ficha}
        >
          {t(`trazer.tipos.${cada}`)}{' '}
          <span className="sz-trazer__numero">{contagens.get(cada) ?? 0}</span>
        </button>
      ))}
    </fieldset>
  )
}
