import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CreatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import {
  type AcaoDaBarra,
  desde,
  Instrumento,
  Instrumentos,
  LARGURA_DO_CELULAR,
  PainelDaFerramenta,
  TelaDaFerramenta,
  useLargura,
} from '@sistemazero/ui/kids'
import { RodapeDaFerramenta, VozDaFerramenta } from '@sistemazero/ui/kids/galeria'
import { useExploradorHost } from '@sistemazero/ui/kids/galeria/host'
import {
  Archive,
  ClipboardList,
  Download,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  Workflow,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { PensaHostAdapter } from '../core/types'
import { BarraDoPensa } from './BarraDoPensa'
import { BoardCanvas } from './BoardCanvas'
import {
  abrirImagem,
  IMAGEM_NAO_ABRIU,
  IMAGEM_NAO_SERVE,
  IMAGENS_QUE_ABREM,
  imagemServe,
} from './imagem'
import { GrupoDaIdeia, LigarIdeia } from './LigarIdeia'
import { PainelDaIdeia } from './PainelDaIdeia'
import { PedirAoZappy, usePedidoAoZappy } from './PedirAoZappy'
import { CampoDeEncontrar, IdeiasEmLista, QuadroEmLista } from './QuadroEmLista'
import { doRegistro } from './rascunho'
import type { usePensaBoard } from './usePensaBoard'
import { useQuadroLivre } from './useQuadroLivre'
import { PainelDasVersoes } from './VersoesDoQuadro'

/** O quadro de ideias, do Explorador ao Realizador e na aula. Na Faísca, o que o adulto abre. */
export function QuadroLivre({
  adapter,
  faixa,
  apresentacao,
  estado,
  documento: doc,
  aula,
  comZappy,
  saindo,
  avisos,
  aoVoltar,
  aoVoltarAHistoria,
  aoMontarUmaHistoria,
  aoAbrirPlanos,
  tirar,
  aoBaixar,
  ouvirDoQuadro,
  aoAvisar,
  aoEscrever,
}: {
  adapter: PensaHostAdapter
  faixa: AgeBand
  apresentacao: CreatorPedagogicalPresentation
  estado: ReturnType<typeof usePensaBoard>
  documento: PensaBoardDocument
  aula: boolean
  /** A conversa com o Zappy está ligada para esta criança. */
  comZappy: boolean
  /** O quadro está sendo guardado para voltar à galeria. */
  saindo: boolean
  avisos: ReactNode
  /** Para a galeria. A aula não tem para onde voltar. */
  aoVoltar?: () => void
  /** O quadro é uma história da Faísca, aberta aqui por um adulto. */
  aoVoltarAHistoria?: () => void
  /** Na aula da Faísca, com o quadro ainda vazio. */
  aoMontarUmaHistoria?: () => void
  aoAbrirPlanos?: () => void
  /** `guarda` = dá para trazer de volta. */
  tirar?: { guarda: boolean; onClick: () => void }
  aoBaixar: () => void
  ouvirDoQuadro?: (ids: string[], textos: string[], rotulo: string) => ReactNode
  aoAvisar: (aviso: string) => void
  /** Há um texto do painel que ainda não foi para o quadro. */
  aoEscrever: (porGuardar: boolean) => void
}) {
  const { falar } = useExploradorHost()
  const [caixa, largura] = useLargura()
  const celular = largura < LARGURA_DO_CELULAR
  const jovem = desde(faixa, 'construtor')
  const soVer = adapter.readOnly === true
  const pedido = usePedidoAoZappy(adapter.transport, estado.board)
  const quadro = useQuadroLivre(estado, doc, pedido.pedindo || saindo)
  const { node, aberto, abrir, fechar, fazer, porGuardar, travado } = quadro
  /** No celular a lista é a primeira vista; quem escolhe uma vista fica nela. */
  const [vista, setVista] = useState<'quadro' | 'lista' | null>(null)
  const emLista = vista ? vista === 'lista' : celular
  const [desenhando, setDesenhando] = useState(false)
  const [procurado, setProcurado] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    aoEscrever(porGuardar)
    return () => aoEscrever(false)
  }, [porGuardar, aoEscrever])

  // A imagem demora a abrir: até lá o quadro pode ter sido fechado.
  const aqui = useRef(true)
  useEffect(() => {
    aqui.current = true
    return () => {
      aqui.current = false
    }
  }, [])
  async function porImagem(imagem: File) {
    if (!imagemServe(imagem)) return aoAvisar(IMAGEM_NAO_SERVE)
    try {
      const url = await abrirImagem(imagem)
      if (aqui.current) criar('image', url)
    } catch {
      if (aqui.current) aoAvisar(IMAGEM_NAO_ABRIU)
    }
  }
  const criar = (kind: 'text' | 'group' | 'image', imagem?: string) => {
    setDesenhando(false)
    fazer('criar', kind, imagem)
  }
  const desenhar = () => {
    setDesenhando(!desenhando)
    setVista('quadro')
    quadro.largar()
    fechar()
  }
  const trocarVista = () => {
    setVista(emLista ? 'quadro' : 'lista')
    setDesenhando(false)
    setProcurado('')
    if (aberto === 'encontrar') fechar()
  }
  const encontrar = () => abrir(aberto === 'encontrar' ? null : 'encontrar')
  const pararDeProcurar = () => {
    setProcurado('')
    fechar()
  }

  const vazio = jovem
    ? 'Ponha uma ideia, desenhe ou escolha uma imagem.'
    : 'Sua ideia pode começar com um desenho.'
  const dica = desenhando
    ? 'Desenhe no espaço livre. Cada traço pode ser desfeito.'
    : apresentacao.help
  const voltarDaqui = aoVoltarAHistoria ?? aoVoltar
  const baixar: AcaoDaBarra = {
    id: 'baixar',
    nome: 'Baixar',
    icone: Download,
    onClick: aoBaixar,
  }
  // Do Construtor em diante estes três ficam à esquerda, onde há lugar.
  const doTrilho: AcaoDaBarra[] = [
    {
      id: 'grupo',
      nome: 'Novo grupo',
      icone: Layers,
      parada: travado,
      onClick: () => criar('group'),
    },
    {
      id: 'lista',
      nome: emLista ? 'Ver quadro' : 'Ver lista',
      icone: emLista ? LayoutGrid : List,
      onClick: trocarVista,
    },
    ...(emLista ? [] : [{ id: 'encontrar', nome: 'Encontrar', icone: Search, onClick: encontrar }]),
  ]
  const mais: AcaoDaBarra[] = [
    ...(jovem && !celular ? [] : doTrilho),
    ...(jovem
      ? []
      : [
          { id: 'versoes', nome: 'Versões', icone: History, onClick: () => abrir('versoes') },
          baixar,
        ]),
  ]
  // Trocar o quadro inteiro ou sair daqui espera o que está sendo guardado.
  const espera = estado.dirty || estado.blocked || porGuardar
  if (aoMontarUmaHistoria)
    mais.push({
      id: 'historia',
      nome: 'Montar uma história',
      icone: Workflow,
      parada: estado.blocked || porGuardar,
      onClick: aoMontarUmaHistoria,
    })
  if (aoAbrirPlanos)
    mais.push({
      id: 'planos',
      nome: 'Meus planos de jogos',
      icone: ClipboardList,
      parada: estado.dirty || estado.busy || porGuardar,
      onClick: aoAbrirPlanos,
    })
  if (tirar && !soVer)
    mais.push({
      id: 'tirar',
      nome: tirar.guarda ? 'Tirar daqui' : 'Apagar quadro',
      icone: tirar.guarda ? Archive : Trash2,
      parada: espera,
      onClick: tirar.onClick,
    })

  return (
    <VozDaFerramenta daAula={aula ? adapter.renderPlatformListen : undefined}>
      <div ref={caixa} className="pz-aberto">
        <TelaDaFerramenta
          nome={doc.title}
          parada={saindo}
          barra={
            <BarraDoPensa
              faixa={faixa}
              estado={estado}
              nome={doc.title}
              porGuardar={porGuardar}
              soAqui={aula || adapter.boardStorage === 'temporary'}
              aoMudarONome={
                soVer ? undefined : (title) => estado.change({ ...doc, title }) === true
              }
              parada={saindo}
              voltar={
                voltarDaqui
                  ? {
                      rotulo: aoVoltarAHistoria
                        ? 'Voltar ao quadro da história'
                        : 'Voltar aos quadros',
                      onClick: () => quadro.semPerder(voltarDaqui),
                    }
                  : null
              }
              paineis={
                jovem
                  ? {
                      ids: ['versoes'],
                      aberto,
                      trocar: () => abrir(aberto === 'versoes' ? null : 'versoes'),
                    }
                  : undefined
              }
              acoes={jovem ? [baixar] : undefined}
              mais={mais}
              fim={
                aoVoltar && !aoVoltarAHistoria
                  ? {
                      rotulo: 'Pronto!',
                      ocupado: saindo && 'Guardando…',
                      onClick: () => quadro.semPerder(aoVoltar),
                    }
                  : null
              }
            />
          }
          avisos={avisos}
          rodape={<RodapeDaFerramenta dica={dica} ouvir={dica} />}
        >
          <Instrumentos rotulo="Ferramentas do quadro">
            <Instrumento
              nome="Ideia"
              cor="amarelo"
              desenho={<Plus />}
              disabled={travado}
              onClick={() => criar('text')}
            />
            <Instrumento
              nome="Desenhar"
              cor="laranja"
              desenho={<Pencil />}
              escolhido={desenhando}
              disabled={travado}
              onClick={desenhar}
            />
            <Instrumento
              nome="Imagem"
              cor="roxo"
              desenho={<ImageIcon />}
              disabled={travado}
              onClick={() => arquivo.current?.click()}
            />
            {jovem && !celular ? (
              <>
                <Instrumento
                  nome="Grupo"
                  cor="teal"
                  desenho={<Layers />}
                  disabled={travado}
                  onClick={() => criar('group')}
                />
                <Instrumento
                  nome="Ver lista"
                  cor="azul"
                  desenho={<List />}
                  escolhido={emLista}
                  onClick={trocarVista}
                />
                <Instrumento
                  nome="Encontrar"
                  cor="cinza"
                  desenho={<Search />}
                  escolhido={aberto === 'encontrar'}
                  onClick={encontrar}
                />
              </>
            ) : null}
            <input
              ref={arquivo}
              type="file"
              accept={IMAGENS_QUE_ABREM.join(',')}
              aria-label="Escolher uma imagem"
              hidden
              onChange={(e) => {
                const [imagem] = e.target.files ?? []
                if (imagem) void porImagem(imagem)
                e.target.value = ''
              }}
            />
          </Instrumentos>
          {emLista ? (
            <QuadroEmLista
              document={doc}
              faixa={faixa}
              selection={node?.id ?? null}
              filter={procurado}
              vazio={vazio}
              onSelect={quadro.escolher}
              onProcurar={setProcurado}
              onVerQuadro={trocarVista}
            />
          ) : (
            <BoardCanvas
              document={doc}
              faixa={faixa}
              selection={node?.id ?? null}
              drawing={desenhando}
              blocked={travado}
              filter={procurado}
              vazio={vazio}
              onSelect={quadro.escolher}
              onMove={(id, dx, dy) => fazer('mover', id, dx, dy)}
              onStroke={(points) => fazer('tracar', points)}
            />
          )}
          {node && aberto === 'ideia' ? (
            <PainelDaIdeia
              key={node.id}
              node={node}
              faixa={faixa}
              valor={quadro.rascunho ?? doRegistro(node)}
              porGuardar={porGuardar}
              naoServe={quadro.naoServe}
              parada={travado}
              soVer={soVer}
              nova={quadro.nova === node.id}
              ouvir={
                node.text.trim()
                  ? ouvirDoQuadro?.([node.id], [node.text], 'Ouvir a ideia')
                  : undefined
              }
              falar={
                faixa === 'explorador' && !soVer
                  ? falar?.({
                      rotulo: 'Falar a minha ideia',
                      onTexto: (dito) =>
                        quadro.escrever(node, ({ text }) => ({
                          text: [text.trim(), dito].filter(Boolean).join(' ').slice(0, 4000),
                        })),
                    })
                  : undefined
              }
              aoMudar={(mudanca) => quadro.escrever(node, () => mudanca)}
              aoGuardar={quadro.guardar}
              aoResolver={(resolvida) =>
                fazer('mudarRegistro', node.id, { resolved: resolvida || undefined })
              }
              aoLevar={(dx, dy) => fazer('mover', node.id, dx, dy)}
              aoLigar={() => abrir('ligar')}
              aoAgrupar={() => abrir('grupo')}
              aoCopiar={() => fazer('copiar', node)}
              aoTirar={() => fazer('tirar', node.id)}
              aoPedirAoZappy={comZappy ? () => abrir('zappy') : undefined}
              onFechar={fechar}
            />
          ) : null}
          {node && aberto === 'ligar' ? (
            <LigarIdeia
              node={node}
              document={doc}
              parada={travado}
              aoLigar={(outra, palavra) => fazer('ligar', node.id, outra, palavra)}
              aoDesligar={(id) => fazer('desligar', id)}
              aoVoltar={() => abrir('ideia')}
              onFechar={fechar}
            />
          ) : null}
          {node && aberto === 'grupo' ? (
            <GrupoDaIdeia
              node={node}
              document={doc}
              parada={travado}
              aoEscolher={(groupId) => fazer('mudarRegistro', node.id, { groupId })}
              aoVoltar={() => abrir('ideia')}
              onFechar={fechar}
            />
          ) : null}
          {node && aberto === 'zappy' && comZappy ? (
            <PedirAoZappy
              node={node}
              pedido={pedido}
              parada={espera}
              revisao={estado.board?.revision ?? 0}
              aoGuardar={(texto) => fazer('guardarPossibilidade', node, texto)}
              onFechar={fechar}
            />
          ) : null}
          {aberto === 'versoes' ? (
            <PainelDasVersoes
              estado={estado}
              agora={doc}
              parada={espera}
              aoVoltar={(documento) => fazer('voltarA', documento)}
              onFechar={fechar}
            />
          ) : null}
          {aberto === 'encontrar' && !emLista ? (
            <PainelDaFerramenta titulo="Encontrar" onFechar={pararDeProcurar}>
              <CampoDeEncontrar procurado={procurado} onProcurar={setProcurado} />
              <IdeiasEmLista
                document={doc}
                faixa={faixa}
                selection={null}
                filter={procurado}
                vazio={vazio}
                onSelect={(id) => {
                  setProcurado('')
                  quadro.escolher(id)
                }}
              />
            </PainelDaFerramenta>
          ) : null}
        </TelaDaFerramenta>
      </div>
    </VozDaFerramenta>
  )
}
