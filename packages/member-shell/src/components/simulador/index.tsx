'use client'

import {
  type AppDoComputador,
  type Command,
  executar,
  passosDaMissao,
  reproduzir,
  type VirtualFile,
} from '@sistemazero/core/activity-games/simulador'
import { BarraDoComputador, Computador, ProgramasDaMesa } from '@sistemazero/ui/kids/computador'
import { type ComponentType, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePedidoDaVez } from '../activity-library/games/explorador/pedido-da-vez'
import type { ExploradorGameProps } from '../activity-library/games/explorador/tipos'
import { Botao, desde, Passos } from '../kids'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { Arquivos, Lixeira } from './arquivos'
import { Ajustes, Calculadora, Mensagens } from './avulsos'
import { semInternet, type Tela, useAtalhos } from './comum'
import { Digitacao } from './digitacao'
import { Banco, Investimentos, Jornal, Mercado } from './dinheiro'
import { Desenho, Slides, Texto } from './editores'
import { Laboratorio } from './laboratorios'
import { Navegador } from './navegador'
import { PerguntasDaMissao } from './perguntas'
import { Planilha } from './planilha'
import { convitePara, programaDe } from './programas'
import { cabe, comMaisUma, type JogadaDoComputador, pedidoDoPasso, semAUltima } from './registro'

const PROGRAMAS: Record<AppDoComputador, ComponentType<Tela>> = {
  Digitação: Digitacao,
  Arquivos,
  Lixeira,
  Navegador,
  Texto,
  Desenho,
  Slides,
  Planilha,
  Calculadora,
  Mensagens,
  Ajustes,
  Laboratório: Laboratorio,
  Mercado,
  Banco,
  Jornal,
  Investimentos,
}
/** Quem abre cada tipo de arquivo. Imagem, som e link se veem em Arquivos. */
const QUEM_ABRE: Partial<Record<VirtualFile['kind'], AppDoComputador>> = {
  texto: 'Texto',
  projeto: 'Desenho',
  slides: 'Slides',
  tabela: 'Planilha',
}

