'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  MORADA_CATALOG,
  type MoradaBuildType,
  type MoradaRoom,
  moradaBuildType,
  moradaFileUrl,
} from '@sistemazero/core/morada'
import {
  Archive,
  ArrowLeft,
  BedDouble,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Eye,
  Footprints,
  Frame,
  Gift,
  Grid3x3,
  Heart,
  Image as ImageIcon,
  LampDesk,
  Layers,
  LayoutGrid,
  Lightbulb,
  List,
  type LucideIcon,
  Move,
  Palette,
  Sofa,
  Sparkles,
  Square,
  Sun,
  Trophy,
  X,
} from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { LIGHTING_PRESETS, ROOM_THEME_INFO, ROOM_WALL_PALETTE } from '../../../lib/room-catalog'
import {
  Botao,
  BotaoDeDesenho,
  type CorDeFuncao,
  desde,
  Familias,
  Filtro,
  Janela,
  Linha,
  Lista,
  PecaDaLoja,
  Prateleira,
  Procurar,
} from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import type { MoradaShopFilter } from './morada-editor-model'
import type { MoradaRoomControls, PecaDoQuarto } from './morada-room-controls'
import type { RoomBuilderTab } from './room-builder-model'
import { RoomShopThumbnail } from './room-shop-thumbnail'

/** O painel ao lado do quarto: as peças para pôr, a construção e o que já está nele. */

type Familia = Exclude<RoomBuilderTab, 'piso' | 'parede'>
export type LugarDoPainel = 'decorar' | 'construir' | 'quarto'

const FAMILIAS: readonly { id: Familia; nome: string; icone: LucideIcon; cor: CorDeFuncao }[] = [
  { id: 'moveis', nome: 'Móveis', icone: BedDouble, cor: 'azul' },
  { id: 'enfeites', nome: 'Enfeites', icone: ImageIcon, cor: 'roxo' },
  { id: 'trofeus', nome: 'Troféus', icone: Trophy, cor: 'amarelo' },
  { id: 'plantas', nome: 'Plantas', icone: Heart, cor: 'verde' },
  { id: 'luzes', nome: 'Luzes', icone: Lightbulb, cor: 'laranja' },
  { id: 'clima', nome: 'Clima', icone: Sun, cor: 'azul' },
  { id: 'bichinho', nome: 'Bichinho', icone: Footprints, cor: 'rosa' },
  { id: 'tema', nome: 'Tema', icone: Palette, cor: 'roxo' },
]
const LUGARES: readonly {
  id: LugarDoPainel
  nome: string
  icone: LucideIcon
  cor: CorDeFuncao
}[] = [
  { id: 'decorar', nome: 'Decorar', icone: Sparkles, cor: 'azul' },
  { id: 'construir', nome: 'Construir', icone: Layers, cor: 'laranja' },
  { id: 'quarto', nome: 'No quarto', icone: List, cor: 'cinza' },
]
const FILTROS: readonly { id: MoradaShopFilter; nome: string; icone: LucideIcon }[] = [
  { id: 'todos', nome: 'Tudo', icone: LayoutGrid },
  { id: 'grandes', nome: 'Grandes', icone: Sofa },
  { id: 'em-cima', nome: 'Em cima', icone: LampDesk },
  { id: 'parede', nome: 'Na parede', icone: Frame },
]
/** Quantas peças aparecem de cada vez: só de móveis são mais de mil. */
const LEVA = 24
const O_QUE_ENTRA = 'O que vai entrar?'

interface PropsDoPainel {
  c: MoradaRoomControls
  faixa: AgeBand
  lugar: LugarDoPainel
  onLugar: (lugar: LugarDoPainel) => void
  /** A peça que o "Achar" acendeu. */
  acesa: string | null
  onAchar: (id: string) => void
  onMexer: (id: string) => void
}

export function PainelDoQuarto(props: PropsDoPainel) {
  if (props.faixa === 'faisca') return <PainelDaFaisca {...props} />
  const { c, faixa, lugar, onLugar } = props
  return (
    <>
      <Familias rotulo="O que fazer" itens={LUGARES} aberta={lugar} onAbrir={onLugar} colunas={3} />
      {lugar === 'decorar' ? (
        <Decorar c={c} faixa={faixa} />
      ) : lugar === 'construir' ? (
        <Construir c={c} faixa={faixa} />
      ) : (
        <NoQuarto {...props} />
      )}
    </>
  )
}

