import { STANDALONE_COURSE_ACCESS } from '@sistemazero/core/course/standalone'
import { TERMOS_DESAFIO } from '../../content/legal/termos-desafio'
import type { FunnelDef } from '../registry'
import { DESAFIO_CHECKOUT, DESAFIO_LANDING, DESAFIO_OBRIGADO, DESAFIO_PRODUTO } from './content'
import { DESAFIO_LEGACY_PERFIL_LABELS, DESAFIO_PERFIL_LABELS, DESAFIO_QUIZ } from './quiz'

export const DESAFIO_PRIMEIRO_JOGO: FunnelDef = {
  audience: 'kids',
  produto: 'desafio-primeiro-jogo',
  key: 'kids/desafio-primeiro-jogo',
  basePath: '/kids/desafio-primeiro-jogo',
  productName: 'Desafio do Primeiro Jogo',
  productSku: 'desafio-primeiro-jogo',
  apelido: 'desafio',
  imagesBase: '/img/desafio-primeiro-jogo',
  checkoutImage: 'farol-capa.webp',
  byline: 'Helena e Júlio · Sistema Zero',
  seoTitle: 'Desafio do Primeiro Jogo | Sistema Zero',
  seoDescription:
    'Seu filho aprende a pensar criando A Chave do Farol na plataforma do Sistema Zero Kids: aulas gravadas com o Estúdio ao lado, ajuda por mensagens e Mural completo por 6 meses. Para 5 a 17 anos; abaixo de 9, com acompanhante. Pagamento único, sem assinatura.',
  theme: 'kids',
  lifetimeAccess: false,
  offerContract: {
    pricingMode: 'one_time',
    ...STANDALONE_COURSE_ACCESS,
    guaranteeDays: 7,
  },
  steps: { quiz: true, resultado: true, upsell: false, downsell: false },
  giftCourses: ['desafio-primeiro-jogo'],
  legal: { termos: TERMOS_DESAFIO, termsVersion: 'desafio-2026-12-23' },
  content: {
    copy: DESAFIO_PRODUTO,
    landing: DESAFIO_LANDING,
    obrigado: DESAFIO_OBRIGADO,
    checkout: DESAFIO_CHECKOUT,
    quiz: DESAFIO_QUIZ,
    result: {
      profiles: {},
      fecho: '',
      perfilLabels: DESAFIO_PERFIL_LABELS,
      legacyPerfilLabels: DESAFIO_LEGACY_PERFIL_LABELS,
    },
  },
}
