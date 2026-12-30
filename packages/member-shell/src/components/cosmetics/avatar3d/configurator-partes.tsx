'use client'

import type { MoldeDoVestuario } from '@sistemazero/arquipelago-contracts'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { type AvatarFilter, avatarFileUrl } from '@sistemazero/core/avatar'
import {
  Ban,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  Footprints,
  Gift,
  Hand,
  type LucideIcon,
  PersonStanding,
  Shield,
  Shirt,
  Smile,
  User,
  Zap,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import {
  AVATAR_FILTERS,
  type AvatarShopItem,
  type AvatarTabId,
  avatarPoses,
} from '../../../lib/avatar-pack'
import {
  FUNDOS_DA_FOTO,
  GRUPOS_DO_PERSONAGEM,
  type GrupoDoPersonagem,
  grupoDaParte,
  MAIS_PARTES_DA_FAISCA,
  miniaturaDaParte,
  nomeDaRoupa,
  PARTES_DO_PERSONAGEM,
} from '../../../lib/personagem'
import {
  Abas,
  Amostras,
  Botao,
  desde,
  Escolhas,
  Familias,
  Filtro,
  Janela,
  PecaDaLoja,
  Prateleira,
  passo,
  Recolhivel,
} from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import type { PhotoFraming } from './photo-framing'
import { roupasDaFesta } from './seasonal-choices'
import type { AvatarEditor } from './use-avatar-editor'

/** O painel ao lado do personagem (as peças ou a foto) e a pergunta da primeira visita. */

const ICONE_DO_GRUPO: Record<GrupoDoPersonagem, LucideIcon> = {
  rosto: Smile,
  cabelo: User,
  roupa: Shirt,
  sapato: Footprints,
  enfeite: Crown,
}
const GRUPOS = GRUPOS_DO_PERSONAGEM.map(({ id, nome }) => ({ id, nome, icone: ICONE_DO_GRUPO[id] }))
/** As poses que o esqueleto tem de verdade. */
const ICONE_DA_POSE: Record<string, LucideIcon> = {
  parado_relaxado: PersonStanding,
  parado_olhando: Eye,
  soco: Hand,
  chute: Zap,
  defender_com_as_maos: Shield,
}
export function FiguraDaPeca({ item, className }: { item: AvatarShopItem; className?: string }) {
  if (item.kind === 'none') return <Ban className={className} strokeWidth={2} />
  return item.thumb ? (
    <img
      src={avatarFileUrl(item.thumb)}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
    />
  ) : (
    <Shirt className={className} strokeWidth={2} />
  )
}

const NA_FAISCA = GRUPOS.filter(({ id }) => id !== 'enfeite')
/** Quem ainda não lê reconhece a parte por uma peça dela. */
const comPeca = (id: AvatarTabId) => {
  const thumb = miniaturaDaParte(id)
  return {
    id,
    nome: PARTES_DO_PERSONAGEM[id].nome,
    figura: thumb ? <img src={avatarFileUrl(thumb)} alt="" loading="lazy" /> : null,
  }
}
const MAIS_PARTES = MAIS_PARTES_DA_FAISCA.map(comPeca)

/** As partes, o que mostrar e a prateleira. */
export function Pecas({
  editor,
  faixa,
  festa,
  onQuais,
  onComprar,
}: {
  editor: AvatarEditor
  faixa: AgeBand
  festa?: MoldeDoVestuario['festa']
  onQuais: () => void
  onComprar: () => void
}) {
  const { tab, kinds, kind, pending } = editor
  const naFaisca = faixa === 'faisca'
  const [mais, setMais] = useState(false)
  const grupo = grupoDaParte(tab.id)
  const partes = GRUPOS_DO_PERSONAGEM.find((g) => g.id === grupo)?.partes ?? []
  const convite = PARTES_DO_PERSONAGEM[tab.id].convite
  const daParteCerta = GRUPOS_DO_PERSONAGEM.some((g) => g.partes[0] === tab.id)
  const abrirGrupo = (id: GrupoDoPersonagem) => {
    const primeira = GRUPOS_DO_PERSONAGEM.find((g) => g.id === id)?.partes[0]
    if (primeira && (naFaisca || id !== grupo)) editor.chooseTab(primeira)
  }
  const escolher = (item: AvatarShopItem) => {
    // Tocar de novo na peça experimentada pergunta antes (no editor, o segundo toque compra).
    if (!item.owned && pending?.id === item.id) {
      if (item.tier !== 'festa') onComprar()
      return
    }
    editor.choose(item)
  }
  const quais = (
    <Botao papel="outro" icone={Shirt} className="kz-solto" onClick={onQuais}>
      Quais roupas
    </Botao>
  )
  const itens = naFaisca ? editor.allItems : editor.items
  // Os tipos são só palavras ("Para usar com chapéu"): para quem ainda não lê, o Ouvir diz quais são.
  const tiposEmVoz =
    naFaisca || tab.id === 'rosto' || kinds.length < 2 ? [] : kinds.map((k) => `${k.label}.`)
  return (
    <>
      <Familias
        rotulo="Partes do personagem"
        itens={naFaisca ? NA_FAISCA : GRUPOS}
        aberta={!naFaisca || daParteCerta ? grupo : null}
        onAbrir={abrirGrupo}
        colunas={naFaisca ? 4 : 5}
      />
      {naFaisca ? (
        <>
          <div className="kz-linha justify-center">
            <Botao
              papel="outro"
              icone={mais ? ChevronUp : ChevronDown}
              aria-expanded={mais}
              onClick={() => setMais(!mais)}
            >
              {mais ? 'Menos partes' : 'Mais partes'}
            </Botao>
            {mais ? quais : null}
          </div>
          {mais ? (
            <Familias
              rotulo="Mais partes"
              itens={MAIS_PARTES}
              aberta={tab.id}
              onAbrir={(id) => {
                editor.chooseTab(id)
                setMais(false)
              }}
              colunas={4}
            />
          ) : null}
        </>
      ) : null}
      <div className="kz-linha flex-wrap">
        <h2 className="kz-nome">{convite}</h2>
        <ZappyOuvirButton textos={[`${convite}.`, ...tiposEmVoz]} compacto />
        {faixa === 'explorador' ? quais : null}
      </div>
      <div className="kz-filtros-personagem contents">
        {!naFaisca && (partes.length > 1 || kinds.length > 1) ? (
          <div className="kz-linha flex-wrap">
            {partes.length > 1 ? (
              <Abas
                rotulo="Qual parte"
                className="kz-partes-do-personagem"
                abas={partes.map((id) => ({ id, nome: PARTES_DO_PERSONAGEM[id].nome }))}
                aberta={tab.id}
                onAbrir={editor.chooseTab}
              />
            ) : null}
            {kinds.length > 1 && kind ? (
              <Filtro
                rotulo="Tipos"
                emLista={partes.length > 1}
                opcoes={kinds.map((k) => ({ id: k.id, nome: k.label }))}
                aberta={kind.id}
                onAbrir={editor.chooseKind}
              />
            ) : null}
          </div>
        ) : null}
        {desde(faixa, 'construtor') ? (
          <div className="kz-linha flex-wrap">
            <span className="kz-apoio" aria-hidden>
              Peças de
            </span>
            <Abas
              rotulo="Peças de"
              className="kz-abas--naturais"
              abas={AVATAR_FILTERS.map((f) => ({ id: f.id, nome: f.label }))}
              aberta={editor.filter ?? 'all'}
              onAbrir={editor.chooseFilter}
            />
          </div>
        ) : null}
      </div>
      {festa ? <RoupasDaFesta editor={editor} festa={festa} /> : null}
      <div className="kz-rola">
        {itens.length > 0 && itens.every((item) => item.swatch && item.owned) ? (
          <Amostras
            rotulo={convite}
            opcoes={itens.map((item) => ({
              id: item.id,
              nome: nomeDaRoupa(item),
              fundo: item.swatch ?? '',
            }))}
            escolhida={itens.find(editor.isWorn)?.id ?? null}
            onEscolher={(id) => {
              const item = itens.find((i) => i.id === id)
              if (item) escolher(item)
            }}
          />
        ) : (
          <Prateleira rotulo={convite} colunas={passo(faixa, { faisca: 3, construtor: 4 })}>
            {itens.map((item) => {
              const usando = editor.isWorn(item)
              const daFesta = !item.owned && item.tier === 'festa'
              return (
                <PecaDaLoja
                  key={item.id}
                  nome={nomeDaRoupa(item)}
                  semNome={!desde(faixa, 'construtor')}
                  figura={<FiguraDaPeca item={item} />}
                  estado={
                    usando
                      ? 'Usando'
                      : item.kind === 'none'
                        ? 'Tirar'
                        : daFesta
                          ? 'Na festa'
                          : 'É seu'
                  }
                  preco={item.owned || daFesta ? null : item.price}
                  escolhida={usando}
                  disabled={Boolean(editor.busy)}
                  onClick={() => escolher(item)}
                />
              )
            })}
          </Prateleira>
        )}
      </div>
    </>
  )
}

/** As sugestões da festa do jogo: escolher veste, com a prévia e a compra de sempre. */
function RoupasDaFesta({
  editor,
  festa,
}: {
  editor: AvatarEditor
  festa: MoldeDoVestuario['festa']
}) {
  const { titulo, pecas } = roupasDaFesta(festa, editor.owned)
  if (!pecas.length) return null
  return (
    <Recolhivel titulo={titulo} icone={Gift} cor="rosa">
      <Prateleira rotulo={titulo} colunas={3}>
        {pecas.map((peca) => {
          const daFesta = !peca.owned && peca.tier === 'festa'
          return (
            <PecaDaLoja
              key={peca.id}
              nome={nomeDaRoupa(peca)}
              figura={<FiguraDaPeca item={peca} />}
              estado={daFesta ? 'Na festa' : 'É seu'}
              preco={peca.owned || daFesta ? null : peca.price}
              disabled={Boolean(editor.busy)}
              onClick={() => editor.chooseById(peca.id)}
            />
          )
        })}
      </Prateleira>
    </Recolhivel>
  )
}

const ENQUADRES: readonly { id: PhotoFraming; texto: string }[] = [
  { id: 'face', texto: 'O rosto' },
  { id: 'body', texto: 'O corpo todo' },
]

/** A pose, o que aparece e o fundo. A foto é do personagem, nunca da criança. */
export function Foto({
  editor,
  faixa,
  fundo,
  onFundo,
}: {
  editor: AvatarEditor
  faixa: AgeBand
  fundo: string
  onFundo: (hex: string) => void
}) {
  return (
    <>
      <div>
        <div className="kz-linha">
          <h2 className="kz-secao">Faça uma pose!</h2>
          <ZappyOuvirButton
            textos={['Faça uma pose!', 'A foto aparece no menu, no Mural e na liga.']}
            compacto
          />
        </div>
        <p className="kz-apoio">A foto aparece no menu, no Mural e na liga.</p>
      </div>
      <Familias
        rotulo="A pose"
        className="kz-familias--poses"
        itens={avatarPoses(editor.catalog).map(({ id, label }) => ({
          id,
          nome: label,
          icone: ICONE_DA_POSE[id] ?? PersonStanding,
        }))}
        aberta={editor.pose}
        onAbrir={editor.setPose}
        colunas={5}
      />
      <h3 className="kz-nome">O que aparece</h3>
      <Escolhas
        rotulo="O que aparece"
        ladoALado
        opcoes={ENQUADRES}
        escolhidas={[editor.photoFraming]}
        onEscolher={editor.choosePhotoFraming}
      />
      {faixa === 'explorador' ? (
        <>
          <h3 className="kz-nome">O fundo</h3>
          <Amostras
            rotulo="O fundo"
            opcoes={FUNDOS_DA_FOTO.map(({ hex, nome }) => ({
              id: hex,
              nome,
              fundo: hex,
              clara: true,
            }))}
            escolhida={fundo}
            onEscolher={onFundo}
          />
        </>
      ) : null}
    </>
  )
}

/** "Quais roupas você quer ver?": abre sozinha na primeira visita, com "Todas" já marcada. */
export function QuaisPecas({
  faixa,
  primeiraVez,
  agora,
  rostos,
  onEscolher,
  onFechar,
}: {
  faixa: AgeBand
  primeiraVez: boolean
  agora: AvatarFilter
  rostos: { menina: string; menino: string } | undefined
  onEscolher: (filtro: AvatarFilter) => void
  onFechar: () => void
}) {
  const [escolha, setEscolha] = useState(agora)
  const comRostos = rostos && !desde(faixa, 'arquiteto')
  const figura: Record<AvatarFilter, ReactNode> = comRostos
    ? {
        girl: <Rostos fotos={[rostos.menina]} />,
        boy: <Rostos fotos={[rostos.menino]} />,
        all: <Rostos fotos={[rostos.menina, rostos.menino]} />,
      }
    : { girl: null, boy: null, all: null }
  const titulo = desde(faixa, 'construtor')
    ? 'Quais peças você quer ver?'
    : 'Quais roupas você quer ver?'
  const frase = 'Dá para trocar quando quiser.'
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      largura={comRostos ? 'larga' : 'comum'}
      aEsquerda={false}
      presa={primeiraVez}
      semX={primeiraVez}
      onFechar={onFechar}
      acoes={
        <Botao papel="terminar" icone={Check} onClick={() => onEscolher(escolha)}>
          Pronto!
        </Botao>
      }
    >
      <Escolhas
        rotulo={titulo}
        className="w-full"
        ladoALado={!comRostos}
        opcoes={AVATAR_FILTERS.map((f) => ({ id: f.id, texto: f.label, figura: figura[f.id] }))}
        escolhidas={[escolha]}
        onEscolher={setEscolha}
      />
    </Janela>
  )
}

function Rostos({ fotos }: { fotos: readonly string[] }) {
  return (
    <span className="kz-escolha__rostos" aria-hidden>
      {fotos.map((foto) => (
        <img key={foto} src={foto} alt="" />
      ))}
    </span>
  )
}
