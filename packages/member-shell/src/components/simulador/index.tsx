'use client'

import {
  type AppDoComputador,
  type Command,
  executar,
  iniciar,
  passosDaMissao,
  reproduzir,
  type SimConfig,
  type SimPlay,
  type VirtualFile,
} from '@sistemazero/core/activity-games/simulador'
import {
  AltoDoComputador,
  BarraDoComputador,
  Computador,
  ProgramasDaMesa,
} from '@sistemazero/ui/kids/computador'
import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { usePedidoDaVez } from '../activity-library/games/explorador/pedido-da-vez'
import type { ExploradorGameProps } from '../activity-library/games/explorador/tipos'
import { Botao, desde, Passos } from '../kids'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { Arquivos, Lixeira } from './arquivos'
import { Ajustes, Calculadora, Mensagens } from './avulsos'
import { EmDemonstracao, semInternet, type Tela, useAtalhos } from './comum'
import { Digitacao, RodadaDaDigitacao } from './digitacao'
import { Banco, Investimentos, Jornal, Mercado } from './dinheiro'
import { Desenho, Slides, Texto } from './editores'
import { EstudoNaMesa } from './estudos'
import { Oficina as Experimentos } from './experimentos'
import { Fluxograma } from './fluxograma'
import { Laboratorios } from './investigacoes'
import { Laboratorio } from './laboratorios'
import { chaveLivre, exemploLivre, naMesa, type Paineis, restaurar } from './livre'
import { DentroDoBloco } from './na-aula'
import { Navegador } from './navegador'
import { Oficina, RodadaDaOficinaNoJogo } from './oficina'
import { PerguntasDaMissao } from './perguntas'
import { Planilha } from './planilha'
import {
  convitePara,
  OFICINA,
  pratica,
  praticaDireta,
  programaDe,
  programasDoMenu,
} from './programas'
import { cabe, comMaisUma, type JogadaDoComputador, pedidoDoPasso, semAUltima } from './registro'