const DA_FAISCA: readonly Familia[] = ['moveis', 'enfeites', 'bichinho', 'luzes']
const NA_FRENTE = DA_FAISCA.flatMap((id) => FAMILIAS.filter((f) => f.id === id))
const EM_VER_MAIS = [
  ...FAMILIAS.filter(({ id }) => !DA_FAISCA.includes(id)),
  ...LUGARES.filter(({ id }) => id !== 'decorar'),
]

/** Uma coisa por vez: primeiro as famílias, e as peças só depois de escolher uma. */
function PainelDaFaisca(props: PropsDoPainel) {
  const { c, faixa, lugar, onLugar } = props
  const [aberta, setAberta] = useState<Familia | null>(null)
  const [mais, setMais] = useState(false)
  const abrir = (id: Familia | LugarDoPainel) => {
    if (id === 'construir' || id === 'quarto' || id === 'decorar') return onLugar(id)
    onLugar('decorar')
    c.loja.abrir(id)
    setAberta(id)
  }
  const nome =
    lugar === 'decorar'
      ? FAMILIAS.find(({ id }) => id === aberta)?.nome
      : LUGARES.find(({ id }) => id === lugar)?.nome
  if (!nome)
    return (
      <>
        <TituloDoPainel>{O_QUE_ENTRA}</TituloDoPainel>
        <Familias
          rotulo={O_QUE_ENTRA}
          itens={NA_FRENTE}
          aberta={null}
          onAbrir={abrir}
          colunas={2}
          grandes
        />
        <Botao
          papel="outro"
          cheio
          icone={mais ? ChevronUp : ChevronDown}
          aria-expanded={mais}
          onClick={() => setMais(!mais)}
        >
          {mais ? 'Ver menos' : 'Ver mais'}
        </Botao>
        {mais ? (
          <Familias
            rotulo="Mais coisas"
            itens={EM_VER_MAIS}
            aberta={null}
            onAbrir={abrir}
            colunas={2}
            grandes
          />
        ) : null}
      </>
    )
  return (
    <>
      <div className="kz-linha">
        <BotaoDeDesenho
          rotulo="Voltar"
          icone={ArrowLeft}
          onClick={() => {
            setAberta(null)
            onLugar('decorar')
          }}
        />
        <h2 className="kz-nome">{nome}</h2>
        <ZappyOuvirButton textos={[`${nome}.`]} compacto />
      </div>
      {lugar === 'decorar' ? (
        <Pecas c={c} faixa={faixa} />
      ) : lugar === 'construir' ? (
        <Construir c={c} faixa={faixa} />
      ) : (
        <NoQuarto {...props} />
      )}
    </>
  )
}

/** O título de um pedaço do painel, com o Ouvir. Só frase fixa da plataforma. */
function TituloDoPainel({ children }: { children: string }) {
  return (
    <div className="kz-linha">
      <h2 className="kz-nome">{children}</h2>
      <ZappyOuvirButton textos={[children]} compacto />
    </div>
  )
}

/** As peças em levas: "Ver mais" traz as próximas. */
function EmLevas<T>({
  itens,
  rotulo,
  colunas,
  antes,
  children,
}: {
  itens: readonly T[]
  rotulo: string
  colunas: 2 | 3
  /** O que vem antes da primeira peça: "Sem bichinho". */
  antes?: ReactNode
  children: (item: T) => ReactNode
}) {
  const [quantas, setQuantas] = useState(LEVA)
  return (
    <>
      <Prateleira rotulo={rotulo} colunas={colunas}>
        {antes}
        {itens.slice(0, quantas).map(children)}
      </Prateleira>
      {quantas < itens.length ? (
        <Botao papel="outro" cheio icone={ChevronDown} onClick={() => setQuantas(quantas + LEVA)}>
          Ver mais
        </Botao>
      ) : null}
    </>
  )
}

const colunasDa = (faixa: AgeBand) => (desde(faixa, 'construtor') ? 3 : 2)
const NaoAchei = () => (
  <p role="status" className="kz-apoio">
    Não achei essa peça. Tente outro nome.
  </p>
)

