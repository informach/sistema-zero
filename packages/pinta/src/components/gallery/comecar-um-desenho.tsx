import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Balao,
  Campo,
  desde,
  EscolhaCurta,
  Escolhas,
  Foto,
  Linha,
  Lista,
  MaisEMenos,
  type OpcaoDaEscolha,
  Pergunta,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Dizer, JanelaDePasso, JanelaDoNome } from '@sistemazero/ui/kids/galeria'
import {
  Check,
  Copy,
  Grid3x3,
  Image as ImageIcon,
  Map as MapIcon,
  Pencil,
  Play,
  Puzzle,
  SlidersHorizontal,
  User,
} from 'lucide-react'
import { type JSX, type ReactNode, useState } from 'react'
import { COPY } from '../../core/copy'
import { DRAWING_TITLE_MAX, drawingTitle } from '../../core/freeName'
import {
  type AnyTilesetAsset,
  assetStyle,
  PINTA_LIMITS,
  type PintaAssetStyle,
} from '../../core/project'
import { uniqueName } from '../../state/importPlan'
import { REGION_WORLD_START } from '../../tiles/regionMap'
import { type DesenhoNovo, figuraDoNovo } from './criar-um-desenho'
import { customSizeSpecFor, parseCustomInt } from './customSize'
import {
  type DesenhoPronto,
  PRONTOS_DA_FAISCA,
  PRONTOS_DO_CATALOGO,
  PRONTOS_DO_EXPLORADOR,
} from './desenhos-prontos'
import { arteDoPinta, FiguraDoPronto, Folha } from './figuras'
import { FotoDoDesenho } from './miniatura'
import { nomeArrumado, nomeQueFalta } from './nomes'
import {
  folhaDaFaisca,
  type Medida,
  medidaDasFormas,
  type Papel,
  passoDaMedida,
  tamanhosDe,
  tipoDoDesenho,
} from './o-que-desenhar'

type Passo = 'oque' | 'jeito' | 'pecas' | 'tamanho' | 'medida' | 'prontos'

/** Por onde a janela abre. O papel e o jeito que já vêm escolhidos não são perguntados. */
export interface ComecoDoDesenho {
  passo: 'oque' | 'jeito' | 'pecas' | 'tamanho' | 'prontos'
  papel?: Papel
  estilo?: PintaAssetStyle
}

const PAPEIS = ['personagem', 'lugar', 'pecas', 'fase'] as const
const ICONE_DO_PAPEL = { personagem: User, lugar: ImageIcon, pecas: Puzzle, fase: MapIcon } as const
const ARTE_DO_PAPEL = {
  personagem: 'd-gatoheroi',
  lugar: 'd-castelo',
  pecas: 'd-fase',
  fase: 'd-fase',
} as const
const DA_CRIANCA: Readonly<Record<Papel, readonly [nome: string, frase: string]>> = {
  personagem: ['Um personagem', 'Ele anda e pula no seu jogo'],
  lugar: ['Um lugar', 'O fundo que fica atrás de tudo'],
  pecas: ['Peças do chão', 'Quadradinhos de grama, pedra e água'],
  fase: ['Uma fase', 'O caminho do seu jogo, com as suas peças'],
}
const DO_JOVEM: Readonly<Record<Papel, readonly [nome: string, frase: string]>> = {
  personagem: ['Personagem', 'Um herói, bicho ou item, com animações de andar, pular e mais.'],
  lugar: ['Cenário de fundo', 'A imagem grande que fica atrás do seu jogo.'],
  pecas: [
    'Peças do cenário',
    'Chão, parede e decoração. Desenhe várias e depois monte o mapa com elas.',
  ],
  fase: ['Mapa', 'Monte uma fase inteira com um conjunto de peças.'],
}
const QUE_TAMANHO: Readonly<Record<Papel, string>> = {
  personagem: 'Que tamanho ele vai ter?',
  lugar: 'Que tamanho ele vai ter?',
  pecas: 'Que tamanho cada peça vai ter?',
  fase: 'Que tamanho a fase vai ter?',
}
/** Os mapas que só existem no armazenamento da oficina. */
const MUNDOS = [
  {
    id: 'mundo',
    nome: COPY.newAsset.world,
    frase: `Começa com ${COPY.scene.dynamicPecas(REGION_WORLD_START.cols, REGION_WORLD_START.rows)}.`,
  },
  { id: 'isometric', nome: 'Mapa isométrico', frase: 'Monte o cenário com casas em losango.' },
  { id: 'hexagonal', nome: 'Mapa hexagonal', frase: 'Monte o cenário com casas de seis lados.' },
] as const

