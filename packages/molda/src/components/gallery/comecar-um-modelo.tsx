import type { AgeBand } from '@sistemazero/core/age-bands'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import {
  Balao,
  Botao,
  desde,
  Escolhas,
  EscolhasPorNivel,
  Foto,
  Linha,
  Lista,
  type OpcaoDaEscolha,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Dizer, JanelaDePasso, JanelaDoNome } from '@sistemazero/ui/kids/galeria'
import { Box, Check, ChevronDown, Cloud, Copy, Grid3x3, Play } from 'lucide-react'
import { type JSX, useMemo, useState } from 'react'
import { COPY } from '../../core/copy'
import {
  MOLDA_LIMITS,
  NEW_MODEL_TEXELS_PER_UNIT,
  type TexelsPerUnit,
  type TextureSize,
} from '../../core/limits'
import type { MoldaAssetKind } from '../../core/model'
import { normalizeAssetName, uniqueAssetName } from '../../core/names'
import { findTemplate } from '../../templates/catalog'
import { type CriacaoNova, figuraDaNova } from './criar-um-modelo'
import { ArteDoMolda, arteDoMolda, CeuPintado, Folha, Tijolos } from './figuras'
import { CEUS, type CeuPronto, FOLHAS, MODELOS_PRONTOS, type ModeloPronto } from './modelos-prontos'
import { nomeArrumado, nomeQueFalta } from './nomes'
import { IsoModelThumb } from './thumbs'

export type PassoDeComecar = 'oque' | 'prontos'
type Passo = PassoDeComecar | 'tamanho' | 'ceu' | 'detalhe'
type OQue = MoldaAssetKind | 'pronto'

/** A figura do modelo pronto. Fora das faixas não há a pasta de desenhos: é a miniatura dele. */
function FiguraDoPronto({ pronto }: { pronto: ModeloPronto }): JSX.Element {
  const temDesenhos = useCreatorPresentation() !== null
  const modelo = useMemo(
    () => (temDesenhos ? null : findTemplate(pronto.id)?.build()),
    [temDesenhos, pronto.id],
  )
  return modelo ? (
    <span className="mld-na-mesa">
      <IsoModelThumb model={modelo} label="" />
    </span>
  ) : (
    <ArteDoMolda nome={pronto.arte} />
  )
}

/**
 * Começar uma criação do Molda, uma pergunta por janela. Na Faísca só há o modelo pronto, que nasce
 * com o nome dele; até o Explorador as palavras são "pintura" e "do meu jeito"; do Construtor em
 * diante o modelo abre na hora, e a textura e o céu mostram em que passo estão.
 */
