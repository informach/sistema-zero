'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorToolIsOriginalForBand } from '@sistemazero/core/creator-tools/band-visual'
import { clsx } from 'clsx'
import {
  Archive,
  Check,
  ChevronDown,
  CircleHelp,
  Download,
  Flag,
  Layers,
  Play,
  Plus,
  Undo2,
  X,
} from 'lucide-react'
import { type MouseEvent, type ReactNode, useContext, useEffect, useId, useRef } from 'react'
import { AvisoCurto, AvisoDeFalha, Espera, Lembrete, Recado } from '../avisos'
import { Placa } from '../biblioteca'
import { Botao } from '../botao'
import { CartaoDeCriacao, Grade } from '../cartao'
import { Comeco, ContinuarCriacao } from '../comeco'
import { ApoiosDaGaleriaContexto, ZappyDaCasa } from '../contexto'
import { Destaque } from '../destaque'
import { Balao } from '../fala'
import { FiguraDaFerramenta } from '../figura-da-ferramenta'
import { Filtro, Procurar } from '../filtro'
import { Foto } from '../foto'
import { Janela } from '../janela'
import { Ladrilho } from '../ladrilho'
import { Linha, Lista } from '../lista'
import { BotaoDeDesenho, Voltar } from '../quadrado'
import { Quando } from '../quando'
import { desde } from '../regua'
import { Selo } from '../selo'
import { tinta } from '../tipos'
import { ASSUNTO, type FerramentaDeCriar, frasesDaGaleria } from './assunto'
import {
  CriacoesEmCartoes,
  CriacoesEmTabela,
  JanelaDeOpcoes,
  type OpcoesDaFerramenta,
  opcoesDoItem,
  TocarSemAbrir,
} from './cartoes'
import { EsperaCheia } from './espera-cheia'
import { JanelaDoNome } from './janela-do-nome'
import { type AltoDaPlataforma, Dizer, GuardadoDaPlataforma } from './partes'
import type { ComecoDaGaleria, DadosDaGaleria, ItemDaGaleria } from './tipos'
import { type Galeria as EstadoDaGaleria, useGaleria } from './use-galeria'

export interface PropsDaGaleria extends DadosDaGaleria {
  ferramenta: FerramentaDeCriar
  faixa: AgeBand
  alto: AltoDaPlataforma | null
  apoios?: ReactNode
  falhou: boolean
  /** Somente para ferramentas que podem começar sem substituir o acervo ainda em trânsito. */
  inicioDuranteLeitura?: string
  aoTentar: () => void
  /** Os blocos de começar, até o Explorador. */
  comecos: readonly ComecoDaGaleria[]
  /** O botão de começar, do Construtor em diante, e o "criar mesmo assim" de quando nada veio. */
  aoComecar: () => void
  /** No alto, antes do botão de começar: "Trazer foto", "Abrir o Estúdio". */
  trazer?: ReactNode
  /** A arte da abertura do Construtor e do Inventor. */
  arte?: ReactNode
  /** Ao lado do "Continuar", até o Explorador: "Só jogar", "Usar num jogo". */
  aoContinuar?: (item: ItemDaGaleria) => ReactNode
  opcoes?: (item: ItemDaGaleria) => OpcoesDaFerramenta
  /** A janela que explica por que a criação não pode sair agora. */
  janelaDaPresa?: (
    item: ItemDaGaleria,
    acoes: { fechar: () => void; copiar: () => void },
  ) => ReactNode
  nomesEmUso: ReadonlySet<string>
  /** O tamanho do maior nome (o Pinta guarda menos letras). */
  nomeMax?: number
  /** Como a ferramenta escreve o nome e o que falta para ele servir. */
  arrumarNome?: (nome: string, max: number) => string
  conferirNome?: (nome: string) => string | null
  /** Baixar as escolhidas (o Pinta) e tudo de uma vez. */
  baixarVarias?: (ids: readonly string[]) => unknown
  /** No fecho, do Construtor em diante: "Baixar tudo", "Trazer um arquivo". */
  arquivos?: ReactNode
  /** Avisos próprios da ferramenta, logo abaixo do alto. */
  avisos?: ReactNode
  /** Criações guardadas que a ferramenta não abriu. Com elas, a lista sem nada não é a primeira vez. */
  naoAbriram?: ReactNode
  /** Ao lado da ordem: "Abrir cópia de um quadro". */
  aoLado?: ReactNode
  /** Antes do fecho: os outros caminhos do Explorador, as dúvidas abertas do Pensa. */
  fim?: ReactNode
  /** Quando a lista não veio, ao lado do "Tentar de novo". Sem ele, criar mesmo assim. */
  outroCaminho?: ReactNode
  /** Outra tela no lugar da galeria (os passos de criar). */
  pagina?: ReactNode
  /** Presa no pé da tela enquanto trabalha: o pacote que está sendo preparado. */
  pe?: ReactNode
  /** A criação pedida pelo endereço não apareceu na galeria. */
  sumiu?: { aoEsquecer: () => void; recado?: { titulo: string; frase: string } } | null
  /** Destaca no cartão Continuar a criação pedida, sem mudar a ordem da lista. */
  continuarCom?: string
}