function useHora() {
  const [hora, marcar] = useState<string>()
  useEffect(() => {
    const ver = () =>
      marcar(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
    ver()
    const relogio = setInterval(ver, 30_000)
    return () => clearInterval(relogio)
  }, [])
  return hora
}

type Props = Pick<
  ExploradorGameProps<'simulador'>,
  'config' | 'play' | 'disabled' | 'marks' | 'onPlay' | 'onSay'
>

/** O computador das atividades: os programas da missão, com as peças do design system. */
export default function MesaVirtual({ config: c, play, disabled, marks, onPlay, onSay }: Props) {
  const faixa = c.band
  const programas = useMemo(() => c.apps.map((app) => programaDe(faixa, app)), [c.apps, faixa])
  // A prática fica sempre no menu. Os ícones da mesa e a abertura automática seguem a missão.
  const menuProgramas = c.apps.includes('Digitação')
    ? programas
    : [...programas, programaDe(faixa, 'Digitação')]
  // Uma rodada já registrada volta à mesa para conferir, sem exigir nova digitação.
  const iniciarAberto = () => {
    if (c.apps.length !== 1) return []
    if (c.apps[0] === 'Digitação' && (disabled || play.steps.some(([acao]) => acao === 'digitar')))
      return []
    return c.apps
  }
  const [abertos, setAbertos] = useState<AppDoComputador[]>(iniciarAberto)
  /** Os que estão à vista, do mais antigo ao que está em uso. */
  const [frente, setFrente] = useState<AppDoComputador[]>(iniciarAberto)
  const [cheia, encher] = useState<AppDoComputador | null>(null)
  const [menu, abrirMenu] = useState(false)
  const [ampliado, ampliar] = useState(false)
  /** O último recado: ampliado, o computador cobre o balão. */
  const [recado, guardarRecado] = useState('')
  const reduzir = useCallback(() => ampliar(false), [])
  const area = useRef<HTMLDivElement>(null)
  const hora = useHora()
  const s = useMemo(() => reproduzir(c, play.steps), [c, play.steps])

  const dizer = (texto: string, tipo?: 'quase') => {
    guardarRecado(texto)
    onSay(texto, tipo)
  }
  const guardar = (nova: JogadaDoComputador) => {
    if (!cabe(nova)) {
      dizer('Esta tentativa ficou comprida demais. Toque em Recomeçar.', 'quase')
      return false
    }
    guardarRecado('')
    onPlay(nova)
    return true
  }
  const emUso = (disabled ? frente.filter((app) => app !== 'Digitação') : frente).at(-1) ?? null
  const digitando = emUso === 'Digitação'
  useAtalhos(!digitando && !disabled && desde(faixa, 'construtor'), (tecla) => {
    if (tecla !== 'Ctrl Z' || !play.steps.length) return false
    if (guardar(semAUltima(play))) dizer('Última ação desfeita.')
    return true
  })
  // Quem usa o teclado continua de dentro da janela que acabou de abrir.
  const focar = useRef(false)
  useEffect(() => {
    if (!focar.current || !emUso) return
    focar.current = false
    area.current?.querySelector<HTMLElement>('.kz-programa[data-em-uso="true"]')?.focus({
      preventScroll: true,
    })
  }, [emUso])
  const duasJanelas = desde(faixa, 'construtor')
  // Até o Explorador é uma ação por vez, sem a fila dos passos: fora do programa da vez, o Zappy
  // diz qual abrir, e a barra o mostra.
  const daVez = s && !duasJanelas && !disabled ? passosDaMissao(c, s).passo : undefined
  const chamar = !digitando && daVez?.app && daVez.app !== emUso ? daVez.app : undefined
  const convite = chamar && daVez ? convitePara(faixa, chamar, daVez.title) : null
  usePedidoDaVez(convite)

  if (!s)
    return (
      <div className="kz-missao-do-pc" data-band={faixa}>
        <p className="kz-texto">Esta missão mudou desde a sua última visita.</p>
        <Botao papel="denovo" disabled={disabled} onClick={() => guardar({ ...play, steps: [] })}>
          Recomeçar a missão
        </Botao>
      </div>
    )

  const abrir = (app: AppDoComputador) => {
    abrirMenu(false)
    if (app === 'Digitação') {
      if (disabled) return
    } else if (!c.apps.includes(app)) return
    focar.current = true
    setAbertos((a) => (a.includes(app) ? a : [...a, app]))
    setFrente((a) => [...a.filter((x) => x !== app && x !== 'Digitação'), app])
  }
  const esconder = (app: AppDoComputador) => setFrente((a) => a.filter((x) => x !== app))
  const fechar = (app: AppDoComputador) => {
    esconder(app)
    setAbertos((a) => a.filter((x) => x !== app))
    if (cheia === app) encher(null)
  }
  const act: Tela['act'] = (chave, valor, feito) => {
    if (disabled) return false
    const acao: Command = [chave, String(valor)]
    if (
      chave === 'traco' &&
      s.values['rascunho:Desenho']?.[Number.parseInt(acao[1].slice(0, 2), 16)] === acao[1][2]
    )
      return true
    const depois = structuredClone(s)
    const erro = executar(c, depois, acao)
    if (erro) {
      dizer(erro, 'quase')
      return false
    }
    if (!guardar({ ...play, steps: comMaisUma(c, play.steps, acao) })) return false
    // Quando a ação cumpre o passo, o próximo pedido já é a resposta dela.
    if (feito && passosDaMissao(c, depois).atual === passosDaMissao(c, s).atual) dizer(feito)
    return true
  }

  const { passos, atual, passo } = passosDaMissao(c, s)
  const soltas = desde(faixa, 'arquiteto')
  // Lado a lado na ordem em que abriram: trocar a janela em uso não as muda de lugar.
  // Ao sair do treino, as janelas da atividade voltam na ordem anterior.
  const aVista: AppDoComputador[] = digitando
    ? [emUso]
    : frente.filter((x) => x !== 'Digitação').slice(duasJanelas ? -2 : -1)
  const lados = abertos.filter((app) => aVista.includes(app))
  // A calculadora fica encostada ao lado da conta, também onde as janelas são soltas.
  const comCalculadora = aVista.length > 1 && aVista.includes('Calculadora')
  const pedido = convite ?? pedidoDoPasso(c, s)?.pergunta ?? c.goal
  const dito = recado || pedido
  return (
    <div className="kz-missao-do-pc" data-band={faixa}>
      {/* Até o Explorador é uma ação por vez, dita pelo Zappy: a fila dos passos começa no Construtor. */}
      {passos.length > 1 && duasJanelas ? (
        <Passos nomes={passos.map((p) => p.title)} atual={atual} />
      ) : null}
      <Computador
        faixa={faixa}
        ampliado={ampliado || digitando}
        onReduzir={digitando ? undefined : reduzir}
        pedido={
          digitando ? undefined : (
            <>
              <p role="status">{dito}</p>
              <ZappyOuvirButton key={dito} compacto textos={[dito]} />
              {passos.length && !passo ? (
                <Botao papel="seguir" onClick={reduzir}>
                  Voltar à missão
                </Botao>
              ) : null}
            </>
          )
        }
        embaixo={
          digitando ? undefined : (
            <PerguntasDaMissao
              c={c}
              s={s}
              marcas={marks}
              disabled={disabled}
              onEscolher={(id, texto) => act(`campo:${id}`, texto)}
            />
          )
        }
        barra={
          <BarraDoComputador
            programas={menuProgramas}
            abertos={abertos}
            atual={emUso}
            sugerido={emUso ? chamar : undefined}
            onAbrir={(app) => (soltas && app === emUso ? esconder(app) : abrir(app))}
            menuAberto={menu}
            onMenu={() => abrirMenu(!menu)}
            internet={faixa === 'faisca' ? undefined : !semInternet(s)}
            hora={duasJanelas ? hora : undefined}
            ampliado={ampliado || digitando}
            onAmpliar={() => {
              if (digitando) {
                abrirMenu(false)
                esconder('Digitação')
                reduzir()
              } else ampliar(!ampliado)
            }}
          />
        }
      >
        <div
          ref={area}
          className="kz-janelas"
          data-soltas={(!digitando && soltas && !comCalculadora) || undefined}
          data-parada={disabled || undefined}
          inert={disabled || menu}
        >
          {emUso ? null : (
            <ProgramasDaMesa programas={programas} onAbrir={abrir} sugerido={passo?.app} />
          )}
          {abertos.map((app) => {
            const Aberto = PROGRAMAS[app]
            return (
              <Aberto
                key={app}
                c={c}
                bloqueada={disabled || menu}
                s={s}
                faixa={faixa}
                programa={programaDe(faixa, app)}
                act={act}
                dizer={(texto) => dizer(texto, 'quase')}
                abrir={abrir}
                ler={(f) => {
                  const quem = QUEM_ABRE[f.kind]
                  if (!quem || !c.apps.includes(quem)) return false
                  abrir(quem)
                  return true
                }}
                marcas={marks}
                janela={{
                  emUso: app === emUso,
                  escondida: !aVista.includes(app),
                  cheia: cheia === app,
                  solta: !digitando && soltas && !comCalculadora,
                  lado:
                    soltas && !comCalculadora && lados.length > 1 && lados[1] === app
                      ? 'direita'
                      : undefined,
                  onUsar: () => {
                    if (app !== emUso)
                      setFrente((a) => [...a.filter((x) => x !== app && x !== 'Digitação'), app])
                  },
                  onMinimizar: soltas || digitando ? () => esconder(app) : undefined,
                  onAumentar:
                    duasJanelas && !digitando
                      ? () => encher(cheia === app ? null : app)
                      : undefined,
                  onFechar: () => fechar(app),
                }}
              />
            )
          })}
        </div>
        {menu ? (
          <ProgramasDaMesa
            programas={disabled ? programas : menuProgramas}
            onAbrir={abrir}
            sugerido={chamar}
            naJanela
          />
        ) : null}
      </Computador>
    </div>
  )
}