function Decorar({ c, faixa }: { c: MoradaRoomControls; faixa: AgeBand }) {
  const { loja } = c
  return (
    <>
      <TituloDoPainel>{O_QUE_ENTRA}</TituloDoPainel>
      {loja.aba === 'clima' || loja.aba === 'tema' ? null : (
        <Procurar rotulo="Procurar uma peça" valor={loja.busca} onMudar={loja.buscar} />
      )}
      <Familias
        rotulo="Famílias de peças"
        itens={FAMILIAS}
        aberta={loja.aba as Familia}
        onAbrir={loja.abrir}
        colunas={4}
      />
      {loja.temFiltro ? (
        <Filtro rotulo="Quais peças" opcoes={FILTROS} aberta={loja.filtro} onAbrir={loja.filtrar} />
      ) : null}
      <Pecas c={c} faixa={faixa} />
    </>
  )
}

const situacaoDa = (peca: PecaDoQuarto) =>
  peca.situacao === 'outro'
    ? 'Em outro cômodo'
    : peca.situacao === 'presa'
      ? peca.dica
      : peca.usando
        ? 'No quarto'
        : 'É seu'

/** As peças da família aberta, ou os climas e os temas, que valem para o quarto inteiro. */
function Pecas({ c, faixa }: { c: MoradaRoomControls; faixa: AgeBand }) {
  const { loja } = c
  const colunas = colunasDa(faixa)
  if (loja.aba === 'clima')
    return (
      <div className="kz-rola">
        <Prateleira rotulo="Clima" colunas={colunas}>
          {Object.entries(LIGHTING_PRESETS).map(([id, preset]) => (
            <PecaDaLoja
              key={id}
              nome={preset.labelPt}
              figura={<span className="kz-peca__cor" style={{ background: preset.background }} />}
              estado={c.clima === id ? 'No quarto' : 'É seu'}
              escolhida={c.clima === id}
              onClick={() => c.mudarClima(id as NonNullable<MoradaRoom['lighting']>)}
            />
          ))}
        </Prateleira>
      </div>
    )
  if (loja.aba === 'tema')
    return (
      <div className="kz-rola">
        <Prateleira rotulo="Tema" colunas={colunas}>
          {Object.entries(ROOM_THEME_INFO).map(([id, tema]) => (
            <PecaDaLoja
              key={id}
              nome={tema.labelPt}
              figura={<span className="kz-peca__cor" style={{ background: tema.bg }} />}
              estado="É seu"
              onClick={() => c.mudarTema(id)}
            />
          ))}
        </Prateleira>
      </div>
    )
  return (
    <div className="kz-rola">
      <EmLevas
        key={`${loja.aba}:${loja.filtro}:${loja.busca}`}
        itens={loja.pecas}
        rotulo="Peças"
        colunas={colunas}
        antes={
          loja.aba === 'bichinho' && !loja.busca ? (
            <PecaDaLoja
              nome="Sem bichinho"
              figura={<X strokeWidth={2} />}
              estado={loja.semBichinho ? 'Tirar' : 'No quarto'}
              escolhida={!loja.semBichinho}
              onClick={() => loja.semBichinho?.()}
            />
          ) : null
        }
      >
        {(peca) => (
          <PecaDaLoja
            key={peca.id}
            nome={peca.nome}
            figura={<RoomShopThumbnail src={peca.figura} />}
            estado={situacaoDa(peca)}
            preco={peca.situacao === 'preco' ? peca.preco : null}
            escolhida={peca.usando || c.naMao?.id === peca.id}
            disabled={peca.situacao === 'presa' || peca.situacao === 'outro'}
            onClick={() => loja.pegar(peca.id)}
          />
        )}
      </EmLevas>
      {loja.pecas.length ? null : <NaoAchei />}
    </div>
  )
}