export function ComecarUmModelo({
  faixa,
  inicio,
  nomesNaTela,
  arquivos,
  aoCriar,
  onFechar,
}: {
  faixa: AgeBand
  inicio: PassoDeComecar
  /** Os nomes em uso, como aparecem na galeria. */
  nomesNaTela: ReadonlySet<string>
  /** Os nomes guardados: o que nasce sugerido já vem livre. */
  arquivos: ReadonlySet<string>
  aoCriar: (nova: CriacaoNova, nome: string) => void
  onFechar: () => void
}): JSX.Element {
  const faisca = faixa === 'faisca'
  const jovem = desde(faixa, 'construtor')
  const [passo, setPasso] = useState<Passo>(inicio)
  const [oque, setOQue] = useState<OQue>('model')
  const [lado, setLado] = useState<TextureSize>(32)
  const [ceu, setCeu] = useState<CeuPronto>(CEUS[0] as CeuPronto)
  const [detalhe, setDetalhe] = useState<TexelsPerUnit>(NEW_MODEL_TEXELS_PER_UNIT)
  const [pronto, setPronto] = useState<ModeloPronto>(
    () => MODELOS_PRONTOS.find(({ id }) => id === (jovem ? 'carro' : 'personagem')) as ModeloPronto,
  )
  const [nova, setNova] = useState<CriacaoNova | null>(null)
  const voltar = inicio === 'oque' ? () => setPasso('oque') : undefined
  const livre = (nome: string) =>
    uniqueAssetName(normalizeAssetName(nome) ?? 'meu-modelo', arquivos) ?? nome

  if (nova)
    return (
      <JanelaDoNome
        ferramenta="molda"
        comSugestoes={!jovem}
        titulo={jovem ? 'Qual o nome?' : 'Que nome vai ter?'}
        figura={jovem ? undefined : figuraDaNova(nova)}
        tema={nova.tipo === 'pintura' ? 'pintura' : nova.tipo === 'ceu' ? 'ceu' : 'modelo'}
        primeiros={
          nova.tipo !== 'pronto'
            ? undefined
            : [jovem ? livre(findTemplate(nova.pronto.id)?.suggestedName ?? '') : nova.pronto.nome]
        }
        usados={nomesNaTela}
        ajuda={
          jovem
            ? 'Use letras minúsculas e traços. Esse nome aparece nos blocos do Estúdio.'
            : undefined
        }
        passo={jovem && nova.tipo !== 'modelo' && nova.tipo !== 'pronto' ? [3, 3] : undefined}
        max={MOLDA_LIMITS.maxNameChars}
        arrumar={jovem ? nomeArrumado : undefined}
        conferir={jovem ? nomeQueFalta : undefined}
        botao={
          nova.tipo === 'pintura'
            ? 'Começar a pintar'
            : nova.tipo === 'ceu'
              ? 'Fazer o céu'
              : 'Começar a montar'
        }
        icone={Check}
        aoVoltar={() => setNova(null)}
        onFechar={onFechar}
        onGuardar={(nome) => aoCriar(nova, nome)}
      />
    )

  if (passo === 'prontos') {
    const titulo = faisca
      ? 'Começar de um modelo'
      : jovem
        ? COPY.templates.stepTitle
        : 'Qual você quer mudar?'
    const opcao = (modelo: ModeloPronto): OpcaoDaEscolha<string> => ({
      id: modelo.id,
      texto: COPY.templates.items[modelo.id].title,
      frase: jovem ? undefined : faisca ? modelo.frase : modelo.mudanca,
      foto: <Foto src={null} figura={<FiguraDoPronto pronto={modelo} />} />,
    })
    const escolher = (id: string) =>
      setPronto((antes) => MODELOS_PRONTOS.find((modelo) => modelo.id === id) ?? antes)
    const convite = 'Escolha um modelo pronto. Depois você muda uma coisa!'
    return (
      <JanelaDePasso
        titulo={titulo}
        frases={MODELOS_PRONTOS.flatMap((modelo) => [
          `${COPY.templates.items[modelo.id].title}.`,
          faisca ? modelo.frase : !jovem && modelo.mudanca,
        ])}
        botao={faisca ? 'Começar' : 'Usar este'}
        icone={Play}
        aoContinuar={() =>
          faisca
            ? aoCriar({ tipo: 'pronto', pronto }, livre(pronto.nome))
            : setNova({ tipo: 'pronto', pronto })
        }
        aoVoltar={voltar}
        onFechar={onFechar}
      >
        {faisca ? (
          <Balao
            quem={<ZappyDaCasa jeito="happy" />}
            ouvir={<Dizer frases={[convite]} rotulo="Ouvir o Zappy" />}
          >
            {convite}
          </Balao>
        ) : null}
        {jovem ? (
          <EscolhasPorNivel
            niveis={([1, 2, 3] as const).map((nivel) => ({
              nome: COPY.templates.levels[nivel],
              opcoes: MODELOS_PRONTOS.filter(
                ({ id }) => COPY.templates.items[id].level === nivel,
              ).map(opcao),
            }))}
            escolhida={pronto.id}
            onEscolher={escolher}
          />
        ) : (
          <Escolhas
            rotulo={titulo}
            opcoes={MODELOS_PRONTOS.map(opcao)}
            escolhidas={[pronto.id]}
            onEscolher={escolher}
          />
        )}
      </JanelaDePasso>
    )
  }

  if (passo === 'tamanho') {
    const titulo = jovem ? COPY.newAsset.stepOptions : 'Que tamanho vai ter a pintura?'
    return (
      <JanelaDePasso
        titulo={titulo}
        frases={jovem ? [] : ['Pequena, média ou grande.']}
        passo={jovem ? [2, 3] : undefined}
        dica={jovem ? COPY.newAsset.sizeHint : 'A Média é um bom começo.'}
        aoContinuar={() => setNova({ tipo: 'pintura', lado })}
        aoVoltar={voltar}
        onFechar={onFechar}
      >
        <Escolhas
          rotulo={titulo}
          className="mld-folhas"
          marcarFoto={false}
          opcoes={FOLHAS.map((folha) => ({
            id: String(folha.lado),
            texto: jovem ? `${folha.lado} × ${folha.lado}` : folha.nome,
            frase: jovem ? undefined : `${folha.lado} quadradinhos`,
            foto: <Foto src={null} figura={<Folha lado={folha.lado} />} />,
          }))}
          escolhidas={[String(lado)]}
          onEscolher={(id) => setLado(Number(id) as TextureSize)}
        />
      </JanelaDePasso>
    )
  }

  if (passo === 'ceu') {
    const titulo = jovem ? COPY.newAsset.stepOptions : 'Como vai ser o céu?'
    const nomeDo = (algum: CeuPronto) => (jovem ? algum.nomeJovem : algum.nome)
    return (
      <JanelaDePasso
        titulo={titulo}
        frases={CEUS.map((algum) => `${nomeDo(algum)}.`)}
        passo={jovem ? [2, 3] : undefined}
        dica={jovem ? COPY.newAsset.presetHint : undefined}
        aoContinuar={() => setNova({ tipo: 'ceu', ceu })}
        aoVoltar={voltar}
        onFechar={onFechar}
      >
        <Escolhas
          rotulo={titulo}
          className="mld-ceus"
          marcarFoto={false}
          opcoes={CEUS.map((algum) => ({
            id: algum.id,
            texto: nomeDo(algum),
            foto: <Foto src={null} figura={<CeuPintado cores={algum.cores} />} />,
          }))}
          escolhidas={[ceu.id]}
          onEscolher={(id) => setCeu((antes) => CEUS.find((algum) => algum.id === id) ?? antes)}
        />
      </JanelaDePasso>
    )
  }

  if (passo === 'detalhe')
    return (
      <JanelaDePasso
        titulo="Configurar modelo"
        frases={[COPY.newAsset.texelsLabel]}
        dica={COPY.newAsset.texelsHint}
        larga={false}
        aoContinuar={() => setNova({ tipo: 'modelo', detalhe })}
        aoVoltar={voltar}
        onFechar={onFechar}
      >
        <Escolhas
          rotulo={COPY.newAsset.texelsLabel}
          opcoes={MOLDA_LIMITS.texelsPerUnit.map((quantos) => ({
            id: String(quantos),
            texto: COPY.newAsset.texelsOptions[quantos] ?? String(quantos),
          }))}
          escolhidas={[String(detalhe)]}
          onEscolher={(id) => setDetalhe(Number(id) as TexelsPerUnit)}
          ladoALado
        />
      </JanelaDePasso>
    )

  const titulo = jovem ? COPY.newAsset.stepKind : 'O que você quer fazer?'
  const comDesenho = !desde(faixa, 'arquiteto')
  const { model, texture, sky } = COPY.kinds
  const opcoes = (
    jovem
      ? [
          { id: 'model', texto: model.title, frase: model.description, icone: Box },
          { id: 'texture', texto: texture.title, frase: texture.description, icone: Grid3x3 },
          { id: 'sky', texto: sky.title, frase: sky.description, icone: Cloud },
          {
            id: 'pronto',
            texto: COPY.templates.card.title,
            frase: COPY.templates.card.description,
            icone: Copy,
          },
        ]
      : [
          {
            id: 'model',
            texto: 'Um modelo',
            frase: 'Junte formas e faça uma coisa em 3D',
            icone: Box,
          },
          {
            id: 'texture',
            texto: 'Uma pintura',
            frase: 'Tijolo, madeira ou o que quiser, para cobrir o modelo',
            icone: Grid3x3,
          },
          { id: 'sky', texto: 'Um céu', frase: 'Dia, noite ou do seu jeito', icone: Cloud },
        ]
  ) satisfies readonly { id: OQue; texto: string; frase: string; icone: typeof Box }[]
  const fotos: Readonly<Record<OQue, JSX.Element>> = {
    model: <Foto src={arteDoMolda(jovem ? 'm-robo3d' : 'm-casa')} />,
    texture: <Foto src={null} figura={<Tijolos />} />,
    sky: jovem ? (
      <Foto src={arteDoMolda('d-ceu')} />
    ) : (
      <Foto src={null} figura={<CeuPintado cores="#27348b, #c8246f 62%, #ffb35c" />} />
    ),
    pronto: <Foto src={arteDoMolda('m-carro')} />,
  }
  return (
    <JanelaDePasso
      titulo={titulo}
      frases={opcoes.flatMap(({ texto, frase }) => [`${texto}.`, frase])}
      aoContinuar={() => {
        if (oque === 'pronto') setPasso('prontos')
        else if (oque === 'texture') setPasso('tamanho')
        else if (oque === 'sky') setPasso('ceu')
        // Do Construtor em diante a oficina abre na hora, e o nome muda depois.
        else if (jovem) aoCriar({ tipo: 'modelo' }, 'minha-criacao')
        else setNova({ tipo: 'modelo' })
      }}
      onFechar={onFechar}
    >
      <Escolhas<OQue>
        rotulo={titulo}
        opcoes={opcoes.map(({ icone, ...opcao }) => ({
          ...opcao,
          ...(comDesenho ? { foto: fotos[opcao.id] } : { figura: { icone, cor: 'teal' as const } }),
        }))}
        escolhidas={[oque]}
        onEscolher={setOQue}
        colunas={jovem ? 4 : 3}
        emLinha={!comDesenho}
      />
      {jovem ? (
        <Botao papel="outro" icone={ChevronDown} onClick={() => setPasso('detalhe')}>
          Mais opções para começar
        </Botao>
      ) : (
        <Lista>
          <Linha
            como="button"
            icone={Copy}
            cor="verde"
            nome="Mudar um pronto"
            frase="Personagem, carro, árvore, casa, nave e cristais"
            onClick={() => setPasso('prontos')}
          />
        </Lista>
      )}
    </JanelaDePasso>
  )
}