export interface PropsDeComecarUmDesenho {
  faixa: AgeBand
  comeco: ComecoDoDesenho
  /** O jogo do plano que pediu o desenho. */
  jogo: string | null
  /** Os conjuntos de peças que a fase pode usar. */
  conjuntos: readonly AnyTilesetAsset[]
  /** O jeito do último desenho. */
  ultimoEstilo: PintaAssetStyle
  /** Os mapas da oficina que este armazenamento guarda. */
  mundos: 'nenhum' | 'gigante' | 'todos'
  /** A folha que o responsável escolheu para a Faísca. */
  folha: { width: number; height: number } | undefined
  /** Os nomes em uso, como aparecem na galeria. */
  nomesNaTela: ReadonlySet<string>
  aoCriar: (novo: DesenhoNovo, nome: string) => void
  onFechar: () => void
}

/**
 * Começar um desenho, uma pergunta por janela. Na Faísca é só o que desenhar, ou o modelo, que nasce
 * com o nome dele. No Explorador vem o que, depois o jeito, e o tamanho só quando ele muda alguma
 * coisa. Do Construtor em diante são quatro passos, com o jeito antes.
 */
export function ComecarUmDesenho({
  faixa,
  comeco,
  jogo,
  conjuntos,
  ultimoEstilo,
  mundos,
  folha,
  nomesNaTela,
  aoCriar,
  onFechar,
}: PropsDeComecarUmDesenho): JSX.Element {
  const faisca = faixa === 'faisca'
  const jovem = desde(faixa, 'construtor')
  const comDesenho = !desde(faixa, 'arquiteto')
  const [passos, setPassos] = useState<readonly Passo[]>([comeco.passo])
  const [papel, setPapel] = useState<Papel>(comeco.papel ?? 'personagem')
  const [jeito, setJeito] = useState<PintaAssetStyle | 'pronto'>(
    comeco.estilo ?? (jovem ? ultimoEstilo : 'vector'),
  )
  const estilo = jeito === 'pronto' ? ultimoEstilo : jeito
  const [conjunto, setConjunto] = useState<string | null>(null)
  /** A posição na lista de tamanhos, um dos mapas da oficina ou `minha`. */
  const [qual, setQual] = useState('1')
  const [minha, setMinha] = useState<Readonly<Record<'largura' | 'altura', string>> | null>(null)
  const [pronto, setPronto] = useState<string | null>(null)
  // O pedido do jogo já diz o papel e o jeito: sem tamanho para escolher, começa pelo nome.
  const [novo, setNovo] = useState<DesenhoNovo | null>(() => {
    if (comeco.passo !== 'tamanho') return null
    const pedido = tipoDoDesenho(papel, estilo)
    return tamanhosDe(pedido, jovem).length
      ? null
      : { tipo: 'branco', kind: pedido, medida: medidaDasFormas(papel), pecas: '' }
  })

  const passo = passos[passos.length - 1] as Passo
  const ir = (proximo: Passo) => setPassos((antes) => [...antes, proximo])
  const voltar = () => setPassos((antes) => antes.slice(0, -1))
  const aoVoltar = passos.length > 1 ? voltar : undefined
  /** Do Construtor em diante. Com o papel do pedido do jogo é um passo a menos. */
  const total = comeco.papel ? 3 : 4
  const ordem = (qualPasso: number): readonly [number, number] | undefined =>
    jovem ? [qualPasso > 1 && comeco.papel ? qualPasso - 1 : qualPasso, total] : undefined
  const doJogo = jogo && jovem ? <p className="kz-apoio">{`Desenho para o jogo: ${jogo}`}</p> : null

  const kind = tipoDoDesenho(papel, estilo)
  const tamanhos = tamanhosDe(kind, jovem)
  const limites = customSizeSpecFor(kind)
  const doEstilo = conjuntos.find((peca) => assetStyle(peca.kind) === estilo) ?? conjuntos[0]
  const pecas = conjuntos.find(({ id }) => id === conjunto)?.id ?? doEstilo?.id ?? ''
  const marcado = tamanhos[Number(qual)] ?? tamanhos[1] ?? tamanhos[0]
  const lado = (valor: string | undefined) =>
    limites ? parseCustomInt(valor ?? '', limites.min, limites.max) : null
  const largura = lado(minha?.largura)
  const altura = lado(minha?.altura)
  const daMinha: Medida | null = largura && altura ? { largura, altura } : null
  const mundo = papel === 'fase' ? MUNDOS.find(({ id }) => id === qual) : undefined
  const medida = qual === 'minha' ? daMinha : (marcado ?? null)
  const comecarAMedir = () => {
    if (!minha)
      setMinha({
        largura: String(marcado?.largura ?? limites?.min ?? ''),
        altura: String(marcado?.altura ?? limites?.min ?? ''),
      })
  }

  const nomear = (escolhido: Medida) => setNovo({ tipo: 'branco', kind, medida: escolhido, pecas })
  const depoisDoTamanho = () => {
    if (mundo)
      setNovo({
        tipo: 'mundo',
        pecas,
        ...(mundo.id === 'mundo' ? {} : { projecao: mundo.id }),
      })
    else if (medida) nomear(medida)
  }

  if (novo) {
    const doPronto = novo.tipo === 'pronto' ? novo.pronto : null
    const tema = doPronto?.papel ?? papel
    return (
      <JanelaDoNome
        ferramenta="pinta"
        comSugestoes={!jovem}
        titulo={jovem ? COPY.newAsset.nameTitle : 'Que nome vai ter?'}
        figura={jovem ? undefined : figuraDoNovo(novo)}
        tema={tema}
        primeiros={
          jovem
            ? doPronto
              ? [uniqueName(doPronto.arquivo, nomesNaTela)]
              : comeco.papel
                ? [uniqueName(NOME_DO_PEDIDO[papel], nomesNaTela)]
                : undefined
            : doPronto
              ? [doPronto.nome]
              : undefined
        }
        usados={nomesNaTela}
        ajuda={jovem ? COPY.newAsset.nameHelp : undefined}
        passo={doPronto ? undefined : ordem(4)}
        max={jovem ? PINTA_LIMITS.maxNameChars : DRAWING_TITLE_MAX}
        arrumar={jovem ? nomeArrumado : undefined}
        conferir={jovem ? nomeQueFalta : undefined}
        botao={COPY.newAsset.createButton}
        icone={jovem ? Check : Pencil}
        aoVoltar={passo === 'tamanho' && !tamanhos.length ? undefined : () => setNovo(null)}
        onFechar={onFechar}
        onGuardar={(nome) => aoCriar(novo, nome)}
      />
    )
  }

  if (passo === 'prontos') {
    // Do pedido do jogo ou da pergunta de antes, só os do papel que a pessoa quer.
    const soDele = comeco.papel ?? (!jovem && passos.includes('jeito') ? papel : undefined)
    const serve = (algum: DesenhoPronto) => !soDele || algum.papel === soDele
    const grupos = (
      faisca
        ? [{ nome: '', prontos: PRONTOS_DA_FAISCA }]
        : jovem
          ? [{ nome: '', prontos: PRONTOS_DO_CATALOGO }]
          : PRONTOS_DO_EXPLORADOR
    )
      .map((grupo) => ({ ...grupo, prontos: grupo.prontos.filter(serve) }))
      .filter((grupo) => grupo.prontos.length > 0)
    const todos = grupos.flatMap(({ prontos }) => prontos)
    const escolhido = todos.find(({ id }) => id === pronto) ?? todos[0]
    const titulo = faisca
      ? 'Começar de um modelo'
      : jovem
        ? COPY.templates.stepTitle
        : 'Qual você quer mudar?'
    const convite = 'Escolha um desenho pronto. Depois você muda uma coisa!'
    const opcoes = (prontos: readonly DesenhoPronto[], rotulo: string, colunas: 2 | 3 | 4 | 5) => (
      <Escolhas
        rotulo={rotulo}
        opcoes={prontos.map((algum) => ({
          id: algum.id,
          texto: algum.nome,
          frase: algum.frase,
          foto: <Foto src={null} figura={<FiguraDoPronto pronto={algum} />} />,
        }))}
        escolhidas={escolhido ? [escolhido.id] : []}
        onEscolher={setPronto}
        colunas={colunas}
      />
    )
    return (
      <JanelaDePasso
        titulo={titulo}
        frases={todos.flatMap(({ nome, frase }) => [`${nome}.`, frase])}
        botao={faisca ? 'Começar' : 'Usar este'}
        icone={Play}
        desligado={!escolhido}
        aoContinuar={() => {
          if (!escolhido) return
          const doPronto: DesenhoNovo = { tipo: 'pronto', pronto: escolhido }
          if (faisca) aoCriar(doPronto, escolhido.nome)
          else setNovo(doPronto)
        }}
        aoVoltar={aoVoltar}
        onFechar={onFechar}
      >
        {doJogo}
        {faisca ? (
          <Balao
            quem={<ZappyDaCasa jeito="happy" />}
            ouvir={<Dizer frases={[convite]} rotulo="Ouvir o Zappy" />}
          >
            {convite}
          </Balao>
        ) : null}
        {grupos.length > 1 ? (
          <div className="pin-grupos-de-prontos">
            {grupos.map((grupo) => (
              <Pergunta key={grupo.nome} titulo={grupo.nome}>
                {opcoes(grupo.prontos, grupo.nome, grupo.prontos.length > 2 ? 4 : 2)}
              </Pergunta>
            ))}
          </div>
        ) : (
          opcoes(todos, titulo, jovem && todos.length > 4 ? 5 : 4)
        )}
      </JanelaDePasso>
    )
  }

  if (passo === 'medida' && limites) {
    const anda = passoDaMedida(kind)
    const valores = {
      largura: largura ?? limites.min,
      altura: altura ?? limites.min,
    }
    return (
      <JanelaDePasso
        titulo="Escolha o tamanho"
        frases={[papel === 'fase' ? 'Conte em peças.' : 'Conte em quadradinhos.']}
        dica={papel === 'fase' ? 'Conte em peças.' : 'Conte em quadradinhos.'}
        botao="Usar este tamanho"
        icone={Check}
        larga={false}
        aoContinuar={() => {
          setMinha({ largura: String(valores.largura), altura: String(valores.altura) })
          setQual('minha')
          voltar()
        }}
        aoVoltar={voltar}
        onFechar={onFechar}
      >
        <Foto src={null} figura={<Folha papel={papel} {...valores} />} />
        {(['largura', 'altura'] as const).map((qualLado) => (
          <MaisEMenos
            key={qualLado}
            rotulo={qualLado === 'largura' ? 'Largura' : 'Altura'}
            valor={valores[qualLado]}
            min={limites.min}
            max={limites.max}
            passo={anda}
            onMudar={(valor) =>
              setMinha({
                largura: String(valores.largura),
                altura: String(valores.altura),
                [qualLado]: String(valor),
              })
            }
          />
        ))}
      </JanelaDePasso>
    )
  }

  if (passo === 'pecas') {
    const titulo = 'Quais peças a fase vai usar?'
    if (!conjuntos.length)
      return (
        <JanelaDePasso
          titulo={titulo}
          frases={[SEM_PECAS]}
          botao="Fazer as peças"
          icone={Puzzle}
          larga={false}
          aoContinuar={() => {
            setPapel('pecas')
            ir('jeito')
          }}
          aoVoltar={aoVoltar}
          onFechar={onFechar}
        >
          <p>{SEM_PECAS}</p>
        </JanelaDePasso>
      )
    return (
      <JanelaDePasso
        titulo={titulo}
        aoContinuar={() => ir('tamanho')}
        aoVoltar={aoVoltar}
        onFechar={onFechar}
      >
        <EscolherPecas
          rotulo={titulo}
          conjuntos={conjuntos}
          escolhido={pecas}
          crianca
          onEscolher={setConjunto}
        />
      </JanelaDePasso>
    )
  }

  if (passo === 'tamanho') {
    const maior = Math.max(...tamanhos.map((t) => Math.max(t.largura, t.altura)))
    const conta = (t: Medida) =>
      jovem
        ? `${t.largura} × ${t.altura}`
        : t.largura === t.altura
          ? `${t.largura} quadradinhos`
          : `${t.largura} por ${t.altura}${papel === 'fase' ? ' peças' : ''}`
    const meu = jovem ? COPY.newAsset.customSize.card : 'Do meu tamanho'
    const campos =
      jovem && limites && qual === 'minha' ? (
        <div className="kz-perguntas">
          {(['largura', 'altura'] as const).map((qualLado, i) => {
            const { cols, height, rangeError, rows, width } = COPY.newAsset.customSize
            const rotulo = papel === 'fase' ? [cols, rows][i] : [width, height][i]
            const valor = qualLado === 'largura' ? largura : altura
            return (
              <Campo
                key={qualLado}
                rotulo={rotulo}
                inputMode="numeric"
                autoComplete="off"
                name={`pinta-${qualLado}`}
                value={minha?.[qualLado] ?? ''}
                erro={
                  valor === null ? rangeError(rotulo ?? '', limites.min, limites.max) : undefined
                }
                onChange={(evento) =>
                  setMinha((antes) => ({
                    largura: antes?.largura ?? '',
                    altura: antes?.altura ?? '',
                    [qualLado]: evento.target.value,
                  }))
                }
              />
            )
          })}
        </div>
      ) : null
    if (jovem && papel === 'fase') {
      const lista = [
        ...tamanhos.map((t, i) => ({ id: String(i), nome: `${t.nome}, ${conta(t)}` })),
        ...MUNDOS.slice(0, mundos === 'todos' ? 3 : mundos === 'gigante' ? 1 : 0),
        { id: 'minha', nome: meu, icone: SlidersHorizontal },
      ]
      return (
        <JanelaDePasso
          titulo={conjuntos.length ? COPY.newAsset.chooseTilesetTitle : COPY.newAsset.sizeTitle}
          passo={ordem(3)}
          desligado={!pecas || (!mundo && !medida)}
          dica={conjuntos.length ? undefined : COPY.newAsset.needTileset}
          aoContinuar={depoisDoTamanho}
          aoVoltar={aoVoltar}
          onFechar={onFechar}
        >
          {doJogo}
          <EscolherPecas
            rotulo={COPY.newAsset.chooseTilesetTitle}
            conjuntos={conjuntos}
            escolhido={pecas}
            onEscolher={setConjunto}
          />
          <EscolhaCurta
            titulo="Que tamanho o mapa vai ter?"
            opcoes={lista}
            escolhida={qual}
            onEscolher={(id) => {
              if (id === 'minha') comecarAMedir()
              setQual(id)
            }}
          >
            {mundo ? <p className="kz-apoio">{mundo.frase}</p> : null}
          </EscolhaCurta>
          {campos}
        </JanelaDePasso>
      )
    }
    const titulo = jovem ? COPY.newAsset.sizeTitle : QUE_TAMANHO[papel]
    const dela = papel === 'pecas' || papel === 'fase'
    return (
      <JanelaDePasso
        titulo={titulo}
        frases={jovem ? [] : tamanhos.map((t) => `${t.nome}, ${conta(t)}.`)}
        passo={ordem(3)}
        dica={
          jovem
            ? undefined
            : dela
              ? 'A Média é a melhor para começar.'
              : 'O Médio é o melhor para começar.'
        }
        desligado={!medida}
        aoContinuar={depoisDoTamanho}
        aoVoltar={aoVoltar}
        onFechar={onFechar}
      >
        {doJogo}
        <Escolhas
          rotulo={titulo}
          opcoes={tamanhos.map((t, i) => ({
            id: String(i),
            texto: t.nome,
            frase: conta(t),
            foto: (
              <Foto
                src={null}
                figura={
                  <Folha
                    papel={papel}
                    largura={t.largura}
                    altura={t.altura}
                    maior={t.largura === t.altura ? undefined : maior}
                  />
                }
              />
            ),
          }))}
          escolhidas={marcado && qual !== 'minha' ? [String(tamanhos.indexOf(marcado))] : []}
          onEscolher={setQual}
          colunas={tamanhos.length > 3 ? 4 : 3}
        />
        {limites ? (
          <Lista>
            <Linha
              como="button"
              icone={SlidersHorizontal}
              cor="cinza"
              nome={meu}
              frase={
                qual === 'minha' && daMinha
                  ? `Está em ${daMinha.largura} por ${daMinha.altura}`
                  : jovem
                    ? COPY.newAsset.customSize.cardDetail
                    : 'Você escolhe a largura e a altura'
              }
              onClick={() => {
                comecarAMedir()
                if (jovem) setQual('minha')
                else ir('medida')
              }}
            />
          </Lista>
        ) : null}
        {campos}
      </JanelaDePasso>
    )
  }

  if (passo === 'jeito') {
    const opcoes = (
      jovem
        ? [
            { id: 'pixel', ...COPY.styles.pixel, icone: Grid3x3, arte: 'd-heroi' },
            { id: 'vector', ...COPY.styles.vector, icone: Pencil, arte: 'd-gato' },
            { id: 'pronto', ...COPY.templates.styleCard, icone: Copy, arte: 'd-monstro' },
          ]
        : [
            {
              id: 'vector',
              title: 'Com formas',
              description: 'Círculos, linhas e pincel. Dá para mexer cada parte.',
              icone: Pencil,
              arte: 'd-gato',
            },
            {
              id: 'pixel',
              title: 'Com quadradinhos',
              description: 'Você pinta um quadradinho por vez.',
              icone: Grid3x3,
              arte: 'd-heroi',
            },
            {
              id: 'pronto',
              title: 'Mudar um pronto',
              description: 'Já vem desenhado. Troque cores e partes.',
              icone: Copy,
              arte: 'd-monstro',
            },
          ]
    ) satisfies readonly {
      id: PintaAssetStyle | 'pronto'
      title: string
      description: string
      icone: typeof Copy
      arte: string
    }[]
    return (
      <JanelaDePasso
        titulo={COPY.newAsset.styleTitle}
        frases={opcoes.flatMap(({ title, description }) => [`${title}.`, description])}
        passo={ordem(1)}
        dica={jovem ? undefined : 'Na dúvida, comece com formas.'}
        aoContinuar={() => {
          if (jeito === 'pronto') return ir('prontos')
          // Cada jeito tem a lista de tamanhos dele: volta para o do meio.
          setQual('1')
          if (jovem) ir(comeco.papel ? 'tamanho' : 'oque')
          else if (tamanhos.length) ir('tamanho')
          else nomear(medidaDasFormas(papel))
        }}
        aoVoltar={aoVoltar}
        onFechar={onFechar}
      >
        {doJogo}
        <Escolhas<PintaAssetStyle | 'pronto'>
          rotulo={COPY.newAsset.styleTitle}
          opcoes={opcoes.map(({ id, title, description, icone, arte }) => ({
            id,
            texto: title,
            frase: description,
            ...(comDesenho
              ? { foto: <Foto src={arteDoPinta(arte)} /> }
              : { figura: { icone, cor: 'roxo' as const } }),
          }))}
          escolhidas={[jeito]}
          onEscolher={setJeito}
          emLinha={!comDesenho}
        />
      </JanelaDePasso>
    )
  }

  const textos = jovem ? DO_JOVEM : DA_CRIANCA
  const semPecas = conjuntos.length === 0
  const titulo = faisca
    ? 'O que você vai desenhar?'
    : jovem
      ? COPY.newAsset.title
      : 'O que você quer desenhar?'
  const opcoes = (faisca ? PAPEIS.slice(0, 2) : PAPEIS).map((algum) => {
    const [texto, frase] = faisca
      ? [algum === 'lugar' ? 'Cenário' : 'Personagem', undefined]
      : textos[algum]
    const fechada = algum === 'fase' && semPecas
    return {
      id: algum,
      texto,
      frase: fechada ? (jovem ? COPY.newAsset.needTileset : SEM_PECAS.slice(0, -1)) : frase,
      desligada: fechada,
      ...(comDesenho
        ? {
            foto: (
              <Foto
                src={arteDoPinta(
                  faisca && algum === 'personagem' ? 'd-gato' : ARTE_DO_PAPEL[algum],
                )}
              />
            ),
          }
        : { figura: { icone: ICONE_DO_PAPEL[algum], cor: 'roxo' as const } }),
    } satisfies OpcaoDaEscolha<Papel>
  })
  return (
    <JanelaDePasso
      titulo={titulo}
      frases={opcoes.flatMap(({ texto, frase }) => [`${texto}.`, frase])}
      passo={ordem(2)}
      botao={faisca ? 'Começar' : undefined}
      icone={faisca ? Play : undefined}
      larga={!faisca}
      aoContinuar={() => {
        setQual('1')
        if (faisca) {
          const lugar = papel === 'lugar'
          aoCriar(
            {
              tipo: 'branco',
              kind: tipoDoDesenho(papel, 'vector'),
              medida: lugar ? folhaDaFaisca(folha) : medidaDasFormas(papel),
              pecas: '',
            },
            lugar ? 'Meu cenário' : 'Meu personagem',
          )
        } else if (jovem) ir('tamanho')
        else ir(papel === 'fase' ? 'pecas' : 'jeito')
      }}
      aoVoltar={aoVoltar}
      onFechar={onFechar}
    >
      <Escolhas<Papel>
        rotulo={titulo}
        opcoes={opcoes}
        escolhidas={[papel]}
        onEscolher={setPapel}
        colunas={faisca ? 2 : 4}
        emLinha={!comDesenho}
      />
    </JanelaDePasso>
  )
}

