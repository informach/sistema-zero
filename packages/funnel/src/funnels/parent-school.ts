import { PARENT_SCHOOL } from '@sistemazero/core/course/parent-school'
import { termosEscolaDePais } from '../content/legal/termos-guia-pais'
import { AUTISMO_FRUSTRACOES } from './autismo-frustracoes'
import type { FunnelDef } from './registry'
import { VILAO_EM_ALIADO } from './vilao-em-aliado'

const custom = [VILAO_EM_ALIADO.parentsCourseSlug, AUTISMO_FRUSTRACOES.parentsCourseSlug]
export const schoolFunnels: Record<string, FunnelDef> = Object.fromEntries(
  PARENT_SCHOOL.filter((c) => !custom.includes(c.slug)).map(({ slug, title, intro, price }) => {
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
      byline: 'Escola de Pais · Sistema Zero',
      seoTitle: `${title} | Escola de Pais`,
      seoDescription: intro,
      theme: 'kids',
      lifetimeAccess: true,
      offerContract: VILAO_EM_ALIADO.offerContract,
      steps: { quiz: false, resultado: false, upsell: false, downsell: false },
      giftCourses: [slug],
      legal: { termos: termosEscolaDePais(title), termsVersion: `${slug}-2026-12-20` },
      content: {
        copy: { nome: title, precoLabel: `R$ ${price}`, artigo: 'o' },
        landing: { h1: title, subtitulo: intro, tempo: '' },
        checkout: {
          titulo: 'Seu curso na Escola de Pais',
          paragrafos: [
            'Compra avulsa com acesso permanente. Quem já assina o pacote da família encontra este curso em Aprender.',
          ],
        },
        obrigado: {
          titulo: 'Compra confirmada',
          intro: title,
          acesso: 'O curso fica disponível no Sistema Zero Família após a aprovação do pagamento.',
          passosTitulo: 'Como começar',
          botao: 'Abrir o Família',
          entrega: ['Acesso permanente ao curso adquirido.', 'Pagamento único, sem renovação.'],
          passos: [
            {
              titulo: 'Entre no Família',
              texto:
                'Use o e-mail da compra. Em Aprender, abra a Escola de Pais e selecione o curso.',
            },
          ],
        },
      },
    }
    return [key, course]
  }),
)
