import type { ReactNode } from 'react'
import type { MarcaTirada } from '../../components/ui/creator-gallery-band-caixa'
import type { TemaDeNome } from '../../components/ui/creator-gallery-band-nomes'
import type { CorDeFuncao } from '../regua'
import type { Icone } from '../tipos'
import type { OrdemDaGaleria } from './assunto'

/** Uma criação na galeria: só o que se mostra. Quem guarda é a ferramenta. */
export interface ItemDaGaleria {
  id: string
  nome: string
  updatedAt: number
  /** A foto da criação, que enche o quadro. */
  figura: ReactNode
  /** O selo na foto, até o Explorador: "No palco", "Personagem". */
  selo?: string
  /** Do Construtor em diante, embaixo do nome: "JavaScript, com blocos". */
  tipo?: string
  /** No portfólio do Visionário. */
  versoes?: number
  /** Onde a criação é usada: as do mesmo grupo aparecem juntas (os desenhos de um jogo). */
  grupo?: { id: string; nome: string; icone: Icone; cor: CorDeFuncao }
  /** O que a busca também acha, além do nome. */
  palavras?: string
  /** A história em quadros no cartão, no lugar da foto (o Pensa). */
  tira?: ReactNode
  /** Embaixo do nome: "Falta desenhar o final" (o Pensa), "Feito a partir de Foguete" (o Estúdio). */
  passo?: ReactNode
  /** O tema das sugestões de nome e as que saem da própria criação. */
  tema: TemaDeNome
  sugestoes?: readonly string[]
  /** Uma criação antiga, que precisa de ajuda para abrir: a frase, a janela e o que dá para fazer. */
  antiga?: { frase: string; titulo: string; opcoes: readonly OpcaoDaCriacao[] }
  /** O dedo encostou: hora de começar a baixar o editor. */
  aoPreparar?: () => void
}

export interface OpcaoDaCriacao {
  id: string
  icone: Icone
  cor: CorDeFuncao
  nome: string
  frase?: string
  /**
   * Pode demorar: o texto devolvido vira o aviso no pé da galeria, e o que falhou ganha "Tentar de
   * novo".
   */
  aoEscolher: () => unknown
}

/** Um dos blocos grandes de começar, na Faísca e no Explorador. */
export interface ComecoDaGaleria {
  id: string
  icone: Icone
  nome: string
  frase: string
  arte: ReactNode
  /** O segundo começo, em branco: "Mudar um pronto". */
  claro?: boolean
  aoEscolher: () => void
}

export interface FiltroDaGaleria {
  id: string
  /** "Linguagem", "Estilo". */
  rotulo: string
  /** A primeira mostra tudo. */
  opcoes: readonly { id: string; nome: string; mostra?: (id: string) => boolean }[]
}

/** O aviso no pé da galeria. O que falhou fica até a pessoa fechar. */
export interface AvisoDaGaleria {
  texto: string
  /** O que o Ouvir lê: sem o nome da criação. */
  fala: string
  falha?: boolean
  acao?: { nome: string; aoTocar: () => void }
}

export interface CaixaDaGaleria {
  marcas: readonly MarcaTirada[]
  itens: readonly ItemDaGaleria[]
  aoTrazer: (id: string) => Promise<void>
}

export interface DadosDaGaleria {
  /** `null` enquanto a lista carrega. */
  itens: readonly ItemDaGaleria[] | null
  aoAbrir: (id: string) => unknown
  aoRenomear: (id: string, nome: string) => Promise<void>
  /** Devolve o id da cópia. Lança (ou devolve `null`) quando não deu. */
  aoCopiar: (id: string) => Promise<string | null>
  /** Tira de verdade: depois do prazo de desfazer ou, sem a caixa, do sim. Lança quando não deu. */
  aoTirar: (id: string, nome: string) => Promise<void>
  /** A criação não pode sair agora (o desenho está numa fase). */
  presa?: (item: ItemDaGaleria) => boolean
  /**
   * A caixa "Tirei daqui": as marcas abertas e as criações escondidas deste aparelho. Sem ela, tirar
   * apaga de vez, e a galeria pergunta antes.
   */
  caixa?: CaixaDaGaleria | null
  filtros?: readonly FiltroDaGaleria[]
  /** O que a ferramenta acabou de fazer, no mesmo aviso do pé: cada objeto novo aparece uma vez. */
  aviso?: AvisoDaGaleria | null
  /** A ordem que a pessoa deixou da última vez, quando a ferramenta guarda. */
  ordem?: { atual: OrdemDaGaleria; aoMudar: (ordem: OrdemDaGaleria) => void }
}