/** Um clique comum troca de página por dentro; com Ctrl ou o botão do meio, abre como link. */
/** A seta de volta à página de onde a ferramenta foi aberta. O host diz qual é e troca de página. */
export function VoltarDaPlataforma({ alto }: { alto: AltoDaPlataforma | null | undefined }) {
  const volta = alto?.back
  return volta ? (
    <Voltar
      href={volta.href}
      rotulo={volta.label}
      onClick={(evento: MouseEvent) => {
        if (
          evento.button !== 0 ||
          evento.metaKey ||
          evento.ctrlKey ||
          evento.shiftKey ||
          evento.altKey
        )
          return
        evento.preventDefault()
        volta.onNavigate()
      }}
    />
  ) : null
}

/** O alto da galeria e das telas que abrem dentro dela. */
export function AltoDaGaleria({
  ferramenta,
  faixa,
  titulo,
  daCrianca = false,
  semPlaca = false,
  frases = [],
  voltar,
  acoes,
  guardado,
  apoios,
  focar = false,
}: {
  ferramenta: FerramentaDeCriar
  faixa: AgeBand
  /** Sem ele, o nome da galeria. */
  titulo?: string
  /** O título é o nome de uma criação: o Ouvir não o lê. */
  daCrianca?: boolean
  /** Na entrada de Criar da Faísca, só o título e a leitura. */
  semPlaca?: boolean
  /** O que o Ouvir lê depois do título. Nunca o nome de uma criação. */
  frases?: readonly (string | null | undefined | false)[]
  voltar?: ReactNode
  acoes?: ReactNode
  guardado?: ReactNode
  apoios?: ReactNode
  /** Tela que troca dentro da galeria: o foco vai para o alto e a página sobe. */
  focar?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!focar) return
    ref.current?.focus({ preventScroll: true })
    ref.current?.scrollIntoView?.({ block: 'end' })
  }, [focar])
  const { nome, cor, icone } = ASSUNTO[ferramenta]
  const dito = titulo ?? frasesDaGaleria(ferramenta).titulo
  const apoiosDoPerfil = useContext(ApoiosDaGaleriaContexto)
  // O Sonora é o mesmo nas sete faixas: os apoios são sempre os do perfil.
  const original =
    ferramenta === 'sonora' ||
    creatorToolIsOriginalForBand(ferramenta === 'estudio' ? 'studio' : ferramenta, faixa)
  return (
    <header ref={ref} tabIndex={focar ? -1 : undefined} className="kz-galeria__alto">
      <div className="kz-linha">
        {voltar}
        {semPlaca ? (
          <h1 className="kz-titulo">{dito}</h1>
        ) : (
          <Placa
            nome={dito}
            lugar={faixa === 'faisca' ? undefined : `no ${nome}`}
            cor={cor}
            icone={icone}
          />
        )}
        <Dizer compacto={faixa !== 'faisca'} frases={[!daCrianca && dito, ...frases]} />
      </div>
      <div className="kz-galeria__lado">
        {acoes}
        {guardado}
        {original ? (apoiosDoPerfil ?? apoios) : apoios}
      </div>
    </header>
  )
}

/**
 * A galeria de criações, uma só para o Estúdio, o Pinta, o Molda, o Pensa e o Sonora nas sete faixas. Até o
 * Explorador: continuar, os blocos de começar e as fotos. No Construtor e no Inventor: a abertura na
 * cor da ferramenta e a tabela. Do Arquiteto em diante: cartões. Tirar guarda por 30 dias em todas.
 * A ferramenta diz de onde vêm os dados e o que cada toque faz; o que aparece em cada faixa está em
 * `regrasDaGaleria`.
 */
