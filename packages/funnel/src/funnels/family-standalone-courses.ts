import { FAMILY_STANDALONE_COURSES } from '@sistemazero/core/course/family-standalone-courses'
import { termosCursoAvulso } from '../content/legal/termos-guia-pais'
import { AUTISMO_FRUSTRACOES } from './autismo-frustracoes'
import type { FunnelDef } from './registry'
import { VILAO_EM_ALIADO } from './vilao-em-aliado'

const custom = [VILAO_EM_ALIADO.parentsCourseSlug, AUTISMO_FRUSTRACOES.parentsCourseSlug]
export const standaloneCourseFunnels: Record<string, FunnelDef> = Object.fromEntries(
  FAMILY_STANDALONE_COURSES.filter((c) => !custom.includes(c.slug)).map(
    ({ slug, title, intro, price }) => {
      const key = `kids/${slug}`
      const course: FunnelDef = {
        audience: 'kids',
        produto: slug,
        key,
        basePath: `/${key}`,
        productName: title,
        productSku: slug,
        parentsCourseSlug: slug,
        apelido: slug,
        imagesBase: '/img',
        checkoutImage: 'logo-sistema-zero.svg',
        byline: 'Sistema Zero Família',
        seoTitle: `${title} | Sistema Zero Família`,
        seoDescription: intro,
        theme: 'kids',
        lifetimeAccess: false,
        offerContract: VILAO_EM_ALIADO.offerContract,
        steps: { quiz: false, resultado: false, upsell: false, downsell: false },
        giftCourses: [slug],
        legal: { termos: termosCursoAvulso(title), termsVersion: `${slug}-2026-12-26` },
        content: {
          copy: { nome: title, precoLabel: `R$ ${price}`, artigo: 'o' },
          landing: { h1: title, subtitulo: intro, tempo: '' },
          checkout: {
            titulo: 'Concluir a compra',
            paragrafos: [
              'Compra avulsa com acesso por 6 meses. A assinatura dá acesso a todo o catálogo enquanto estiver ativa.',
            ],
          },
          obrigado: {
            titulo: 'Compra confirmada',
            intro: title,
            acesso:
              'O curso fica disponível no Sistema Zero Família após a aprovação do pagamento.',
            passosTitulo: 'Como começar',
            botao: 'Abrir o Família',
            entrega: ['Acesso por 6 meses ao curso adquirido.', 'Pagamento único, sem renovação.'],
            passos: [
              {
                titulo: 'Entre no Família',
                texto: 'Entre com o e-mail da compra e escolha o curso em Aprender.',
              },
            ],
          },
        },
      }
      return [key, course]
    },
  ),
)
