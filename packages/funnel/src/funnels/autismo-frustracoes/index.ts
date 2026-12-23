import { STANDALONE_COURSE_ACCESS } from '@sistemazero/core/course/standalone'
// Oferta avulsa da Escola de Pais. A campanha mantém a validade própria.
import {
  CURSO_PAIS_AUTISMO_SLUG,
  CURSO_PAIS_AUTISMO_TITULO,
} from '../../content/curso-pais-autismo'
import { TERMOS_CURSO_AUTISMO } from '../../content/legal/termos-curso-autismo'
import type {
  FunnelCheckoutIntro,
  FunnelCopy,
  FunnelDef,
  FunnelLanding,
  FunnelObrigado,
} from '../registry'

const PRODUTO: FunnelCopy = {
  nome: CURSO_PAIS_AUTISMO_TITULO,
  precoLabel: 'R$ 67',
  artigo: 'o',
}

// Exigida pelo tipo FunnelContent (este funil não tem quiz nem landing genérica).
const LANDING: FunnelLanding = {
  h1: 'Na hora da crise, o seu filho está pedindo ajuda do jeito que consegue.',
  subtitulo:
    'A psicóloga Vivianne Lima, da Laopa, mostra o que você pode fazer antes, durante e depois de uma crise, com exemplos do dia a dia da sua casa.',
  tempo: '',
}

const CHECKOUT: FunnelCheckoutIntro = {
  titulo: 'Falta pouco para a primeira aula do curso',
  paragrafos: [
    'Revise o valor, informe os seus dados e escolha a forma de pagamento. Depois da aprovação, o curso aparece no Sistema Zero Família, em Aprender, na Escola de Pais.',
  ],
}

const OBRIGADO: FunnelObrigado = {
  titulo: 'Seu curso está confirmado.',
  intro: 'O próximo passo é abrir a primeira aula no Sistema Zero Família.',
  acesso:
    'Entre com o e-mail da compra. Um código de acesso chega nesse e-mail, e não é preciso criar senha nem cadastrar criança. Se você já tem conta no Sistema Zero, use o mesmo e-mail.',
  passosTitulo: 'Os primeiros passos',
  botao: 'Entrar no Sistema Zero Família →',
  entrega: [
    `${CURSO_PAIS_AUTISMO_TITULO}: 5 aulas curtas em vídeo, com a psicóloga Vivianne Lima.`,
    'Apostila para consultar e certificado no final.',
    'O curso fica na sua conta nas condições confirmadas na compra.',
    'Pagamento único, sem assinatura.',
  ],
  passos: [
    {
      titulo: 'Entre com o e-mail da compra',
      texto:
        'Na entrada, escolha Com código no e-mail, digite o e-mail da compra e toque em Enviar código. O código chega em alguns segundos. Confira também a caixa de spam.',
    },
    {
      titulo: 'Abra Aprender',
      texto: 'O curso fica em Aprender, na Escola de Pais.',
    },
    {
      titulo: 'Assista no seu ritmo',
      texto:
        'As aulas são curtas e podem ser vistas no computador ou no celular. Você pode voltar a qualquer parte quando quiser.',
    },
  ],
}

export const AUTISMO_FRUSTRACOES: FunnelDef = {
  audience: 'kids',
  produto: 'como-ajudar-seu-filho-autista-nas-frustracoes',
  key: 'kids/como-ajudar-seu-filho-autista-nas-frustracoes',
  basePath: '/kids/como-ajudar-seu-filho-autista-nas-frustracoes',
  productName: CURSO_PAIS_AUTISMO_TITULO,
  productSku: CURSO_PAIS_AUTISMO_SLUG,
  parentsCourseSlug: CURSO_PAIS_AUTISMO_SLUG,
  apelido: 'frustracoes',
  imagesBase: '/img/como-ajudar-seu-filho-autista',
  checkoutImage: 'checkout-capa.webp',
  byline: 'Vivianne Lima · Sistema Zero',
  seoTitle: `${CURSO_PAIS_AUTISMO_TITULO}: curso para pais | Sistema Zero`,
  seoDescription:
    'Curso para pais, em 5 aulas curtas em vídeo. A psicóloga Vivianne Lima mostra o que fazer antes, durante e depois de uma crise, com exemplos do dia a dia da sua casa.',
  theme: 'kids',
  lifetimeAccess: false,
  offerContract: {
    pricingMode: 'one_time',
    ...STANDALONE_COURSE_ACCESS,
    guaranteeDays: null,
    anyGuarantee: true,
  },
  steps: { quiz: false, resultado: false, upsell: false, downsell: false },
  giftCourses: [CURSO_PAIS_AUTISMO_SLUG],
  legal: { termos: TERMOS_CURSO_AUTISMO, termsVersion: 'curso-autismo-2026-12-23' },
  content: {
    copy: PRODUTO,
    landing: LANDING,
    obrigado: OBRIGADO,
    checkout: CHECKOUT,
  },
}