export function Galeria(props: PropsDaGaleria) {
  const {
    ferramenta,
    faixa,
    alto,
    apoios,
    itens,
    falhou,
    aoTentar,
    comecos,
    aoComecar,
    trazer,
    arte,
    aoContinuar,
    opcoes,
    janelaDaPresa,
    nomesEmUso,
    nomeMax = 60,
    arrumarNome,
    conferirNome,
    baixarVarias,
    arquivos,
    avisos,
    naoAbriram,
    aoLado,
    fim,
    outroCaminho,
    pagina,
    pe,
    sumiu = null,
    filtros = [],
  } = props
  const g = useGaleria(ferramenta, faixa, props)
  const { frases, regras, visiveis, lista, procurar, caixa, daJanela, janela } = g
  const { jovem } = regras
  const assunto = ASSUNTO[ferramenta]
  const continuarId = useId()
  const voltarParaCriar = <VoltarDaPlataforma alto={alto} />
  const novo =
    faixa === 'faisca' || faixa === 'explorador' || faixa === 'construtor'
      ? assunto.novo[faixa]
      : faixa === 'inventor'
        ? assunto.novo.construtor
        : assunto.novo.arquiteto
  const mesmoAssim = faixa === 'faisca' || faixa === 'explorador' ? assunto.mesmoAssim[faixa] : novo
  const comecar = (papel: 'seguir' | 'outro' = 'seguir', grande = false) => (
    <Botao papel={papel} icone={Plus} grande={grande} onClick={aoComecar}>
      {papel === 'seguir' ? novo : mesmoAssim}
    </Botao>
  )
  const moldura = (miolo: ReactNode) => (
    <div className="kz-galeria" data-ferramenta={ferramenta} data-band={faixa}>
      {miolo}
      {pe ? <div className="kz-pe-da-tela">{pe}</div> : <PeDaGaleria g={g} />}
    </div>
  )

  if (pagina) return moldura(pagina)
  if (caixa.aberta) return moldura(<Caixa g={g} ferramenta={ferramenta} faixa={faixa} />)

  const cabecalho = (falas: readonly (string | null | undefined | false)[], comComeco = false) => (
    <AltoDaGaleria
      ferramenta={ferramenta}
      faixa={faixa}
      frases={falas}
      voltar={voltarParaCriar}
      acoes={
        jovem && !g.marcadas ? (
          <>
            {trazer}
            {comComeco && regras.comecoNoAlto ? comecar() : null}
          </>
        ) : null
      }
      guardado={visiveis?.length && !g.marcadas ? <GuardadoDaPlataforma alto={alto} /> : null}
      apoios={apoios}
      focar={caixa.voltou}
    />
  )

  if (sumiu && !jovem) {
    const titulo = sumiu.recado?.titulo ?? frases.sumiu
    const frase = sumiu.recado?.frase ?? (caixa.existe ? frases.naCaixa : frases.escolhaOutro)
    return moldura(
      <>
        {cabecalho([titulo])}
        <Recado
          daPagina
          titulo={titulo}
          figura={<ZappyDaCasa jeito="thinking" />}
          ouvir={
            <Dizer
              frases={[titulo, sumiu.recado?.frase ?? frases.naCaixa]}
              rotulo="Ouvir o recado"
            />
          }
          acoes={
            <>
              <Botao papel="seguir" grande icone={Layers} onClick={sumiu.aoEsquecer}>
                Ver {frases.titulo.toLocaleLowerCase('pt-BR')}
              </Botao>
              {caixa.existe ? (
                <Botao
                  papel="outro"
                  grande
                  icone={Archive}
                  onClick={() => {
                    sumiu.aoEsquecer()
                    caixa.ver(true)
                  }}
                >
                  Olhar na caixa
                </Botao>
              ) : null}
            </>
          }
        >
          {frase}
        </Recado>
      </>,
    )
  }

  // Do Construtor em diante a galeria já está ali: basta o aviso em cima dela.
  const avisosDoAlto = (
    <>
      {sumiu ? (
        <Lembrete
          icone={CircleHelp}
          ouvir={<Dizer frases={[`${frases.sumiu}.`, frases.escolhaOutro]} />}
          acoes={
            caixa.existe ? (
              <Botao
                papel="outro"
                icone={Archive}
                onClick={() => {
                  sumiu.aoEsquecer()
                  caixa.ver(true)
                }}
              >
                Olhar na caixa
              </Botao>
            ) : undefined
          }
        >
          {frases.sumiu}. {frases.escolhaOutro}
        </Lembrete>
      ) : null}
      {avisos}
      {naoAbriram}
    </>
  )

  const osComecos = (
    <ul className="kz-comecos" data-quantos={comecos.length}>
      {comecos.map(({ id, aoEscolher, arte, ...comeco }) => (
        <li key={id}>
          <Comeco
            {...comeco}
            cor={assunto.cor}
            // Na Faísca, começar do zero é o desenho da própria ferramenta.
            arte={
              faixa === 'faisca' && !comeco.claro ? (
                <FiguraDaFerramenta ferramenta={ferramenta} />
              ) : (
                arte
              )
            }
            onClick={aoEscolher}
          />
        </li>
      ))}
    </ul>
  )
  const abertura = regras.emTabela ? (
    <Destaque
      id={`${continuarId}-abertura`}
      className="kz-galeria__capa"
      cor={assunto.cor}
      placas={
        <Selo icone={Flag}>
          Na sua faixa: {assunto.nivel[faixa === 'inventor' ? 'inventor' : 'construtor']}
        </Selo>
      }
      titulo={assunto.frase}
      arte={arte}
      acoes={comecar('seguir', true)}
    />
  ) : null

  // O aviso some ao chegar a lista. Não anunciar galeria vazia durante a consulta.
  if (!visiveis && !falhou && props.inicioDuranteLeitura) {
    const aviso = props.inicioDuranteLeitura
    return moldura(
      <>
        {cabecalho([aviso, ...comecos.map((c) => c.nome)], true)}
        {abertura}
        {jovem ? (
          <Lembrete icone={CircleHelp} ouvir={<Dizer frases={[aviso]} />}>
            {aviso}
          </Lembrete>
        ) : (
          <>
            <Balao quem={<ZappyDaCasa jeito="thinking" />} ouvir={<Dizer frases={[aviso]} />}>
              <span role="status">{aviso}</span>
            </Balao>
            {osComecos}
          </>
        )}
      </>,
    )
  }

  // A leitura que falhou sem nada para mostrar não é "a primeira vez".
  if (!visiveis || (falhou && !itens?.length)) {
    if (!falhou) return <EsperaDaGaleria ferramenta={ferramenta} faixa={faixa} />
    return moldura(
      <>
        {cabecalho([frases.naoVieram])}
        <Recado
          daPagina
          falha
          titulo={frases.naoVieram}
          figura={<ZappyDaCasa jeito="thinking" />}
          ouvir={<Dizer frases={[frases.naoVieram, frases.guardados]} rotulo="Ouvir o recado" />}
          acoes={
            <>
              <Botao papel="denovo" grande onClick={aoTentar}>
                Tentar de novo
              </Botao>
              {outroCaminho ?? comecar('outro', true)}
            </>
          }
        >
          {frases.guardados}
        </Recado>
      </>,
    )
  }

  // Na cópia do Explorador o menu e o alto da ferramenta continuam disponíveis.
  if (faixa === 'explorador' && g.copiando)
    return moldura(
      <>
        <AltoDaGaleria
          ferramenta={ferramenta}
          faixa={faixa}
          voltar={voltarParaCriar}
          apoios={apoios}
        />
        <Espera
          titulo="Fazendo a cópia"
          cor={assunto.cor}
          figura={visiveis.find((item) => item.id === g.copiando)?.figura}
          zappy={<ZappyDaCasa jeito="thinking" />}
        />
      </>,
    )

  const vazia = visiveis.length === 0
  const destaque = props.continuarCom
    ? visiveis.find((item) => item.id === props.continuarCom && !item.antiga)
    : undefined
  const ultimo = jovem ? null : (destaque ?? visiveis.find((item) => !item.antiga) ?? null)
  // No Pensa vazio o próprio cartão já explica como criar e abrir uma cópia.
  // A caixa e os comandos de arquivo continuam acessíveis quando existem.
  const semRodape = ferramenta === 'pensa' && vazia && !g.caixa.guardadas.length && !arquivos
  const fecho =
    jovem && !semRodape ? (
      <FechoDaGaleria
        g={g}
        ferramenta={ferramenta}
        quantas={visiveis.length}
        naConta={Boolean(alto?.account) && (!alto?.status || alto.status.tone === 'ok')}
      >
        {baixarVarias && !vazia ? (
          <Botao papel="outro" icone={Check} onClick={() => g.selecionar(new Set())}>
            Selecionar
          </Botao>
        ) : null}
        {arquivos}
      </FechoDaGaleria>
    ) : null

  if (vazia) {
    if (!jovem) {
      const fala = assunto.primeira[faixa === 'faisca' ? 'faisca' : 'explorador']
      return moldura(
        <>
          {cabecalho([!naoAbriram && fala, ...comecos.map((c) => c.nome)])}
          {avisosDoAlto}
          {naoAbriram ? null : (
            <Balao
              quem={<ZappyDaCasa jeito="happy" />}
              ouvir={<Dizer frases={[fala]} rotulo="Ouvir o Zappy" />}
            >
              {fala}
            </Balao>
          )}
          {osComecos}
          {fim}
          <AtalhoDaCaixa g={g} ferramenta={ferramenta} />
        </>,
      )
    }
    const [titulo, frase] = (assunto.vazia[regras.emTabela ? 'construtor' : faixa] ??
      assunto.vazia.arquiteto) as readonly [string, string]
    return moldura(
      <>
        {cabecalho(naoAbriram ? [] : [titulo, frase], Boolean(naoAbriram))}
        {avisosDoAlto}
        {abertura}
        {naoAbriram ? null : (
          <Recado
            daPagina
            titulo={titulo}
            figura={<ZappyDaCasa jeito="happy" />}
            ouvir={<Dizer frases={[titulo, frase]} rotulo="Ouvir o recado" />}
            acoes={
              abertura ? undefined : (
                <>
                  {comecar('seguir', true)}
                  {aoLado}
                </>
              )
            }
          >
            {frase}
          </Recado>
        )}
        {abertura && aoLado ? <div className="kz-linha">{aoLado}</div> : null}
        {fim}
        {fecho}
      </>,
    )
  }

  const cabem = jovem
    ? regras.porVez * g.levas
    : g.levas > 1 || procurar.procurando
      ? lista.length
      : regras.porVez
  const mostradas = lista.length > cabem ? lista.slice(0, cabem) : lista
  const tituloDaLista = procurar.procurando
    ? `${lista.length} ${lista.length === 1 ? assunto.um : assunto.varios} com “${procurar.termo}”`
    : frases.todos
  const nada = procurar.procurando && lista.length === 0
  // No Estúdio a conta fica sempre à vista; nas outras, só procurando. Só o que muda é anunciado.
  const conta =
    jovem && !nada && !g.marcadas && (procurar.procurando || ferramenta === 'estudio')
      ? `Mostrando ${lista.length} de ${visiveis.length} ${assunto.varios}`
      : null
  const barra = <BarraDeProcurar g={g} ferramenta={ferramenta} filtros={filtros} aoLado={aoLado} />
  const daLista = {
    g,
    ferramenta,
    itens: mostradas,
    nomeMax,
    opcoes: (item: ItemDaGaleria) => opcoes?.(item) ?? {},
  }
  const cartaoDeComecar =
    regras.cartaoDeComecar && !procurar.procurando && !g.marcadas ? (
      <li>
        <button type="button" className="kz-comecar" style={tinta(assunto.cor)} onClick={aoComecar}>
          <Ladrilho icone={Plus} cor={assunto.cor} />
          <b className="kz-nome">{novo}</b>
          <span className="kz-apoio">{assunto.dica}</span>
        </button>
      </li>
    ) : null
  const criacoes = nada ? (
    <Recado
      titulo={
        procurar.termo ? `${frases.nenhum} com “${procurar.termo}”` : `${frases.nenhum} assim`
      }
      figura={<ZappyDaCasa jeito="thinking" />}
      acoes={
        <Botao papel="outro" icone={jovem ? X : assunto.icone} onClick={procurar.limpar}>
          {jovem ? 'Limpar busca e filtros' : frases.verTodos}
        </Botao>
      }
    >
      {procurar.termo ? 'Tente uma palavra menor.' : 'Escolha outro filtro.'}
    </Recado>
  ) : regras.emTabela ? (
    <CriacoesEmTabela {...daLista} />
  ) : (
    <CriacoesEmCartoes {...daLista} comecar={cartaoDeComecar} />
  )

  const verMais =
    mostradas.length < lista.length ? (
      <Botao papel="outro" icone={ChevronDown} className="kz-no-meio" onClick={g.verMais}>
        Ver mais
      </Botao>
    ) : null

  return (
    <>
      {moldura(
        jovem ? (
          <>
            {cabecalho([frases.todos], true)}
            {avisosDoAlto}
            {procurar.procurando || g.marcadas ? null : abertura}
            {g.marcadas ? null : barra}
            {criacoes}
            {verMais}
            {conta ? (
              <p role={procurar.procurando ? 'status' : undefined} className="kz-apoio">
                {conta}
              </p>
            ) : null}
            {procurar.procurando || g.marcadas ? null : (
              <>
                {fim}
                {fecho}
              </>
            )}
            {g.marcadas ? (
              <BarraDeSelecao
                g={g}
                quantas={g.marcadas.size}
                onBaixar={() => {
                  const ids = [...(g.marcadas ?? [])]
                  g.selecionar(null)
                  void baixarVarias?.(ids)
                }}
              />
            ) : null}
          </>
        ) : (
          <>
            {cabecalho([
              faixa === 'faisca' && assunto.convite,
              ...comecos.map((c) => c.nome),
              frases.todos,
            ])}
            {avisosDoAlto}
            {procurar.aparece ? barra : null}
            {procurar.procurando ? null : (
              <>
                {faixa === 'faisca' ? (
                  <Balao
                    quem={<ZappyDaCasa />}
                    ouvir={<Dizer frases={[assunto.convite]} rotulo="Ouvir o Zappy" />}
                  >
                    {assunto.convite}
                  </Balao>
                ) : null}
                {ultimo ? (
                  <ContinuarCriacao
                    faixa={faixa}
                    id={continuarId}
                    cor={assunto.cor}
                    nome={ultimo.nome}
                    frase={
                      faixa === 'faisca' ? undefined : (
                        <Quando de={ultimo.updatedAt} antes={frases.mexeu} depois="." />
                      )
                    }
                    capa={null}
                    figura={ultimo.figura}
                    sobreAFoto={
                      faixa === 'faisca' ? (
                        <TocarSemAbrir item={ultimo} ferramenta={ferramenta} />
                      ) : null
                    }
                    ouvir={
                      <Dizer frases={[ultimo.nome]} rotulo={`Ouvir ${ultimo.nome}`} daCrianca />
                    }
                    acoes={
                      <>
                        <Botao
                          papel="seguir"
                          grande
                          icone={Play}
                          disabled={g.abrindo !== null}
                          aria-describedby={continuarId}
                          onPointerEnter={ultimo.aoPreparar}
                          onClick={() => g.abrir(ultimo)}
                        >
                          Continuar
                        </Botao>
                        {faixa === 'faisca' ? null : aoContinuar?.(ultimo)}
                      </>
                    }
                  />
                ) : null}
                {osComecos}
              </>
            )}
            <section className="kz-galeria__grupo" aria-label={frases.todos}>
              {nada ? null : (
                <div className="kz-linha kz-galeria__titulo">
                  <h2 className="kz-secao">{tituloDaLista}</h2>
                  <Dizer
                    frases={[tituloDaLista]}
                    rotulo={`Ouvir ${tituloDaLista}`}
                    daCrianca={procurar.procurando}
                  />
                  {regras.ordens.length && !procurar.procurando ? (
                    <span className="kz-solto">
                      <Filtro
                        rotulo="Ordem"
                        opcoes={regras.ordens}
                        aberta={procurar.ordem}
                        onAbrir={procurar.setOrdem}
                      />
                    </span>
                  ) : null}
                </div>
              )}
              {criacoes}
              {verMais}
            </section>
            {procurar.procurando ? null : fim}
            <AtalhoDaCaixa g={g} ferramenta={ferramenta} />
          </>
        ),
      )}
      {daJanela && janela?.tipo === 'opcoes' ? (
        <JanelaDeOpcoes
          item={daJanela}
          opcoes={
            daJanela.antiga?.opcoes ??
            opcoesDoItem(g, daJanela, opcoes?.(daJanela) ?? {}, faixa !== 'faisca')
          }
          aoEscolher={g.escolher}
          faixa={faixa}
          onFechar={() => g.setJanela(null)}
        />
      ) : null}
      {daJanela && janela?.tipo === 'nome' && !regras.nomeNoLugar ? (
        <JanelaDoNome
          ferramenta={ferramenta}
          comSugestoes={!jovem}
          comCancelar
          rotulo={`Nome ${assunto.feminino ? 'da' : 'do'} ${assunto.um}`}
          ajuda={
            jovem && ferramenta === 'pinta'
              ? 'Use letras minúsculas e traços. Esse nome aparece nos blocos do Estúdio.'
              : undefined
          }
          titulo={jovem ? 'Mudar o nome' : 'Qual é o nome?'}
          figura={daJanela.figura}
          tema={daJanela.tema}
          atual={daJanela.nome}
          primeiros={daJanela.sugestoes}
          usados={nomesEmUso}
          max={nomeMax}
          arrumar={arrumarNome}
          conferir={conferirNome}
          botao={jovem && ferramenta === 'pinta' ? 'Guardar' : 'Guardar o nome'}
          onFechar={() => g.setJanela(null)}
          onGuardar={(nome) => void g.renomear(daJanela, nome)}
        />
      ) : null}
      {daJanela && janela?.tipo === 'apagar' ? (
        <Janela
          titulo={frases.apagar}
          frase="Não dá para trazer de volta depois."
          figura={<span className="kz-janela__foto">{daJanela.figura}</span>}
          figuraEhZappy={false}
          ouvir={<Dizer frases={[frases.apagar, 'Não dá para trazer de volta depois.']} />}
          onFechar={() => g.setJanela(null)}
          acoes={(fechar) => (
            <>
              <Botao papel="tirar" grande onClick={() => void g.apagar(daJanela)}>
                Apagar
              </Botao>
              <Botao papel="outro" grande onClick={fechar}>
                Agora não
              </Botao>
            </>
          )}
        />
      ) : null}
      {daJanela && janela?.tipo === 'presa'
        ? janelaDaPresa?.(daJanela, {
            fechar: () => g.setJanela(null),
            copiar: () => void g.copiar(daJanela),
          })
        : null}
      {g.copiando ? (
        <EsperaCheia
          titulo="Fazendo a cópia"
          cor={assunto.cor}
          figura={visiveis.find((item) => item.id === g.copiando)?.figura}
        />
      ) : null}
      {g.abrindo ? (
        <EsperaCheia
          titulo={`Abrindo o ${assunto.nome}`}
          cor={assunto.cor}
          figura={visiveis.find((item) => item.id === g.abrindo)?.figura}
          aoTentar={() => props.aoAbrir(g.abrindo as string)}
          aoVoltar={g.pararDeAbrir}
        />
      ) : null}
    </>
  )
}

