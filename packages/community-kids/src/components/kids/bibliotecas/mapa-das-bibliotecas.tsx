'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  Abas,
  Botao,
  BotaoDeDesenho,
  Convite,
  desde,
  Janela,
  Placa,
  Procurar,
  Voltar,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { useLargura } from '@sistemazero/ui/kids'
import {
  BarraDoJogo,
  ContaDoMapa,
  LugarDoJogo,
  ParaOAdulto,
  TelaDoMapa,
} from '@sistemazero/ui/kids/jogo'
import {
  type FimDoMapa as Fim,
  type Ligacao,
  MAPA_DE_CELULAR,
  MapaDaBiblioteca,
  type Materia,
  medidasDoMapa,
  montarMapa,
  NomesDasIlhas,
} from '@sistemazero/ui/kids/mapa'
import {
  Blocks,
  BookOpen,
  Check,
  ChevronDown,
  CircleDashed,
  ClipboardList,
  Coins,
  Compass,
  Keyboard,
  Lightbulb,
  List,
  type LucideIcon,
  Monitor,
  Music,
  NotebookPen,
  Play,
  Search,
  Star,
  VolumeX,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from '@/components/kids/learning-link'
import { useFaixaVisual } from '../moldura/faixa'
import {
  acaoDoConvite,
  juntarMapa,
  LUGARES_POR_PARTE,
  type LugarNoMapa,
  MATERIAS,
  NOME_DO_NIVEL,
  type ParadaDoJogo,
  type ParadaNoMapa,
  paradaDeAgora,
  paradasDe,
  parteDoLugar,
  partesDoMapa,
  terminada,
} from './dados'
import { ComoUsarOMapa, FimDoMapa } from './janelas-do-mapa'
import type { MapaDesenhado, NivelDoMapa } from './mapas'
import { rotuloDaBusca, TodasAsParadas } from './todas-as-paradas'
import type { NivelAberto } from './vizinhas'

/** O mapa não cresce sem fim: em tela muito larga ele fica no meio do mar. */
const LARGURA_MAXIMA = 1440
/** Daqui para cima os botões da barra têm a palavra, e a busca divide a linha com os outros. */
const LARGO = 1000
const TABLET = 900
const ICONE: Record<Materia, LucideIcon> = {
  matematica: Blocks,
  financas: Coins,
  digitacao: Keyboard,
  empreendedorismo: Lightbulb,
  computacao: Monitor,
}
const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')

export interface BotaoDoMapa {
  nome: string
  icone: LucideIcon
  abrir: () => void
}

export interface PropsDoMapaDasBibliotecas {
  /** A faixa da BIBLIOTECA, que manda no desenho. As medidas são as da faixa da pessoa. */
  faixa: AgeBand
  materia: Materia
  nivel: NivelDoMapa
  /** O nome da biblioteca para quem aprende: "Oficina dos Quebra-Cabeças". */
  titulo: string
  desenho: MapaDesenhado
  /** O mar já pronto, quando o desenho tem o seu (`cena`). */
  cena?: string
  jogos: readonly ParadaDoJogo[]
  /** O último jogo aberto: o convite continua dele. */
  ultimo?: number | null
  voltar: { href: string; label: string }
  abrir: (jogo: number) => Ligacao
  niveis?: readonly NivelAberto[]
  /** A prova que vem depois do mapa. */
  final?: { nome: string; href: string; feito?: boolean } | null
  /** O endereço dos simulados desta biblioteca, quando ela tem algum. */
  avaliacoes?: string | null
  caderno?: { nome: 'Caderno' | 'Diário'; abrir: () => void } | null
  adulto?: (() => void) | null
  sons?: { ligados: boolean; mudar: () => void } | null
  /** O que Educação financeira tem a mais no Visionário e no Realizador. */
  extras?: readonly BotaoDoMapa[]
  /** O mapa terminou nesta visita. */
  terminou?: boolean
}

/** O mapa de uma biblioteca de atividades: o mesmo nas sete faixas. */
export function MapaDasBibliotecas({
  faixa,
  materia,
  nivel,
  titulo,
  desenho,
  cena,
  jogos,
  ultimo = null,
  voltar,
  abrir,
  niveis = [],
  final = null,
  avaliacoes = null,
  caderno = null,
  adulto = null,
  sons = null,
  extras = [],
  terminou = false,
}: PropsDoMapaDasBibliotecas) {
  const daTela = useFaixaVisual()
  const [caixa, largura] = useLargura()
  const lugares = useMemo(() => juntarMapa(desenho, jogos), [desenho, jogos])
  const paradas = useMemo(() => paradasDe(lugares), [lugares])
  const semEstrelas = paradas.some((p) => p.estrelas === null)
  const agora = semEstrelas ? null : paradaDeAgora(paradas, ultimo)
  const partes = partesDoMapa(faixa, materia)
  const parteDeAgora =
    agora && partes ? parteDoLugar(lugares.findIndex((l) => l.paradas.includes(agora))) : 0
  const [parteAberta, setParte] = useState<number | null>(null)
  const parte = parteAberta ?? parteDeAgora
  const [abertos, setAbertos] = useState<readonly number[]>([])
  const [emLista, setEmLista] = useState(false)
  const [pendentes, setPendentes] = useState(false)
  const [busca, setBusca] = useState('')
  const [comoUsar, setComoUsar] = useState(false)
  const festa = useFestaDoFim(terminou || (!semEstrelas && paradas.every(terminada)))

  const { nome: daMateria, cor, final: nomeDoFinal } = MATERIAS[materia]
  const realizador = faixa === 'realizador'
  const total = paradas.length * 3
  const estrelas = semEstrelas ? null : paradas.reduce((n, p) => n + (p.estrelas ?? 0), 0)
  const comecou = (estrelas ?? 0) > 0 || paradas.some((p) => p.rodada != null)
  const comFinais = realizador && materia === 'matematica'
  const conta = (
    <ContaDoMapa
      materia={daMateria}
      estrelas={estrelas}
      total={total}
      finais={
        comFinais ? { feitos: paradas.filter(terminada).length, total: paradas.length } : undefined
      }
    />
  )
  const placa = (nome: string) => (
    <Placa
      nome={nome}
      lugar={<LugarDoJogo materia={daMateria} nivel={NOME_DO_NIVEL[nivel]} />}
      cor={cor}
      icone={ICONE[materia]}
    />
  )
  const daParada = (parada: ParadaNoMapa) => abrir(parada.jogo)

  if (emLista)
    return (
      <TodasAsParadas
        faixa={faixa}
        placa={placa('Todas as paradas')}
        conta={conta}
        lugares={lugares}
        corDoLugar={(i) => (partes ? i - parteDoLugar(i) * LUGARES_POR_PARTE : i)}
        agora={agora?.numero ?? null}
        temas={materia === 'financas' && desde(faixa, 'visionario')}
        buscaInicial={busca}
        abrir={daParada}
        voltar={() => setEmLista(false)}
      />
    )

  const celular = largura < MAPA_DE_CELULAR
  const naTela: readonly LugarNoMapa[] = partes
    ? lugares.filter((_, i) => parteDoLugar(i) === parte)
    : lugares
  const alvo = semAcento(busca.trim())
  const apagada = (p: ParadaNoMapa, lugar: LugarNoMapa) =>
    (pendentes && terminada(p)) ||
    (!!alvo &&
      String(p.numero) !== alvo &&
      ![p.nome, p.serve, lugar.nome].some((t) => t && semAcento(t).includes(alvo)))
  const desenhados = naTela.map((lugar) => ({
    ...lugar,
    paradas: lugar.paradas.map((p) => ({ ...p, apagada: apagada(p, lugar) })),
  }))
  const fim: Fim | null =
    partes && parte === 0
      ? { tipo: 'parte', nome: partes[1] }
      : final && (faixa !== 'faisca' || materia === 'digitacao' || materia === 'empreendedorismo')
        ? { tipo: 'final', nome: final.nome || nomeDoFinal, feito: final.feito }
        : null
  const larguraDoMapa = Math.min(largura, LARGURA_MAXIMA)
  const montado = Number.isFinite(largura)
    ? montarMapa({
        banda: faixa,
        materia,
        largura: larguraDoMapa,
        lugares: desenhados,
        fim,
        agora: agora
          ? desenhados.some((l) => l.paradas.some((p) => p.numero === agora.numero))
            ? agora.numero
            : null
          : !semEstrelas && fim?.tipo === 'final' && !fim.feito
            ? 'fim'
            : null,
        abertos,
        cena,
        medidas: medidasDoMapa(faixa === 'faisca' ? faixa : (daTela ?? faixa)),
      })
    : null

  // Na hora da última ilha o convite é ela; com tudo pronto, jogar de novo.
  const aoFinal =
    !agora &&
    !semEstrelas &&
    final &&
    !final.feito &&
    (faixa !== 'faisca' || materia === 'digitacao' || materia === 'empreendedorismo')
  const primeira = paradas[0]
  const convidada =
    agora ?? (semEstrelas ? paradas.find((p) => p.jogo === ultimo) : null) ?? primeira
  const nomeDoConvite = aoFinal ? final.nome : (convidada?.nome ?? '')
  const comMundo = materia === 'computacao' && (faixa === 'inventor' || faixa === 'arquiteto')
  const acao = aoFinal
    ? 'Começar'
    : semEstrelas
      ? 'Jogar'
      : !comecou && comMundo
        ? `Começar, ${titulo}`
        : acaoDoConvite(faixa, agora, comecou)
  const destaque =
    faixa === 'faisca' && materia === 'matematica' && !semEstrelas && agora && comecou
  const feitas = paradas.filter(terminada).length
  const progresso = `${feitas} de ${paradas.length} paradas`
  const convite = destaque ? (
    <div className="kz-mapa-proxima">
      <div className="min-w-0 flex-1 basis-60">
        <p className="kz-secao">Próxima parada: {nomeDoConvite}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="img"
            aria-label={`${agora.estrelas ?? 0} de 3 estrelas nesta parada`}
            className="flex text-(--kz-amarelo)"
          >
            {[1, 2, 3].map((i) => (
              <Star key={i} fill={i <= (agora.estrelas ?? 0) ? 'currentColor' : 'none'} />
            ))}
          </span>
          <span className="kz-apoio">{progresso}</span>
        </div>
      </div>
      <ZappyOuvirButton
        textos={[`Próxima parada: ${nomeDoConvite}`, progresso, `${estrelas} de ${total} estrelas`]}
        compacto
      />
      <Botao {...daParada(agora)} papel="seguir" grande icone={Play}>
        {acao}
      </Botao>
    </div>
  ) : aoFinal ? (
    <Convite como={Link} href={final.href} acao={acao} nome={nomeDoConvite} />
  ) : convidada ? (
    <Convite {...daParada(convidada)} acao={acao} nome={nomeDoConvite} />
  ) : null

  // Poucas paradas, ou quem ainda não lê sozinho: o mapa basta.
  const comLista = materia !== 'computacao' && faixa !== 'faisca'
  const verTodas = comLista ? (
    <Botao
      key="todas"
      papel="outro"
      icone={celular && realizador ? Search : List}
      onClick={() => setEmLista(true)}
    >
      {celular && realizador ? 'Buscar e ver todas' : 'Todas as paradas'}
    </Botao>
  ) : null
  const abasDasPartes = partes ? (
    <Abas
      key="partes"
      rotulo="Partes do mapa"
      abas={partes.map((nome, i) => ({ id: String(i), nome }))}
      aberta={String(parte)}
      onAbrir={(id) => {
        setParte(Number(id))
        setAbertos([])
      }}
    />
  ) : null
  const aMais = [
    ...extras.map(({ nome, icone, abrir: abrirExtra }) => (
      <Botao key={nome} papel="outro" icone={icone} onClick={abrirExtra}>
        {nome}
      </Botao>
    )),
    ...(realizador
      ? [
          <Botao key="como-usar" papel="outro" icone={Compass} onClick={() => setComoUsar(true)}>
            Como usar
          </Botao>,
        ]
      : []),
  ]
  // Na barra, a palavra só cabe na tela larga; no celular eles descem para o alto do mar.
  const daBarra = [
    sons ? { nome: 'Sons', icone: sons.ligados ? Music : VolumeX, abrir: sons.mudar } : null,
    caderno ? { ...caderno, icone: caderno.nome === 'Diário' ? NotebookPen : BookOpen } : null,
  ].flatMap((botao) => {
    if (!botao) return []
    const ligado = botao.nome === 'Sons' ? sons?.ligados : undefined
    return largura < LARGO && !celular ? (
      <BotaoDeDesenho
        key={botao.nome}
        icone={botao.icone}
        rotulo={botao.nome}
        aria-pressed={ligado}
        onClick={botao.abrir}
      />
    ) : (
      <Botao
        key={botao.nome}
        papel="outro"
        icone={botao.icone}
        aria-pressed={ligado}
        onClick={botao.abrir}
      >
        {botao.nome}
      </Botao>
    )
  })
  const tablet = largura < TABLET
  const serve = realizador ? agora?.serve : undefined
  // Com um botão só, ele cabe na linha do convite; com mais, descem todos para a de baixo.
  const umaLinha = !tablet && !partes && !realizador && !aMais.length
  const aoLado = umaLinha ? (
    verTodas
  ) : tablet ? null : (
    <>
      {serve ? <p className="kz-alto-do-mapa__serve">{serve}</p> : null}
      {comLista ? null : aMais}
    </>
  )
  const comBusca = realizador && comLista && !celular
  const procurar = comBusca ? (
    <Procurar key="busca" rotulo={rotuloDaBusca(faixa)} valor={busca} onMudar={setBusca} />
  ) : null
  const soPendentes = comBusca ? (
    <Botao
      key="pendentes"
      papel="outro"
      icone={CircleDashed}
      aria-pressed={pendentes}
      onClick={() => setPendentes(!pendentes)}
    >
      {pendentes ? `Pendentes: ${paradas.filter((p) => !terminada(p)).length}` : 'Pendentes'}
    </Botao>
  ) : null
  const linhas = umaLinha
    ? []
    : !comBusca
      ? [
          [
            abasDasPartes,
            verTodas,
            ...(comLista || tablet ? aMais : []),
            ...(celular ? daBarra : []),
          ],
        ]
      : tablet
        ? partes
          ? [[abasDasPartes, soPendentes, verTodas], [procurar], aMais]
          : [[procurar], [soPendentes, verTodas, ...aMais]]
        : partes
          ? [
              [abasDasPartes, ...aMais],
              [procurar, soPendentes, verTodas],
            ]
          : [[procurar, soPendentes, verTodas, ...aMais]]

  return (
    <div ref={caixa} className="flex w-full min-w-0 flex-1 flex-col">
      <TelaDoMapa
        aria-label={titulo}
        materia={materia}
        className="w-full flex-1"
        barra={
          <BarraDoJogo
            rotulo="Este mapa"
            voltar={<Voltar como={Link} href={voltar.href} rotulo={voltar.label} />}
            placa={placa(destaque ? daMateria : titulo)}
            rodadas={
              destaque ? (
                <>
                  <span className="sm:hidden kz-apoio">{daMateria}</span>
                  <span className="kz-so-leitor">{conta}</span>
                </>
              ) : (
                conta
              )
            }
          >
            {celular ? null : daBarra}
            {adulto ? <ParaOAdulto registro={realizador} onClick={adulto} /> : null}
            <ZappyOuvirButton textos={[titulo, `${acao}: ${nomeDoConvite}`]} compacto />
          </BarraDoJogo>
        }
        convite={convite}
        aoLado={aoLado}
        niveis={
          niveis.length > 1 ? (
            <NiveisDoMapa compactos={celular && faixa !== 'faisca'} opcoes={niveis} atual={nivel} />
          ) : null
        }
        linhas={linhas}
        pe={
          avaliacoes ? (
            <Botao como={Link} papel="outro" icone={ClipboardList} href={avaliacoes}>
              Simulados
            </Botao>
          ) : null
        }
      >
        {montado ? (
          <MapaDaBiblioteca
            montado={montado}
            materia={materia}
            lugares={desenhados}
            fim={fim}
            abrir={(parada) => daParada(parada as ParadaNoMapa)}
            abrirLugar={(i) => ({ onClick: () => setAbertos([...abertos, i]) })}
            abrirFim={() =>
              fim?.tipo === 'parte'
                ? {
                    onClick: () => {
                      setParte(1)
                      setAbertos([])
                    },
                  }
                : { como: Link, href: final?.href ?? '' }
            }
            zappy={<Zappy pose="happy" />}
          />
        ) : null}
        {faixa === 'faisca' ? <NomesDasIlhas lugares={desenhados} /> : null}
        {semEstrelas ? (
          <p role="status" className="kz-apoio kz-mapa__aviso">
            As estrelas não vieram agora. Elas continuam guardadas.
          </p>
        ) : null}
      </TelaDoMapa>
      {comoUsar ? <ComoUsarOMapa onFechar={() => setComoUsar(false)} /> : null}
      {festa.aberta ? (
        <FimDoMapa
          faixa={faixa}
          onde={`${daMateria}, ${NOME_DO_NIVEL[nivel]}`}
          paradas={paradas.length}
          finais={comFinais}
          voltar={voltar}
          onFechar={festa.fechar}
        />
      ) : null}
    </div>
  )
}

/** A festa é de quem acabou de terminar: quem já chega com tudo pronto vai direto ao mapa. */
function useFestaDoFim(pronto: boolean) {
  const antes = useRef(pronto)
  const [aberta, abrir] = useState(false)
  useEffect(() => {
    if (pronto && !antes.current) abrir(true)
    antes.current = pronto
  }, [pronto])
  return { aberta, fechar: () => abrir(false) }
}

const PONTOS = { basico: 1, intermediario: 2, avancado: 3 } as const

function NiveisDoMapa({
  compactos,
  opcoes,
  atual,
}: Readonly<{
  compactos: boolean
  opcoes: readonly NivelAberto[]
  atual: NivelDoMapa
}>) {
  const router = useRouter()
  const [aberto, abrir] = useState(false)
  function escolher(id: NivelDoMapa) {
    abrir(false)
    const destino = opcoes.find((n) => n.id === id)?.href
    if (destino && id !== atual) router.push(destino)
  }
  if (!compactos)
    return (
      <div className="kz-filtro">
        <Abas rotulo="Nível" abas={opcoes} aberta={atual} onAbrir={escolher} />
      </div>
    )
  const titulo = 'Escolha o nível'
  return (
    <>
      <Botao
        papel="outro"
        cheio
        icone={ChevronDown}
        iconeNoFim
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={() => abrir(true)}
      >
        Nível: {NOME_DO_NIVEL[atual]}
      </Botao>
      {aberto ? (
        <Janela
          titulo={titulo}
          ouvir={[titulo, ...opcoes.map((n) => n.nome)]}
          onFechar={() => abrir(false)}
        >
          <ul className="kz-niveis-do-mapa">
            {opcoes.map(({ id, nome }) => (
              <li key={id}>
                <Botao cheio papel="outro" aria-pressed={atual === id} onClick={() => escolher(id)}>
                  <span aria-hidden className="kz-niveis-do-mapa__pontos">
                    {[1, 2, 3].slice(0, PONTOS[id]).map((i) => (
                      <i key={i} />
                    ))}
                  </span>
                  <b>{nome}</b>
                  {atual === id ? <Check aria-hidden strokeWidth={3} /> : null}
                </Botao>
              </li>
            ))}
          </ul>
        </Janela>
      ) : null}
    </>
  )
}