interface ParteDaObra {
  id: string
  nome: string
  icone: LucideIcon
  titulo: string
  /** Os tipos de construção do catálogo, na ordem. */
  tipos: readonly MoradaBuildType[]
  /** A tinta e a textura que esta parte recebe. */
  reveste?: 'parede' | 'piso'
  /** O título das peças, quando antes delas vem a tinta. */
  maisPecas?: string
}
const PAREDES: ParteDaObra = {
  id: 'paredes',
  nome: 'Paredes',
  icone: Square,
  titulo: 'Pinte a parede',
  tipos: ['paredes'],
  reveste: 'parede',
  maisPecas: 'Levante mais paredes',
}
const PISOS: ParteDaObra = {
  id: 'pisos',
  nome: 'Pisos',
  icone: Grid3x3,
  titulo: 'Troque o chão',
  tipos: ['pisos'],
  reveste: 'piso',
  maisPecas: 'Aumente o chão',
}
const PORTAS: ParteDaObra = {
  id: 'portas',
  nome: 'Portas',
  icone: DoorOpen,
  titulo: 'Escolha uma porta',
  tipos: ['portas'],
}
const JANELAS: ParteDaObra = {
  id: 'janelas',
  nome: 'Janelas',
  icone: ImageIcon,
  titulo: 'Escolha uma janela',
  tipos: ['janelas'],
}
/** As quatro partes que a criança reconhece; o que mais há no catálogo entra na mais parecida. */
const OBRA_ATE_O_EXPLORADOR: readonly ParteDaObra[] = [
  { ...PAREDES, nome: 'Parede', tipos: ['paredes', 'acabamentos'] },
  { ...PISOS, nome: 'Chão' },
  { ...PORTAS, nome: 'Porta' },
  { ...JANELAS, nome: 'Janela', tipos: ['janelas', 'festas'] },
]
const OBRA: readonly ParteDaObra[] = [
  PAREDES,
  JANELAS,
  PORTAS,
  PISOS,
  {
    id: 'acabamentos',
    nome: 'Acabamentos',
    icone: Layers,
    titulo: 'Escolha um acabamento',
    tipos: ['acabamentos'],
  },
  { id: 'festas', nome: 'Festas', icone: Gift, titulo: 'Escolha para a festa', tipos: ['festas'] },
]

const pecasDaObra = (tipos: readonly MoradaBuildType[]) =>
  tipos.flatMap((tipo) =>
    Object.values(MORADA_CATALOG.pieces).filter((peca) => moradaBuildType(peca) === tipo),
  )

/** Construir: a tinta e o papel da parede, o chão, as portas e as janelas. */
function Construir({ c, faixa }: { c: MoradaRoomControls; faixa: AgeBand }) {
  const completa = desde(faixa, 'construtor')
  const partes = completa ? OBRA : OBRA_ATE_O_EXPLORADOR
  const [aberta, setAberta] = useState('paredes')
  const [busca, setBusca] = useState('')
  const parte = partes.find(({ id }) => id === aberta) ?? PAREDES
  const todas = useMemo(() => pecasDaObra(parte.tipos), [parte])
  const procurado = busca.trim().toLocaleLowerCase('pt-BR')
  const pecas = todas.filter((p) => p.label.toLocaleLowerCase('pt-BR').includes(procurado))
  return (
    <>
      <Familias
        rotulo="Partes do quarto"
        itens={partes}
        aberta={parte.id}
        onAbrir={(id) => {
          setAberta(id)
          setBusca('')
        }}
        colunas={completa ? 3 : faixa === 'faisca' ? 2 : 4}
      />
      {completa ? <Procurar rotulo="Procurar uma peça" valor={busca} onMudar={setBusca} /> : null}
      <TituloDoPainel>{parte.titulo}</TituloDoPainel>
      <div className="kz-rola">
        {parte.reveste && !procurado ? (
          <>
            <Revestimentos c={c} faixa={faixa} onde={parte.reveste} />
            {parte.maisPecas ? <h3 className="kz-nome">{parte.maisPecas}</h3> : null}
          </>
        ) : null}
        <EmLevas
          key={`${parte.id}:${procurado}`}
          itens={pecas}
          rotulo={parte.maisPecas ?? parte.titulo}
          colunas={colunasDa(faixa)}
        >
          {(peca) => (
            <PecaDaLoja
              key={peca.id}
              nome={peca.label}
              figura={<RoomShopThumbnail src={moradaFileUrl(peca.thumb)} />}
              estado="É seu"
              escolhida={c.naMao?.id === peca.id}
              onClick={() => c.pegarConstrucao(peca.id)}
            />
          )}
        </EmLevas>
        {pecas.length ? null : <NaoAchei />}
      </div>
    </>
  )
}