/** Procurar, filtrar e pôr em ordem, numa linha só. */
function BarraDeProcurar({
  g: { procurar, regras },
  ferramenta,
  filtros,
  aoLado,
}: {
  g: EstadoDaGaleria
  ferramenta: FerramentaDeCriar
  filtros: NonNullable<DadosDaGaleria['filtros']>
  aoLado?: ReactNode
}) {
  const ordem = regras.jovem ? regras.ordens : []
  if (!procurar.aparece && !filtros.length && !ordem.length && !aoLado) return null
  const { busca = '', varios } = ASSUNTO[ferramenta]
  return (
    <div className="kz-galeria__procurar">
      {procurar.aparece ? (
        <Procurar
          rotulo={regras.jovem ? busca : `Procurar ${varios}`}
          valor={procurar.busca}
          onMudar={procurar.setBusca}
        />
      ) : null}
      {ordem.length ? (
        <Filtro rotulo="Ordem" opcoes={ordem} aberta={procurar.ordem} onAbrir={procurar.setOrdem} />
      ) : null}
      {filtros.length ? (
        <div className="kz-galeria__filtros">
          {filtros.map(({ id, rotulo, opcoes }) => (
            <Filtro
              key={id}
              rotulo={rotulo}
              opcoes={opcoes}
              aberta={procurar.escolhas[id] ?? opcoes[0]?.id ?? ''}
              onAbrir={(opcao) => procurar.escolher(id, opcao)}
            />
          ))}
        </div>
      ) : null}
      {aoLado}
    </div>
  )
}

