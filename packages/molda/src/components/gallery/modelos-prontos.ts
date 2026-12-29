import type { TextureSize } from '../../core/limits'
import type { SkyPresetId } from '../../sky/params'
import type { MoldaTemplateId } from '../../templates/catalog'

/** Um modelo pronto para mudar. O nome completo e a frase dos mais velhos moram no `COPY.templates`. */
export interface ModeloPronto {
  id: MoldaTemplateId
  /** O nome que nasce marcado, até o Explorador. */
  nome: string
  arte: string
  /** O que ele é, para quem ainda não lê. */
  frase: string
  /** A primeira mudança para tentar. */
  mudanca: string
}

export const MODELOS_PRONTOS: readonly ModeloPronto[] = [
  {
    id: 'personagem',
    nome: 'Meu personagem',
    arte: 'm-pessoa',
    frase: 'Alguém para entrar no seu jogo.',
    mudanca: 'Mude a cor da roupa.',
  },
  {
    id: 'carro',
    nome: 'Meu carro',
    arte: 'm-carro',
    frase: 'Um carro para andar pela fase.',
    mudanca: 'Troque as rodas.',
  },
  {
    id: 'arvore',
    nome: 'Minha árvore',
    arte: 'm-arvore',
    frase: 'Uma árvore para enfeitar o lugar.',
    mudanca: 'Ponha frutas.',
  },
  {
    id: 'casa',
    nome: 'Minha casa',
    arte: 'm-casa',
    frase: 'Uma casa com porta e telhado.',
    mudanca: 'Faça mais uma janela.',
  },
  {
    id: 'nave',
    nome: 'Minha nave',
    arte: 'm-foguete',
    frase: 'Uma nave para voar longe.',
    mudanca: 'Aumente a ponta.',
  },
  {
    id: 'cristal',
    nome: 'Meus cristais',
    arte: 'm-cristais',
    frase: 'Um cristal para pegar e guardar.',
    mudanca: 'Troque a cor.',
  },
]

export interface CeuPronto {
  id: string
  /** "Do seu jeito" nasce no céu de dia, e tudo muda no editor. */
  preset: SkyPresetId
  /** Até o Explorador e depois dele. */
  nome: string
  nomeJovem: string
  cores: string
}

export const CEUS: readonly CeuPronto[] = [
  { id: 'dia', preset: 'dia', nome: 'Dia', nomeJovem: 'Dia', cores: '#4da3ff, #cfeaff' },
  {
    id: 'tarde',
    preset: 'entardecer',
    nome: 'Fim da tarde',
    nomeJovem: 'Entardecer',
    cores: '#5b3fb0, #ff8a4c 65%, #ffd07a',
  },
  {
    id: 'noite',
    preset: 'noite',
    nome: 'Noite',
    nomeJovem: 'Noite',
    cores: '#070d2b, #27348b',
  },
  {
    id: 'nublado',
    preset: 'nublado',
    nome: 'Nublado',
    nomeJovem: 'Nublado',
    cores: '#8593a8, #dfe5ec',
  },
  {
    id: 'planeta',
    preset: 'alienigena',
    nome: 'De outro planeta',
    nomeJovem: 'Alienígena',
    cores: '#103b2e, #3f9b57 60%, #c8ff7a',
  },
  {
    id: 'meu',
    preset: 'dia',
    nome: 'Do meu jeito',
    nomeJovem: 'Do seu jeito',
    cores: '#1b5cf3, #c8246f 55%, #6d3bf5',
  },
]

export const FOLHAS: readonly { lado: TextureSize; nome: string }[] = [
  { lado: 16, nome: 'Pequena' },
  { lado: 32, nome: 'Média' },
  { lado: 64, nome: 'Grande' },
]