/** As tintas (só da parede) e as texturas, três por linha. */
function Revestimentos({
  c,
  faixa,
  onde,
}: {
  c: MoradaRoomControls
  faixa: AgeBand
  onde: 'parede' | 'piso'
}) {
  const agora = c.revestido[onde]
  const semNome = !desde(faixa, 'construtor')
  const tintas = onde === 'parede' ? ROOM_WALL_PALETTE : []
  const texturas = Object.values(MORADA_CATALOG.textures).filter(({ kind }) => kind === onde)
  return (
    <Prateleira rotulo={onde === 'parede' ? 'Tintas e papéis' : 'Chãos'} colunas={3}>
      {tintas.map(({ hex, labelPt }) => (
        <PecaDaLoja
          key={hex}
          nome={labelPt}
          semNome={semNome}
          figura={<span className="kz-peca__cor" style={{ background: hex }} />}
          estado={agora?.color === hex ? 'No quarto' : 'É seu'}
          escolhida={agora?.color === hex}
          onClick={() => c.revestir(onde, { color: hex })}
        />
      ))}
      {texturas.map(({ id, label, file }) => (
        <PecaDaLoja
          key={id}
          nome={label}
          semNome={semNome}
          figura={<RoomShopThumbnail src={moradaFileUrl(file)} className="kz-peca__cor" />}
          estado={agora?.texture === id ? 'No quarto' : 'É seu'}
          escolhida={agora?.texture === id}
          onClick={() => c.revestir(onde, { texture: id })}
        />
      ))}
    </Prateleira>
  )
}

/** O que já está no quarto. Até o Explorador, "Achar" acende a peça antes de mexer nela. */
function NoQuarto({ c, faixa, acesa, onAchar, onMexer }: PropsDoPainel) {
  const [guardarTudo, setGuardarTudo] = useState(false)
  const total = c.noQuarto.length
  if (!total)
    return (
      <>
        <TituloDoPainel>Seu quarto está vazio.</TituloDoPainel>
        <p className="kz-apoio">
          {faixa === 'faisca' ? 'Escolha uma peça.' : 'Escolha uma peça em Decorar.'}
        </p>
      </>
    )
  const achaAntes = !desde(faixa, 'construtor')
  return (
    <>
      <div className="kz-linha">
        <h2 className="kz-nome">
          {total === 1 ? '1 coisa no quarto' : `${total} coisas no quarto`}
        </h2>
        <ZappyOuvirButton textos={['O que já está no seu quarto.']} compacto />
      </div>
      <div className="kz-rola">
        <Lista>
          {c.noQuarto.map(({ id, nome, figura }) => {
            const achar = achaAntes && acesa !== id
            return (
              <Linha
                key={id}
                figura={<RoomShopThumbnail src={figura} className="kz-item__peca" />}
                nome={nome}
                aria-current={acesa === id || undefined}
                lado={
                  <Botao
                    papel="outro"
                    icone={achar ? Eye : Move}
                    aria-label={`${achar ? 'Achar' : 'Mexer'}: ${nome}`}
                    onClick={() => (achar ? onAchar(id) : onMexer(id))}
                  >
                    {achar ? 'Achar' : 'Mexer'}
                  </Botao>
                }
              />
            )
          })}
        </Lista>
      </div>
      {faixa === 'explorador' ? (
        <Botao papel="outro" cheio icone={Archive} onClick={() => setGuardarTudo(true)}>
          Guardar tudo na caixa
        </Botao>
      ) : null}
      {guardarTudo ? (
        <Janela
          pose="thinking"
          titulo="Guardar tudo na caixa?"
          frase="O quarto fica vazio. Suas peças continuam com você."
          ouvir={['Guardar tudo na caixa?', 'O quarto fica vazio. Suas peças continuam com você.']}
          onFechar={() => setGuardarTudo(false)}
          acoes={(fechar) => (
            <>
              <Botao
                papel="denovo"
                icone={Archive}
                onClick={() => {
                  fechar()
                  c.guardarTudo()
                }}
              >
                Guardar tudo
              </Botao>
              <Botao papel="outro" onClick={fechar}>
                Agora não
              </Botao>
            </>
          )}
        />
      ) : null}
    </>
  )
}