/** Escolhendo várias: quantas são e o que fazer com elas, presa no pé da página. */
function BarraDeSelecao({
  g,
  quantas,
  onBaixar,
}: {
  g: EstadoDaGaleria
  quantas: number
  onBaixar: () => void
}) {
  return (
    <div className="kz-carta kz-galeria__selecao">
      <b role="status" className="kz-nome">
        {quantas === 0
          ? 'Toque no que você quer baixar'
          : quantas === 1
            ? '1 selecionado'
            : `${quantas} selecionados`}
      </b>
      <Botao papel="seguir" icone={Download} disabled={!quantas} onClick={onBaixar}>
        Baixar seleção
      </Botao>
      <Botao papel="outro" disabled={!quantas} onClick={() => g.selecionar(new Set())}>
        Limpar
      </Botao>
      <Botao papel="outro" onClick={() => g.selecionar(null)}>
        Agora não
      </Botao>
    </div>
  )
}

const porAte30 = (g: EstadoDaGaleria, ferramenta: FerramentaDeCriar) => {
  const { um, varios } = ASSUNTO[ferramenta]
  const quantas = g.caixa.guardadas.length
  return `${quantas} ${quantas === 1 ? um : varios} por até 30 dias.`
}

/** Até o Explorador, a caixa é uma linha no fim da página. */
function AtalhoDaCaixa({ g, ferramenta }: { g: EstadoDaGaleria; ferramenta: FerramentaDeCriar }) {
  if (!g.caixa.guardadas.length || g.procurar.procurando) return null
  return (
    <Lista>
      <Linha
        como="button"
        icone={Archive}
        cor="cinza"
        nome="Tirei daqui"
        frase={porAte30(g, ferramenta)}
        onClick={() => g.caixa.ver(true)}
      />
    </Lista>
  )
}