const SEM_PECAS = 'Primeiro, faça as suas peças do chão.'
/** O nome sugerido no pedido do jogo, do Construtor em diante. */
const NOME_DO_PEDIDO: Readonly<Record<Papel, string>> = {
  personagem: 'heroi',
  lugar: 'cenario',
  pecas: 'pecas',
  fase: 'mapa',
}

/** Os conjuntos de peças, com o desenho deles: é por eles que se escolhe. */
function EscolherPecas({
  rotulo,
  conjuntos,
  escolhido,
  crianca = false,
  onEscolher,
}: {
  rotulo: string
  conjuntos: readonly AnyTilesetAsset[]
  escolhido: string
  crianca?: boolean
  onEscolher: (id: string) => void
}): ReactNode {
  if (!conjuntos.length) return null
  return (
    <Escolhas
      rotulo={rotulo}
      opcoes={conjuntos.map((peca) => ({
        id: peca.id,
        texto: crianca ? drawingTitle(peca) : peca.name,
        frase: COPY.newAsset.tilesetPieces(peca.tiles.length),
        foto: <Foto src={null} figura={<FotoDoDesenho asset={peca} />} />,
      }))}
      escolhidas={[escolhido]}
      onEscolher={onEscolher}
      colunas={conjuntos.length > 3 ? 4 : 3}
    />
  )
}