const PROGRAMAS: Record<AppDoComputador, ComponentType<Tela>> = {
  Geometria: Laboratorios,
  Fluxograma,
  [OFICINA]: Oficina,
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
export default function MesaVirtual(props: Props & { id?: string }) {
  const c = props.config
  const direta = praticaDireta(c)
  if (direta === 'Digitação') return <RodadaDaDigitacao key={c.id} {...props} />
  if (direta) return <RodadaDaOficinaNoJogo key={c.id} {...props} />
  return (
    <EmDemonstracao.Provider value={props.id === 'demonstracao'}>
      <Mesa {...props} />
    </EmDemonstracao.Provider>
  )
}

/** O que a página do Meu Computador põe no alto dela: a volta e os Apoios de cada plataforma. */
export type AltoDoLivre = { voltar?: ReactNode; apoios?: ReactNode }

function Mesa({
  config: c,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
  livre,
}: Props & { livre?: { perfil: string; aviso: string; paineis: Paineis } & AltoDoLivre }) {
  const faixa = c.band
  // A mesa mantém os recursos visuais ao fechar e reabrir um programa na mesma
  // tentativa. A troca de rodada ou o reinício descarta essa memória.
  const sessao = useMemo(() => ({ id: c.id, documentos: new Map() }), [c.id])
  const temAcoes = play.steps.length > 0
  useEffect(() => {
    if (!temAcoes) sessao.documentos.clear()
  }, [temAcoes, sessao])
  const programas = useMemo(() => c.apps.map((app) => programaDe(faixa, app)), [c.apps, faixa])
  // A prática fica sempre no menu. Os ícones da mesa e a abertura automática seguem a missão.
  const naAula = useContext(DentroDoBloco) !== null
  const menuProgramas = [...(livre || naAula ? programas : programasDoMenu(faixa, programas))]
  if (c.treinoLivre && !menuProgramas.some((p) => p.id === 'Digitação'))
    menuProgramas.push(programaDe(faixa, 'Digitação'))
  const fluxoLivre = desde(faixa, 'inventor') && !c.flow
  const geoLivre = !!livre && desde(faixa, 'inventor')
  if (geoLivre && !c.apps.includes('Geometria')) menuProgramas.push(programaDe(faixa, 'Geometria'))
  if (fluxoLivre && !c.apps.includes('Fluxograma'))
    menuProgramas.push(programaDe(faixa, 'Fluxograma'))
  // Uma prática guiada já registrada volta à mesa para conferir.
  const iniciarAberto = (): AppDoComputador[] => {
    if (typeof c.workshop === 'object' && (!c.steps?.[0]?.app || c.steps[0].app === OFICINA)) {
      return disabled || play.steps.some(([acao]) => acao === 'oficina') ? [] : [OFICINA]
    }
    if (c.apps.length !== 1) return []
    return c.apps
  }
  const [abertos, setAbertos] = useState<AppDoComputador[]>(iniciarAberto)
  const paineis = livre?.paineis
  const exemplos = useMemo(
    () => (paineis ? new Map(abertos.map((a) => [a, exemploLivre(c, a, paineis)])) : null),
    [c, abertos, paineis],
  )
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
    if (!livre && !cabe(nova)) {
      dizer('Esta tentativa ficou comprida demais. Toque em Recomeçar.', 'quase')
      return false
    }
    guardarRecado('')
    onPlay(nova)
    return true
  }
  const emUso = (disabled ? frente.filter((app) => !pratica(app)) : frente).at(-1) ?? null
  const emPratica = pratica(emUso)
  useAtalhos(!emPratica && !disabled && desde(faixa, 'construtor'), (tecla) => {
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
  const chamar = !emPratica && daVez?.app && daVez.app !== emUso ? daVez.app : undefined
  const convite =
    chamar && daVez
      ? faixa === 'faisca' && chamar === 'Ajustes' && daVez.done.some(({ key }) => key === 'saida')
        ? 'Toque no desenho roxo do alto-falante para abrir o Som.'
        : convitePara(faixa, chamar, daVez.title)
      : null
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
    if (livre) {
      if (!c.apps.includes(app) && app !== 'Geometria' && app !== 'Fluxograma') return
      guardarRecado('')
    }
    if ((app === 'Geometria' && geoLivre) || pratica(app) || (app === 'Fluxograma' && fluxoLivre)) {
      if (disabled) return
    } else if (!c.apps.includes(app)) return
    focar.current = true
    setAbertos((a) => (a.includes(app) ? a : [...a, app]))
    setFrente((a) => [...a.filter((x) => x !== app && !pratica(x)), app])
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
    const proximo = passosDaMissao(c, depois)
    if (feito && proximo.atual === atual) dizer(feito)
    // Na Faísca, terminar uma etapa volta à mesa se for preciso trocar de programa.
    // O ícone pedido pelo Zappy fica à vista. A janela anterior continua na barra.
    if (
      faixa === 'faisca' &&
      proximo.atual > atual &&
      proximo.passo?.app &&
      proximo.passo.app !== emUso
    ) {
      setFrente([])
    }
    return true
  }

  const { passos, atual, passo } = passosDaMissao(c, s)
  const soltas = desde(faixa, 'arquiteto')
  // Lado a lado na ordem em que abriram: trocar a janela em uso não as muda de lugar.
  // Ao sair de uma prática, as janelas da atividade voltam na ordem anterior.
  const aVista: AppDoComputador[] =
    emPratica && emUso ? [emUso] : frente.filter((x) => !pratica(x)).slice(duasJanelas ? -2 : -1)
  const lados = abertos.filter((app) => aVista.includes(app))
  // A calculadora fica encostada ao lado da conta, também onde as janelas são soltas.
  const comCalculadora = aVista.length > 1 && aVista.includes('Calculadora')
  const pedido = convite ?? pedidoDoPasso(c, s)?.pergunta ?? c.goal
  const dito = recado || pedido
  const convida = emUso ? '' : c.goal
  const novidade = livre?.aviso || recado
  const orientacao = novidade || convida
  // Numa missão, a prática pega a tela inteira. No uso livre ela abre na página, como os outros
  // programas, e quem aumenta é o botão da barra.
  const praticaCheia = emPratica && !livre
  return (
    <div className="kz-missao-do-pc" data-band={faixa}>
      {livre && !ampliado ? (
        <AltoDoComputador
          nome={c.title}
          frase={convida}
          recado={novidade}
          fica={!!livre.aviso}
          // Sem a volta, o alto é o da moldura de fora (Família), e não há frase para ouvir.
          ouvir={
            livre.voltar ? (
              <ZappyOuvirButton
                textos={[c.title, convida, novidade].filter((texto): texto is string => !!texto)}
              />
            ) : undefined
          }
          voltar={livre.voltar}
          apoios={livre.apoios}
        />
      ) : null}
      {/* Até o Explorador é uma ação por vez, dita pelo Zappy: a fila dos passos começa no Construtor. */}
      {passos.length > 1 && duasJanelas ? (
        <Passos nomes={passos.map((p) => p.title)} atual={atual} />
      ) : null}
      <Computador
        faixa={faixa}
        rotulo={livre ? c.title : undefined}
        className={livre ? 'kz-pc-livre' : undefined}
        ampliado={!naAula && (ampliado || praticaCheia)}
        onReduzir={praticaCheia ? undefined : reduzir}
        pedido={
          praticaCheia ? undefined : livre ? (
            <>
              <strong>{c.title}</strong>
              <span role="status">{orientacao}</span>
              {orientacao && <ZappyOuvirButton key={orientacao} compacto textos={[orientacao]} />}
            </>
          ) : (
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
          emPratica ||
          (c.estudo && !s.values.producao) ||
          (c.lab && !s.values.explicou) ||
          (typeof c.workshop === 'string' && !s.values.ensaio) ? undefined : (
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
            abertos={
              faixa === 'faisca' && emUso && chamar && !abertos.includes(chamar)
                ? [...abertos, chamar]
                : abertos
            }
            atual={emUso}
            sugerido={emUso ? chamar : undefined}
            onAbrir={(app) => (soltas && app === emUso ? esconder(app) : abrir(app))}
            menuAberto={menu}
            onMenu={() => abrirMenu(!menu)}
            internet={faixa === 'faisca' ? undefined : !semInternet(s)}
            hora={duasJanelas ? hora : undefined}
            ampliado={ampliado || praticaCheia}
            onAmpliar={
              naAula
                ? undefined
                : () => {
                    if (praticaCheia && emUso) {
                      abrirMenu(false)
                      esconder(emUso)
                      reduzir()
                    } else ampliar(!ampliado)
                  }
            }
          />
        }
      >
        <div
          ref={area}
          className="kz-janelas"
          data-soltas={(!emPratica && soltas && !comCalculadora) || undefined}
          data-parada={disabled || undefined}
          inert={disabled || menu}
        >
          {emUso ? null : (
            <ProgramasDaMesa
              programas={livre ? naMesa[faixa].map((a) => programaDe(faixa, a)) : programas}
              onAbrir={abrir}
              sugerido={passo?.app}
            />
          )}
          {abertos.map((app) => {
            const exemplo = exemplos?.get(app)
            const Aberto =
              c.estudo && app === 'Laboratório'
                ? EstudoNaMesa
                : c.lab && c.apps[0] === app && app !== 'Planilha'
                  ? Laboratorios
                  : typeof c.workshop === 'string' && c.apps[0] === app
                    ? Experimentos
                    : exemplo
                      ? Experimento
                      : PROGRAMAS[app]
            return (
              <Aberto
                key={
                  app +
                  (app === c.apps[0]
                    ? (s.values.laboratorio ??
                      s.values.ensaio ??
                      s.values.producao ??
                      s.values.referencia ??
                      '')
                    : '')
                }
                memoriaDaMissao={sessao.documentos}
                historico={play.steps}
                c={exemplo || c}
                perfilLivre={livre?.perfil}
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
                  cheia: cheia === app && (faixa !== 'realizador' || app === emUso),
                  solta: !emPratica && soltas && !comCalculadora,
                  lado:
                    soltas && !comCalculadora && lados.length > 1 && lados[1] === app
                      ? 'direita'
                      : undefined,
                  onUsar: () => {
                    if (app !== emUso)
                      setFrente((a) => [...a.filter((x) => x !== app && !pratica(x)), app])
                  },
                  onMinimizar: soltas || emPratica ? () => esconder(app) : undefined,
                  onAumentar:
                    duasJanelas && !emPratica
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

function Experimento(tela: Tela) {
  const { c, programa, dizer } = tela
  const Aplicativo = PROGRAMAS[programa.id]
  const [s, atualizar] = useState(() => iniciar(c))
  return (
    <Aplicativo
      {...tela}
      s={s}
      act={(chave, valor) => {
        const depois = structuredClone(s)
        const erro = executar(c, depois, [chave, String(valor)])
        if (erro) {
          dizer(erro)
          return false
        }
        atualizar(depois)
        return true
      }}
    />
  )
}

export function ComputadorPessoal({
  config: c,
  perfil,
  paineis,
  voltar,
  apoios,
}: {
  config: SimConfig
  perfil: string
  paineis: Paineis
} & AltoDoLivre) {
  const chave = chaveLivre(perfil, c.band)
  const [play, jogar] = useState<SimPlay>()
  const [aviso, avisar] = useState('')
  useEffect(() => {
    try {
      jogar(restaurar(c, localStorage.getItem(chave)))
    } catch {
      avisar('Não foi possível abrir seus arquivos. As mudanças ficam só nesta sessão.')
      jogar(restaurar(c, null))
    }
  }, [c, chave])
  if (!play) return <p role="status">Abrindo Meu Computador…</p>
  return (
    <Mesa
      config={c}
      livre={{ perfil, aviso, paineis, voltar, apoios }}
      play={play}
      disabled={false}
      marks={new Set()}
      onSay={() => {}}
      onPlay={(nova) => {
        jogar(nova)
        if (!aviso)
          try {
            localStorage.setItem(chave, JSON.stringify(nova.steps))
          } catch {
            avisar('Sem espaço para salvar. As mudanças ficam só nesta sessão.')
          }
      }}
    />
  )
}