/** O fim da galeria, do Construtor em diante: o que está na conta, os arquivos e a caixa. */
function FechoDaGaleria({
  g,
  ferramenta,
  quantas,
  naConta,
  children,
}: {
  g: EstadoDaGaleria
  ferramenta: FerramentaDeCriar
  quantas: number
  naConta: boolean
  children: ReactNode
}) {
  const { cor, icone, sozinho } = ASSUNTO[ferramenta]
  return (
    <div className="kz-carta kz-fecho">
      <div className="kz-fecho__linha">
        <Ladrilho icone={icone} cor={cor} />
        <div>
          <h2 className="kz-nome">{g.frases.guardadas(quantas, naConta)}</h2>
          {sozinho ? <p className="kz-apoio">{sozinho}</p> : null}
        </div>
        <div className="kz-fecho__acoes">{children}</div>
      </div>
      {g.caixa.guardadas.length ? (
        <div className="kz-fecho__linha">
          <Ladrilho icone={Archive} cor="cinza" />
          <div>
            <h2 className="kz-nome">Tirei daqui</h2>
            <p className="kz-apoio">{porAte30(g, ferramenta)}</p>
          </div>
          <div className="kz-fecho__acoes">
            <Botao papel="outro" icone={Undo2} onClick={() => g.caixa.ver(true)}>
              Ver e trazer de volta
            </Botao>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** A caixa "Tirei daqui": o que saiu nos últimos 30 dias, com o caminho de volta. */
function Caixa({
  g,
  ferramenta,
  faixa,
}: {
  g: EstadoDaGaleria
  ferramenta: FerramentaDeCriar
  faixa: AgeBand
}) {
  const { guardadas, trazer, trazendo, ver } = g.caixa
  const fala = guardadas.length
    ? 'As criações que saíram da galeria ficam aqui por 30 dias. Você pode trazer de volta!'
    : 'Não tem nada aqui. As criações que saírem da galeria vão aparecer aqui.'
  return (
    <>
      <AltoDaGaleria
        ferramenta={ferramenta}
        faixa={faixa}
        titulo="Tirei daqui"
        frases={[fala]}
        voltar={<Voltar como="button" para={g.frases.titulo} onClick={() => ver(false)} />}
        focar
      />
      {desde(faixa, 'arquiteto') ? (
        <p>{fala}</p>
      ) : (
        <Balao
          quem={<ZappyDaCasa jeito="happy" />}
          ouvir={<Dizer frases={[fala]} rotulo="Ouvir o Zappy" />}
        >
          {fala}
        </Balao>
      )}
      {guardadas.length ? (
        <Grade colunas={g.regras.colunas} noTablet={2}>
          {guardadas.map(({ item, dias }) => (
            <li key={item.id}>
              <CartaoDeCriacao
                nome={item.nome}
                quando={`Fica aqui por mais ${dias} ${dias === 1 ? 'dia' : 'dias'}`}
                foto={<Foto src={null} figura={item.figura} />}
                abrir={(foto, classe) => (
                  <span className={clsx(classe, 'kz-foto-parada')}>{foto}</span>
                )}
                acoes={
                  <Botao
                    papel="outro"
                    icone={Undo2}
                    cheio
                    disabled={trazendo !== null}
                    aria-label={`Trazer de volta ${item.nome}`}
                    onClick={() => void trazer(item.id)}
                  >
                    Trazer de volta
                  </Botao>
                }
              />
            </li>
          ))}
        </Grade>
      ) : null}
    </>
  )
}

/** Preso no pé da tela: o que acabou de acontecer e, quando dá, o caminho de volta. */
function PeDaGaleria({ g: { aviso, fecharAviso } }: { g: EstadoDaGaleria }) {
  if (!aviso) return null
  const { texto, fala, falha, acao } = aviso
  return (
    <div className="kz-pe-da-tela">
      {falha ? (
        <div className="kz-carta kz-linha">
          <AvisoDeFalha>{texto}</AvisoDeFalha>
          {acao ? (
            <Botao papel="denovo" onClick={acao.aoTocar}>
              {acao.nome}
            </Botao>
          ) : null}
        </div>
      ) : (
        <AvisoCurto acao={acao ? { nome: acao.nome, onClick: acao.aoTocar } : undefined}>
          {texto}
        </AvisoCurto>
      )}
      <Dizer frases={[fala]} rotulo="Ouvir o aviso" />
      <BotaoDeDesenho menor icone={X} rotulo="Fechar o aviso" onClick={fecharAviso} />
    </div>
  )
}

/** A lista ainda vem: o alto da página já certo e, embaixo, a espera. */
export function EsperaDaGaleria({
  ferramenta,
  faixa,
}: {
  ferramenta: FerramentaDeCriar
  faixa: AgeBand
}) {
  const { cor, icone } = ASSUNTO[ferramenta]
  return (
    <div className="kz-galeria" data-ferramenta={ferramenta} data-band={faixa}>
      <AltoDaGaleria ferramenta={ferramenta} faixa={faixa} />
      <Espera
        titulo={`Abrindo ${frasesDaGaleria(ferramenta).vieram}`}
        zappy={<ZappyDaCasa jeito="thinking" />}
        icone={icone}
        cor={cor}
      />
    </div>
  )
}
