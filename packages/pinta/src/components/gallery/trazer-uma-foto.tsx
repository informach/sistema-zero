import type { AgeBand } from '@sistemazero/core/age-bands'
import { INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { Botao, Campo, desde, Escolhas, Foto, Janela, Pergunta } from '@sistemazero/ui/kids'
import {
  type AvisoDaGaleria,
  Dizer,
  JanelaCheia,
  JanelaDePasso,
  JanelaDoNome,
} from '@sistemazero/ui/kids/galeria'
import {
  ArrowRight,
  Check,
  Image as ImageIcon,
  Puzzle,
  SlidersHorizontal,
  User,
} from 'lucide-react'
import { type JSX, useEffect, useMemo, useRef, useState } from 'react'
import { COPY } from '../../core/copy'
import { PINTA_LIMITS, type PintaBitmap } from '../../core/project'
import { detectTileSize, type RGBAImage } from '../../import/quantize'
import { paintBitmap } from '../../pixel/render'
import { usePintaApp } from '../appContext'
import { customSizeSpecFor, parseCustomInt } from './customSize'
import { arteDoPinta } from './figuras'
import { type AlvoDaFoto, converterFoto, desenhoDaFoto, fotoServe } from './foto-em-desenho'
import { nomeArrumado, nomeQueFalta } from './nomes'
import { type Medida, tamanhosDe, tipoDoDesenho } from './o-que-desenhar'

const ALVOS = [
  { id: 'personagem', ...COPY.importImage.asSprite, icone: User, arte: 'd-gatoheroi' },
  { id: 'lugar', ...COPY.importImage.asBackground, icone: ImageIcon, arte: 'd-castelo' },
  { id: 'pecas', ...COPY.importImage.asTileset, icone: Puzzle, arte: 'd-fase' },
] as const
const QUE_TAMANHO: Readonly<Record<AlvoDaFoto, string>> = {
  personagem: COPY.importImage.spriteSizeTitle,
  lugar: COPY.importImage.sizeTitle,
  pecas: COPY.importImage.tileSizeTitle,
}
const MAXIMO_DO_CREDITO = 80

function Quadro({ quadro, cores }: { quadro: PintaBitmap; cores: readonly string[] }): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) paintBitmap(canvas.current, quadro, cores)
  }, [quadro, cores])
  return <canvas ref={canvas} className="pin-pixelated" />
}

/**
 * "Trazer foto", do Inventor em diante: o que ela vira, o tamanho com a foto já nas cores do Pinta e
 * o nome. O Inventor conta antes de onde ela veio. Vem num pedaço à parte: traz o conversor de cores.
 */
