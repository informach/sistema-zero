/** Os desenhos prontos para mudar. Os da Cena Viva são as mesmas figuras do palco do Estúdio. */
import { COPY } from '../../core/copy'
import type { PintaAssetStyle } from '../../core/project'
import {
  PINTA_TEMPLATES,
  type PintaTemplate,
  type PintaTemplateId,
  type TemplateBuildResult,
} from '../../templates/catalog'
import { type CenaVivaModeloId, montarModeloDaCenaViva } from '../../templates/cenaViva'
import { PAPEL_DO_PEDIDO, type Papel } from './o-que-desenhar'

export interface DesenhoPronto {
  id: string
  nome: string
  papel: Papel
  estilo: PintaAssetStyle
  /** O que ele é, na Faísca. */
  frase?: string
  /** O nome do arquivo, do Construtor em diante. */
  arquivo: string
  /** Os do catálogo entram por ele: a fase traz as peças dela. */
  modelo: PintaTemplateId | null
  montar: () => TemplateBuildResult
}

const daCena = (
  id: CenaVivaModeloId,
  nome: string,
  papel: Papel = 'personagem',
  frase?: string,
): DesenhoPronto => ({
  id,
  nome,
  papel,
  estilo: 'vector',
  frase,
  arquivo: id,
  modelo: null,
  montar: () => ({ assets: [montarModeloDaCenaViva(id)], primaryIndex: 0 }),
})

const doModelo = (modelo: PintaTemplate): DesenhoPronto => ({
  id: modelo.id,
  nome: COPY.templates.items[modelo.id].title,
  papel: PAPEL_DO_PEDIDO[modelo.role],
  estilo: modelo.style,
  arquivo: modelo.suggestedName,
  modelo: modelo.id,
  montar: modelo.build,
})

/** Do Construtor em diante: o catálogo inteiro, na ordem dele. */
export const PRONTOS_DO_CATALOGO: readonly DesenhoPronto[] = PINTA_TEMPLATES.map(doModelo)

const doCatalogo = (id: PintaTemplateId, muda: Partial<DesenhoPronto> = {}): DesenhoPronto => ({
  ...(PRONTOS_DO_CATALOGO.find((pronto) => pronto.id === id) as DesenhoPronto),
  ...muda,
})

export const PRONTOS_DA_FAISCA: readonly DesenhoPronto[] = [
  doCatalogo('fantasminha', { frase: 'Um fantasminha para pintar e mudar do seu jeito.' }),
  doCatalogo('ceu-com-sol', { frase: 'Um céu com sol para ser o lugar do seu jogo.' }),
  daCena('gato', 'Gato', 'personagem', 'O gato do palco, para pintar do seu jeito.'),
  daCena('sapo', 'Sapo', 'personagem', 'O sapo do palco, para pintar do seu jeito.'),
  daCena('peixe', 'Peixe', 'personagem', 'O peixe do palco, para pintar do seu jeito.'),
  daCena('estrela', 'Estrela', 'personagem', 'A estrela do palco, para pintar do seu jeito.'),
  daCena('praia', 'Praia', 'lugar', 'A praia do palco, para ser o lugar do seu jogo.'),
  daCena('lagoa', 'Lagoa', 'lugar', 'A lagoa do palco, para ser o lugar do seu jogo.'),
]

/** Os do Explorador, pelo que a criança vai fazer com eles. */
export const PRONTOS_DO_EXPLORADOR: readonly { nome: string; prontos: readonly DesenhoPronto[] }[] =
  [
    {
      nome: 'Personagens',
      prontos: [
        daCena('gato', 'Gato'),
        daCena('peixe', 'Peixe'),
        daCena('estrela', 'Estrela'),
        doCatalogo('fantasminha'),
      ],
    },
    {
      nome: 'Com quadradinhos',
      prontos: [doCatalogo('heroi'), doCatalogo('slime'), doCatalogo('moeda'), doCatalogo('nave')],
    },
    { nome: 'Lugares', prontos: [doCatalogo('ceu-com-sol'), doCatalogo('fase-plataforma')] },
    {
      nome: 'Peças e fases',
      prontos: [doCatalogo('chao-de-grama'), doCatalogo('bosque-terrenos', { nome: 'Bosque' })],
    },
  ]
