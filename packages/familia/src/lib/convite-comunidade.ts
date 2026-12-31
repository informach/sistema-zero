import type { IdeiaDeCriar } from './criar'
import { titulosCurtos } from './entrada-curso'
import { cursoHref, FAMILIA_ROUTES } from './familia-routes'
import { conviteDoAcervo } from './ideia-link'

export const assuntos = {
  'dia-a-dia-em-casa': {
    nome: 'Dia a dia em casa',
    pergunta: 'O que ajuda a encerrar uma brincadeira quando é hora de sair?',
    dica: 'Conte como você avisou que a brincadeira ia acabar e o que aconteceu em seguida.',
    imagem: '/entrada/2afe5a1e78386536.svg',
  },
  'telas-e-aparelhos': {
    nome: 'Telas e aparelhos',
    pergunta: 'Como combinar a hora de parar quando falta só mais uma fase?',
    dica: 'Que combinado vocês testaram? O que mudou na hora de desligar?',
    imagem: '/entrada/40a17f65ba556395.svg',
  },
  'criando-jogos': {
    nome: 'Criando jogos',
    pergunta: 'Como dar uma pista sem entregar a solução do jogo?',
    dica: 'Descreva uma regra do seu jogo e o que você gostaria que outra pessoa testasse.',
    imagem: '/entrada/71001c507c76fc2c.svg',
  },
} as const

export type CanalComIdeia = keyof typeof assuntos
export function assuntoDoCanal(slug: string) {
  return Object.hasOwn(assuntos, slug) ? assuntos[slug as CanalComIdeia] : null
}

export type ConviteComunidade = {
  canal: CanalComIdeia
  titulo: string
  pergunta: string
  voltar: string
  href: string
}
const criacoes: Record<IdeiaDeCriar, [CanalComIdeia, string]> = {
  musica: ['criando-jogos', 'Que som você criaria para avisar que uma nova fase começou?'],
  projeto: ['criando-jogos', 'Como escolher a primeira pista sem revelar o mistério?'],
  casa: ['criando-jogos', 'Como transformar uma casa em 3D no cenário de um desafio?'],
  rotina: ['dia-a-dia-em-casa', 'Que parte da rotina ficou mais fácil de explicar com desenhos?'],
  vivi: ['dia-a-dia-em-casa', 'Que imagens ajudam a mostrar o que vem depois da brincadeira?'],
  helena: ['criando-jogos', 'Como mostrar que a porta precisa de uma chave sem dar a resposta?'],
  juntos: [
    'criando-jogos',
    'O que vocês mudaram no mapa depois de trocar de papel na caça ao tesouro?',
  ],
}

// A origem só escolhe a pergunta e o caminho de volta. Não carrega texto da conta nem concede acesso.
export function lerConvite(valor?: string | null): ConviteComunidade | null {
  if (valor === 'vivi' || valor === 'helena') {
    const vivi = valor === 'vivi'
    const canal = vivi ? 'dia-a-dia-em-casa' : 'telas-e-aparelhos'
    const curso = titulosCurtos[valor]
    return {
      canal,
      titulo: `Do curso “${curso}”`,
      pergunta: assuntos[canal].pergunta,
      voltar: 'Voltar ao curso',
      href: cursoHref(
        vivi ? 'como-ajudar-seu-filho-autista-nas-frustracoes' : 'transformando-o-vilao-em-aliado',
      ),
    }
  }
  if (!valor?.startsWith('criar-')) return null
  const novo = conviteDoAcervo.exec(valor)
  if (novo) {
    const canal = novo[1] === 'rotina' ? 'dia-a-dia-em-casa' : 'criando-jogos'
    return {
      canal,
      titulo: 'Da sua ideia em Criar',
      pergunta:
        'O que você experimentou? Conte o que funcionou e o que gostaria de fazer diferente.',
      voltar: 'Voltar à ideia em Criar',
      href: `${FAMILIA_ROUTES.criar}?ideia=${novo[2]}`,
    }
  }
  const ideia = valor.slice(6)
  if (!Object.hasOwn(criacoes, ideia)) return null
  const [canal, pergunta] = criacoes[ideia as IdeiaDeCriar]
  return {
    canal,
    titulo: 'Da sua ideia em Criar',
    pergunta,
    voltar: 'Voltar à ideia em Criar',
    href: `${FAMILIA_ROUTES.criar}?ideia=${ideia}`,
  }
}

export function conviteHref(origem: 'vivi' | 'helena' | `criar-${string}`) {
  const convite = lerConvite(origem)
  if (!convite) return FAMILIA_ROUTES.comunidade
  return `${FAMILIA_ROUTES.comunidade}?${new URLSearchParams({ canal: convite.canal, de: origem })}`
}
