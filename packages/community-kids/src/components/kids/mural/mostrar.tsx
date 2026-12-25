'use client'

import { COMBINADOS_DO_MURAL, type PedidoMural } from '@sistemazero/core/mural/pedidos'
import {
  Botao,
  Cartao,
  type CorDeFuncao,
  Escolhas,
  Foto,
  Janela,
  Ladrilho,
  Passos,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import type { CreationSource } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import {
  ArrowLeft,
  Blocks,
  Camera,
  Check,
  Gamepad2,
  type LucideIcon,
  MapPin,
  Send,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useState } from 'react'
import { apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { CriacaoParaMostrar } from '@/lib/mural-criacoes'
import { useEnvioDireto } from '@/lib/use-envio-direto'
import { AltoDaPagina, type Volta } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { conviteDeMostrar, jogoNoMural } from './enderecos'

/**
 * "Mostrar uma criação", em três passos: escolher um jogo do Estúdio, combinar e pedir para um
 * adulto. Nada entra no Mural por aqui: o adulto decide no Sistema Zero Família e,
 * com o sim dele, a criança toca em "Pôr no Mural". No envio direto, sem o pedido, o servidor
 * confere o jogo e ele já aparece.
 */
const FIGURAS: readonly { icone: LucideIcon; cor: CorDeFuncao }[] = [
  { icone: User, cor: 'azul' },
  { icone: Camera, cor: 'roxo' },
  { icone: MapPin, cor: 'laranja' },
]
const QUAL = 'Qual jogo você quer mostrar?'
const FALHA = {
  titulo: 'Não deu para pedir agora',
  frase: 'Seu jogo continua guardado. Você não precisa escolher de novo.',
}

type Passo = 'escolher' | 'combinar' | 'pedido'

export function MostrarNoMural({
  viewerId,
  fonte,
  criacoes,
  onVoltar,
  onPedido,
}: {
  viewerId: string
  fonte: CreationSource
  criacoes: readonly CriacaoParaMostrar[]
  onVoltar: () => void
  /** O pedido chegou. Se um adulto já tinha liberado, quem abriu volta para o Mural. */
  onPedido: (pedido: PedidoMural) => void
}) {
  const direto = useEnvioDireto()
  const crianca = useCrianca()
  const convite = conviteDeMostrar(useFaixa())
  const [passo, setPasso] = useState<Passo>('escolher')
  const [escolhida, setEscolhida] = useState<CriacaoParaMostrar | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [falha, setFalha] = useState<{ titulo: string; frase: string } | null>(null)
  // Do Construtor em diante a pessoa marca cada combinado, com o adulto do lado, antes de pedir.
  const [marcados, setMarcados] = useState<readonly string[]>([])
  const combinado = crianca || marcados.length === COMBINADOS_DO_MURAL.length

  async function pedir() {
    if (!escolhida || !combinado || enviando) return
    setEnviando(true)
    setFalha(null)
    try {
      if (direto) {
        window.location.assign(await mostrarDireto(escolhida, viewerId, fonte))
        return
      }
      const { pedido } = await apiSend<{ pedido: PedidoMural }>('/api/mural/pedidos', 'POST', {
        projetoId: escolhida.projetoId,
        combinados: true,
      })
      setPasso('pedido')
      onPedido(pedido)
    } catch (causa) {
      const motivo = (causa as { message?: string }).message
      setFalha(direto && motivo ? { titulo: 'Não deu para mostrar agora', frase: motivo } : FALHA)
    }
    setEnviando(false)
  }

  const combinados = crianca
    ? 'Três combinados do Mural'
    : direto
      ? 'Antes de mostrar, confira os combinados'
      : 'Antes de mostrar, confira com um adulto'
  const alto = (voltar: Volta, fala: readonly string[]) => (
    <>
      <AltoDaPagina
        key={passo}
        titulo={convite}
        frase={
          direto
            ? 'São três passos, e o seu jogo aparece depois da checagem.'
            : 'São três passos, e um adulto da sua família olha no fim.'
        }
        fala={[`${convite}.`, ...fala]}
        voltar={voltar}
        levaOFoco
      />
      {criacoes.length > 0 ? (
        <Passos
          nomes={['Escolher', 'Combinar', direto ? 'Mostrar' : 'Pedir']}
          atual={passo === 'escolher' ? 0 : passo === 'combinar' ? 1 : 2}
        />
      ) : null}
    </>
  )
  const paraOMural: Volta = { label: 'Voltar para o Mural', onClick: onVoltar }

  if (criacoes.length === 0)
    return (
      <>
        {alto(paraOMural, [])}
        <Recadao
          arte="brincar"
          titulo="Você ainda não tem um jogo guardado"
          frase="Faça um jogo no Estúdio e volte aqui para mostrar."
        >
          <Botao como={Link} papel="seguir" icone={Blocks} grande href="/estudio" prefetch={false}>
            Abrir o Estúdio
          </Botao>
        </Recadao>
      </>
    )

  if (passo === 'pedido')
    return (
      <>
        {alto(paraOMural, ['Pedido enviado!'])}
        <Recadao
          arte="adulto"
          titulo="Pedido enviado!"
          frase="Um adulto da sua família vai olhar o seu jogo. Quando responder, você vê no Mural."
        >
          <Botao papel="seguir" icone={ArrowLeft} grande onClick={onVoltar}>
            Voltar para o Mural
          </Botao>
        </Recadao>
      </>
    )

  if (passo === 'combinar' && escolhida)
    return (
      <>
        {alto({ label: 'Voltar para a escolha do jogo', onClick: () => setPasso('escolher') }, [
          `${combinados}.`,
        ])}
        <Cartao className="grid items-center gap-(--fx-vao) lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <Foto src={escolhida.capa} icone={Gamepad2} className="aspect-[16/11] w-full" />
            <b className="kz-nome">{escolhida.titulo}</b>
          </div>
          <div className="flex min-w-0 flex-col gap-[calc(var(--fx-vao)*.6)]">
            <TituloDaParte
              ouvir={
                crianca
                  ? [
                      `${combinados}.`,
                      ...COMBINADOS_DO_MURAL.flatMap(({ titulo, texto }) => [`${titulo}.`, texto]),
                    ]
                  : null
              }
            >
              {combinados}
            </TituloDaParte>
            <ul className="m-0 flex list-none flex-col gap-[calc(var(--fx-vao)*.5)] p-0">
              {COMBINADOS_DO_MURAL.map(({ titulo, texto }, i) => {
                const figura = (
                  <Ladrilho
                    icone={FIGURAS[i]?.icone ?? Check}
                    cor={FIGURAS[i]?.cor ?? 'azul'}
                    className="[--kz-lado:calc(var(--fx-ladrilho)*1.25)]"
                  />
                )
                return (
                  <li key={titulo}>
                    {crianca ? (
                      <div className="flex items-center gap-[calc(var(--fx-vao)*.5)]">
                        {figura}
                        <b className="kz-nome min-w-0 flex-1">{titulo}</b>
                        <ZappyOuvirButton
                          textos={[`${titulo}.`, texto]}
                          rotulo={`Ouvir: ${titulo}`}
                          compacto
                        />
                      </div>
                    ) : (
                      <CombinadoParaMarcar
                        figura={figura}
                        titulo={titulo}
                        texto={texto}
                        marcado={marcados.includes(titulo)}
                        onMarcar={(marcado) =>
                          setMarcados((atual) =>
                            marcado ? [...atual, titulo] : atual.filter((item) => item !== titulo),
                          )
                        }
                      />
                    )}
                  </li>
                )
              })}
            </ul>
            {crianca ? null : (
              <p className="kz-apoio m-0">
                {direto
                  ? 'Vamos conferir o jogo. Sua família recebe um aviso quando ele aparecer.'
                  : 'Um adulto da sua família libera. Depois você pode pôr o jogo no Mural.'}
              </p>
            )}
          </div>
        </Cartao>
        <Pe>
          <Botao
            papel="seguir"
            icone={crianca ? Check : Send}
            grande
            disabled={!combinado}
            ocupado={enviando && (direto ? 'Conferindo' : 'Pedindo')}
            onClick={() => void pedir()}
          >
            {direto ? 'Mostrar no Mural' : crianca ? 'Está combinado' : 'Pedir para um adulto'}
          </Botao>
          <Botao papel="outro" disabled={enviando} onClick={onVoltar}>
            Agora não
          </Botao>
        </Pe>
        {falha ? (
          <Janela
            pose="thinking"
            titulo={falha.titulo}
            frase={falha.frase}
            ouvir={[`${falha.titulo}.`, falha.frase]}
            onFechar={() => setFalha(null)}
            acoes={(fechar) => (
              <>
                <Botao papel="denovo" onClick={() => void pedir()}>
                  Tentar de novo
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

  return (
    <>
      {alto(paraOMural, [QUAL, 'Toque em um jogo. Depois, toque em Continuar.'])}
      <TituloDaParte ouvir={[QUAL]}>{QUAL}</TituloDaParte>
      <Escolhas
        rotulo={QUAL}
        className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        opcoes={criacoes.map(({ projetoId, titulo, capa }) => ({
          id: projetoId,
          texto: titulo,
          foto: <Foto src={capa} icone={Gamepad2} className="w-full" />,
        }))}
        escolhidas={escolhida ? [escolhida.projetoId] : []}
        onEscolher={(id) => {
          setEscolhida(criacoes.find(({ projetoId }) => projetoId === id) ?? null)
          setMarcados([])
        }}
      />
      <Pe>
        <Botao papel="seguir" grande disabled={!escolhida} onClick={() => setPasso('combinar')}>
          Continuar
        </Botao>
      </Pe>
    </>
  )
}

/** Um combinado com a caixa para marcar: a linha inteira é o toque. */
function CombinadoParaMarcar({
  figura,
  titulo,
  texto,
  marcado,
  onMarcar,
}: {
  figura: ReactNode
  titulo: string
  texto: string
  marcado: boolean
  onMarcar: (marcado: boolean) => void
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-[calc(var(--fx-vao)*.5)] rounded-(--fx-raio) p-3 has-focus-visible:outline-4 has-focus-visible:outline-(--sz-ink) has-focus-visible:outline-offset-2',
        marcado ? 'bg-(--kz-certo-suave)' : 'bg-(--sz-ground)',
      )}
    >
      {figura}
      <span className="min-w-0 flex-1">
        <b className="kz-nome block">{titulo}</b>
        <span className="kz-apoio">{texto}</span>
      </span>
      <input
        type="checkbox"
        className="sr-only"
        checked={marcado}
        onChange={(evento) => onMarcar(evento.currentTarget.checked)}
      />
      {marcado ? (
        <Ladrilho icone={Check} cor="verde" />
      ) : (
        <span
          aria-hidden
          className="size-(--fx-ladrilho) flex-none rounded-[30%] bg-(--sz-card) shadow-[inset_0_0_0_2px_var(--sz-ink-muted)]"
        />
      )}
    </label>
  )
}

/** Sem o pedido ao adulto: o servidor confere o jogo e devolve o endereço dele no Mural. */
async function mostrarDireto(
  escolhida: CriacaoParaMostrar,
  viewerId: string,
  fonte: CreationSource,
): Promise<string> {
  const { publicarPedido } = await import('@/lib/publicar-pedido')
  const jogo = await publicarPedido({
    pedido: escolhida,
    viewerId,
    fonte,
    chave: crypto.randomUUID(),
  })
  if (!jogo.playUrl)
    throw new Error('Seu jogo continua na sua conta. Confira o Mural em instantes.')
  if (!jogo.playId) throw new Error('Abra o Mural para ver seu jogo.')
  return jogoNoMural(jogo.playId)
}

function Pe({ children }: { children: ReactNode }) {
  return <div className="kz-acoes justify-end">{children}</div>
}

function Recadao({
  arte,
  titulo,
  frase,
  children,
}: {
  arte: 'adulto' | 'brincar'
  titulo: string
  frase: string
  children: ReactNode
}) {
  const faixa = useFaixa()
  return (
    <Recado
      daPagina
      titulo={titulo}
      figura={<Familia arte={arte} faixa={faixa} />}
      ouvir={[titulo, frase]}
      acoes={children}
    >
      {frase}
    </Recado>
  )
}
