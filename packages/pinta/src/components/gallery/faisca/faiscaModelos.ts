/**
 * Os modelos da Faísca (decisão dela, 19/12/2026: "Com as figuras"): o fantasminha e o céu com sol
 * de sempre e as figuras prontas da Cena Viva (gato, sapo, peixe, estrela, praia, lagoa), as mesmas
 * do palco do Estúdio. Cada uma nasce como um desenho VETORIAL da criança.
 *
 * As figuras da Cena Viva ficam fora do `PINTA_TEMPLATES` de propósito: a janela de modelos das
 * outras faixas segue a mesma, e o `COPY.templates` (embutido no player gerado) não muda.
 */
import type { PintaAsset } from '../../../core/project'
import { findTemplate } from '../../../templates/catalog'
import { type CenaVivaModeloId, montarModeloDaCenaViva } from '../../../templates/cenaViva'

export interface FaiscaModelo {
  id: string
  /** O nome que a criança lê e ouve. */
  nome: string
  tipo: 'personagem' | 'cenario'
  /** A frase do cartão (fixa: vai à voz do Zappy). */
  fala: string
  /** O desenho novo, com ids frescos a cada chamada. */
  montar(): PintaAsset
}

function doCatalogo(id: 'fantasminha' | 'ceu-com-sol'): () => PintaAsset {
  return () => {
    const template = findTemplate(id)
    const built = template?.build()
    const asset = built?.assets[built.primaryIndex]
    if (!asset) throw new Error(`modelo que não existe: ${id}`)
    return asset
  }
}

function daCenaViva(id: CenaVivaModeloId): () => PintaAsset {
  return () => montarModeloDaCenaViva(id)
}

export const FAISCA_MODELOS: readonly FaiscaModelo[] = [
  {
    id: 'fantasminha',
    nome: 'Fantasminha',
    tipo: 'personagem',
    fala: 'Um fantasminha para pintar e mudar do seu jeito.',
    montar: doCatalogo('fantasminha'),
  },
  {
    id: 'ceu-com-sol',
    nome: 'Céu com sol',
    tipo: 'cenario',
    fala: 'Um céu com sol para ser o lugar do seu jogo.',
    montar: doCatalogo('ceu-com-sol'),
  },
  {
    id: 'gato',
    nome: 'Gato',
    tipo: 'personagem',
    fala: 'O gato do palco, para pintar do seu jeito.',
    montar: daCenaViva('gato'),
  },
  {
    id: 'sapo',
    nome: 'Sapo',
    tipo: 'personagem',
    fala: 'O sapo do palco, para pintar do seu jeito.',
    montar: daCenaViva('sapo'),
  },
  {
    id: 'peixe',
    nome: 'Peixe',
    tipo: 'personagem',
    fala: 'O peixe do palco, para pintar do seu jeito.',
    montar: daCenaViva('peixe'),
  },
  {
    id: 'estrela',
    nome: 'Estrela',
    tipo: 'personagem',
    fala: 'A estrela do palco, para pintar do seu jeito.',
    montar: daCenaViva('estrela'),
  },
  {
    id: 'praia',
    nome: 'Praia',
    tipo: 'cenario',
    fala: 'A praia do palco, para ser o lugar do seu jogo.',
    montar: daCenaViva('praia'),
  },
  {
    id: 'lagoa',
    nome: 'Lagoa',
    tipo: 'cenario',
    fala: 'A lagoa do palco, para ser o lugar do seu jogo.',
    montar: daCenaViva('lagoa'),
  },
]