export function TrazerUmaFoto({
  faixa,
  foto,
  nomesNaTela,
  avisar,
  onFechar,
}: {
  faixa: AgeBand
  foto: RGBAImage
  nomesNaTela: ReadonlySet<string>
  avisar: (aviso: AvisoDaGaleria) => void
  onFechar: () => void
}): JSX.Element {
  const { gallery } = usePintaApp()
  const pedeCredito = faixa === 'inventor' && INVENTOR_FORMATO.grava
  const comDesenho = !desde(faixa, 'arquiteto')
  const [passo, setPasso] = useState<'credito' | 'alvo' | 'tamanho' | 'nome'>(
    pedeCredito ? 'credito' : 'alvo',
  )
  const [credito, setCredito] = useState('')
  const [faltaCredito, setFaltaCredito] = useState(false)
  const [alvo, setAlvo] = useState<AlvoDaFoto>('lugar')
  const [qual, setQual] = useState('1')
  const [minha, setMinha] = useState({ largura: '', altura: '' })
  const [cheio, setCheio] = useState(false)

  const kind = tipoDoDesenho(alvo, 'pixel')
  const tamanhos = tamanhosDe(kind, true)
  const limites = customSizeSpecFor(kind)
  const daPeca = useMemo(() => detectTileSize(foto.width, foto.height), [foto])
  const lado = (valor: string) => (limites ? parseCustomInt(valor, limites.min, limites.max) : null)
  const pedida: Medida | null =
    qual === 'minha'
      ? { largura: lado(minha.largura) ?? 0, altura: lado(minha.altura) ?? 0 }
      : (tamanhos[Number(qual)] ?? null)
  const largura = pedida?.largura || 0
  const altura = pedida?.altura || 0
  const convertida = useMemo(
    () => (largura && altura ? converterFoto(foto, alvo, { largura, altura }) : null),
    [foto, alvo, largura, altura],
  )
  // Enquanto a pessoa digita um número que ainda não serve, a prévia anterior continua à vista.
  const ultima = useRef(convertida)
  if (convertida) ultima.current = convertida
  const previa = convertida ?? (ultima.current?.alvo === alvo ? ultima.current : null)

  const guardar = async (nome: string) => {
    if (!convertida) return
    const { added } = await gallery
      .getState()
      .importAssets([desenhoDaFoto(convertida, nome, pedeCredito ? limpo(credito) : null)])
    if (added > 0) {
      onFechar()
      avisar({ texto: COPY.gallery.importDone, fala: COPY.gallery.importDone })
    } else if (gallery.getState().mutateError === COPY.gallery.storageBudget) setCheio(true)
    else {
      onFechar()
      const texto = gallery.getState().mutateError ?? COPY.gallery.importDecodeError
      avisar({ texto, fala: texto, falha: true })
    }
  }

  const contarDeOnde = () => {
    if (limpo(credito)) setPasso('alvo')
    else setFaltaCredito(true)
  }

  if (cheio)
    return (
      <JanelaCheia ferramenta="pinta" faixa={faixa} aoEscolher={onFechar} onFechar={onFechar} />
    )

  if (passo === 'credito')
    return (
      <Janela
        titulo={COPY.inventor.fotoTitulo}
        frase={COPY.inventor.fotoTexto}
        ouvir={<Dizer frases={[COPY.inventor.fotoTitulo, COPY.inventor.fotoTexto]} />}
        aEsquerda
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            <Botao papel="seguir" grande icone={ArrowRight} onClick={contarDeOnde}>
              {COPY.inventor.fotoSeguir}
            </Botao>
            <Botao papel="outro" grande onClick={fechar}>
              Agora não
            </Botao>
          </>
        )}
      >
        <Campo
          rotulo={COPY.inventor.fotoCampo}
          name="pinta-foto-credito"
          autoComplete="off"
          maxLength={MAXIMO_DO_CREDITO}
          value={credito}
          erro={faltaCredito ? COPY.inventor.fotoVazio : undefined}
          onChange={(evento) => {
            setCredito(evento.target.value)
            setFaltaCredito(false)
          }}
          onKeyDown={(evento) => {
            if (evento.key === 'Enter') contarDeOnde()
          }}
        />
      </Janela>
    )

  if (passo === 'alvo')
    return (
      <JanelaDePasso
        titulo={COPY.importImage.title}
        passo={[1, 3]}
        aoContinuar={() => {
          setQual(alvo === 'pecas' ? String(posicaoDaPeca(daPeca)) : '1')
          setPasso('tamanho')
        }}
        aoVoltar={pedeCredito ? () => setPasso('credito') : undefined}
        onFechar={onFechar}
      >
        <Escolhas<AlvoDaFoto>
          rotulo={COPY.importImage.title}
          opcoes={ALVOS.map(({ id, title, description, icone, arte }) => ({
            id,
            texto: title,
            frase: description,
            ...(comDesenho
              ? { foto: <Foto src={arteDoPinta(arte)} /> }
              : { figura: { icone, cor: 'roxo' as const } }),
          }))}
          escolhidas={[alvo]}
          onEscolher={setAlvo}
          emLinha={!comDesenho}
        />
      </JanelaDePasso>
    )

  if (passo === 'tamanho') {
    const { height, rangeError, width } = COPY.newAsset.customSize
    const problema = previa?.demais
      ? COPY.importImage.tooManyTiles
      : previa && !previa.quadros.length
        ? COPY.importImage.noVisibleTiles
        : null
    return (
      <JanelaDePasso
        titulo={QUE_TAMANHO[alvo]}
        passo={[2, 3]}
        desligado={!convertida || !fotoServe(convertida)}
        aoContinuar={() => setPasso('nome')}
        aoVoltar={() => setPasso('alvo')}
        onFechar={onFechar}
      >
        <Escolhas
          rotulo={QUE_TAMANHO[alvo]}
          opcoes={[
            ...tamanhos.map((t, i) => ({
              id: String(i),
              texto: t.nome,
              frase: `${t.largura} × ${t.altura}${
                alvo === 'pecas' && daPeca === t.largura ? `. ${COPY.importImage.detected}` : ''
              }`,
            })),
            ...(limites
              ? [
                  {
                    id: 'minha',
                    texto: COPY.newAsset.customSize.card,
                    frase: COPY.newAsset.customSize.cardDetail,
                    figura: { icone: SlidersHorizontal, cor: 'cinza' as const },
                  },
                ]
              : []),
          ]}
          escolhidas={[qual]}
          onEscolher={(id) => {
            if (id === 'minha' && qual !== 'minha')
              setMinha({ largura: String(largura), altura: String(altura) })
            setQual(id)
          }}
          emLinha
        />
        {qual === 'minha' && limites ? (
          <div className="kz-perguntas">
            {(['largura', 'altura'] as const).map((qualLado) => {
              const rotulo = qualLado === 'largura' ? width : height
              return (
                <Campo
                  key={qualLado}
                  rotulo={rotulo}
                  inputMode="numeric"
                  autoComplete="off"
                  name={`pinta-foto-${qualLado}`}
                  value={minha[qualLado]}
                  erro={
                    lado(minha[qualLado]) === null
                      ? rangeError(rotulo, limites.min, limites.max)
                      : undefined
                  }
                  onChange={(evento) =>
                    setMinha((antes) => ({ ...antes, [qualLado]: evento.target.value }))
                  }
                />
              )
            })}
          </div>
        ) : null}
        {previa ? (
          <Pergunta titulo={COPY.importImage.preview}>
            <span className="pin-previa-da-foto" data-pecas={alvo === 'pecas' ? '' : undefined}>
              {previa.quadros.slice(0, 12).map((quadro, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: as peças não têm id; a ordem É a identidade
                <Quadro key={i} quadro={quadro} cores={previa.cores} />
              ))}
            </span>
            <p className="kz-apoio">
              {[
                alvo === 'personagem' && COPY.importImage.spriteFitNote,
                previa.pintadas
                  ? COPY.importImage.photoPalette(previa.pintadas)
                  : COPY.importImage.transparentPalette,
                alvo === 'pecas' &&
                  fotoServe(previa) &&
                  `São ${COPY.importImage.uniqueTiles(previa.quadros.length)}.`,
              ]
                .filter(Boolean)
                .join(' ')}
            </p>
          </Pergunta>
        ) : null}
        {/* Sempre no lugar: o leitor de tela só anuncia o que muda numa região que já existe. */}
        <p role="status" className="kz-campo__ajuda" data-erro="">
          {problema}
        </p>
      </JanelaDePasso>
    )
  }

  return (
    <JanelaDoNome
      ferramenta="pinta"
      comSugestoes={false}
      titulo={COPY.newAsset.nameTitle}
      tema={alvo}
      usados={nomesNaTela}
      ajuda={COPY.newAsset.nameHelp}
      passo={[3, 3]}
      max={PINTA_LIMITS.maxNameChars}
      arrumar={nomeArrumado}
      conferir={nomeQueFalta}
      botao={COPY.importImage.create}
      icone={Check}
      aoVoltar={() => setPasso('tamanho')}
      onFechar={onFechar}
      onGuardar={(nome) => void guardar(nome)}
    />
  )
}

const limpo = (texto: string) => texto.replace(/\s+/g, ' ').trim().slice(0, MAXIMO_DO_CREDITO)
/** O tamanho que a própria imagem denuncia; sem ele, o menor. */
const posicaoDaPeca = (tamanho: number | null) =>
  Math.max(
    0,
    tamanhosDe('tileset', true).findIndex(({ largura }) => largura === tamanho),
  )
