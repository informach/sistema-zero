import { CURSO_PAIS_VILAO } from '../../content/curso-pais-vilao'
import type { EstadoPresente, ImagemPresente } from '../../content/presente'

type Raso<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Raso<U>[]
    : T extends object
      ? { [K in keyof T]: Raso<T[K]> }
      : T

/** A copy do guia (as duas versões têm a mesma forma). */
export type GuiaPaisCopy = Raso<Omit<typeof CURSO_PAIS_VILAO, 'estados'>> & {
  hero: { figura: { rotulo: string; imagem: ImagemPresente } }
  quemConduz: { foto: ImagemPresente }
  formato: { imagem: ImagemPresente }
  /** Uma figura ao lado da cena da casa (o curso da Vivianne; o guia fica só no texto). */
  cena: { figura?: { rotulo: string; imagem: ImagemPresente } }
  /** Uma figura ao lado do que muda (o curso da Vivianne; o guia fica só nos cartões). */
  oQueMuda: { figuras?: readonly { rotulo: string; imagem: ImagemPresente }[] }
  estados: {
    emBreve: EstadoPresente
    fechado: EstadoPresente
    retomar: { botao: string; texto: string }
    contato: string
  }
}

export interface OfertaVendaGuia {
  selo: string
  sufixo: string
  texto: string
  cta: string
  garantia: string | null
}

const CTA = 'Quero o guia'

/** O guia gratuito aprovado: a copy da página no modo presente. */
export const GUIA_PAIS_PRESENTE: GuiaPaisCopy = CURSO_PAIS_VILAO

/** A copy de venda do guia. `{{preco}}` é trocado pelo preço do catálogo no corpo. */
export function guiaPaisVenda(garantiaDias: number | null): GuiaPaisCopy & {
  oferta: OfertaVendaGuia
} {
  const P = GUIA_PAIS_PRESENTE
  return {
    ...P,
    seoTitle: 'Transformando o vilão em aliado: guia para pais | Sistema Zero',
    description:
      'Guia para pais, em 7 aulas curtas em vídeo. A Helena, mãe e profissional de tecnologia, mostra como a tela que hoje vira briga em casa pode ser sua aliada no desenvolvimento do seu filho.',
    topo: { ...P.topo, cta: CTA },
    barra: { titulo: '{{preco}}', texto: 'Pagamento único', cta: CTA },
    hero: {
      ...P.hero,
      selo: 'Workshop para pais',
      cta: CTA,
      beneficios: [
        P.hero.beneficios[0] ?? '',
        'Pagamento único, com acesso por 6 meses',
        P.hero.beneficios[2] ?? '',
      ],
    },
    duvidas: {
      ...P.duvidas,
      itens: P.duvidas.itens.map((item) => {
        if (item.pergunta === 'Tem que pagar alguma coisa?')
          return {
            pergunta: 'Quanto custa?',
            resposta:
              '{{preco}}, em pagamento único. Nenhuma assinatura começa, e o guia fica na sua conta por 6 meses.',
          }
        if (item.pergunta === 'Por quanto tempo fico com o guia?')
          return {
            ...item,
            resposta:
              'O acesso avulso dura 6 meses a partir da aprovação do pagamento. Na assinatura, o catálogo fica disponível enquanto o plano estiver ativo. Durante o acesso, você pode rever as aulas e consultar a apostila sempre que quiser.',
          }
        if (item.pergunta === 'Já tenho conta no Sistema Zero. Preciso de outra?')
          return {
            ...item,
            resposta:
              'Use na compra o mesmo e-mail da sua conta. O guia aparece no Sistema Zero Família, na Escola de Pais.',
          }
        return item
      }),
    },
    formato: {
      ...P.formato,
      itens: P.formato.itens.map((item) =>
        item.titulo === 'No Sistema Zero Família'
          ? {
              ...item,
              texto:
                'O guia fica no Sistema Zero Família por 6 meses, em Aprender, na Escola de Pais, e termina com o certificado.',
            }
          : item,
      ),
    },
    fim: { ...P.fim, cta: CTA, nota: 'Pagamento único, sem assinatura.' },
    oferta: {
      selo: 'Transformando o vilão em aliado',
      sufixo: 'pagamento único',
      texto:
        '7 aulas curtas em vídeo, apostila e certificado. O guia fica na sua conta por 6 meses.',
      cta: CTA,
      garantia:
        garantiaDias === null
          ? null
          : `${garantiaDias} dias de garantia para pedir o reembolso. Pagamento único, sem renovação automática.`,
    },
  }
}

/** Troca `{{preco}}` em todos os textos de uma copy. */
export function comPreco<T>(valor: T, preco: string): T {
  if (typeof valor === 'string') return valor.replaceAll('{{preco}}', preco) as T
  if (Array.isArray(valor)) return valor.map((item) => comPreco(item, preco)) as T
  if (valor && typeof valor === 'object')
    return Object.fromEntries(
      Object.entries(valor).map(([chave, item]) => [chave, comPreco(item, preco)]),
    ) as T
  return valor
}
