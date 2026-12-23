// Página de venda do curso para pais "Como ajudar seu filho autista a lidar com frustrações e evitar
// crises" (`/kids/como-ajudar-seu-filho-autista-nas-frustracoes`, 25/11/2026): R$ 67 no catálogo.
// O PRAZO vem da oferta do catálogo (6 meses desde 26/11/2026, pedido da Vivianne): nenhum texto
// escreve "1 ano" ou "6 meses" à mão (`prazo`, o rótulo de `prazoDaOferta`). O presente sai pelos links de campanha e de embaixador, que abrem esta mesma
// página no modo presente (copy de `content/curso-pais-autismo.ts`). Na venda mudam só o que fala
// de presente, os botões e o bloco de compra; o preço vem do catálogo (`{{preco}}`).
import {
  CURSO_PAIS_AUTISMO_PRESENTE,
  CURSO_PAIS_AUTISMO_TITULO,
} from '../../content/curso-pais-autismo'
import type { GuiaPaisCopy, OfertaVendaGuia } from '../vilao-em-aliado/oferta'

const CTA = 'Quero o curso'

/**
 * A copy de venda do curso. `{{preco}}` é trocado pelo preço do catálogo no corpo. `prazo` é o
 * rótulo do prazo da oferta ("6 meses", "1 ano"); `null` (catálogo sem prazo em meses) tira o
 * prazo das frases em vez de inventar um.
 */
export function cursoAutismoVenda(
  garantiaDias: number | null,
  prazo: string | null = null,
): GuiaPaisCopy & {
  oferta: OfertaVendaGuia
} {
  const P = CURSO_PAIS_AUTISMO_PRESENTE
  // "1 ano"/"1 mês" pedem "contado"; "6 meses", "contados".
  const contado = prazo && /^1 /.test(prazo) ? 'contado' : 'contados'
  const naConta = prazo
    ? `o curso fica na sua conta por ${prazo}`
    : 'o prazo do curso consta na oferta antes do pagamento'
  return {
    ...P,
    seoTitle: `${CURSO_PAIS_AUTISMO_TITULO}: curso para pais | Sistema Zero`,
    topo: { ...P.topo, cta: CTA },
    barra: { titulo: '{{preco}}', texto: 'Pagamento único', cta: CTA },
    hero: {
      ...P.hero,
      cta: CTA,
      beneficios: [
        P.hero.beneficios[0] ?? '',
        prazo ? `Pagamento único, com ${prazo} de acesso` : 'Pagamento único',
        P.hero.beneficios[2] ?? '',
      ],
    },
    duvidas: {
      ...P.duvidas,
      itens: [
        ...P.duvidas.itens.map((item) => {
          if (item.pergunta === 'Tem que pagar alguma coisa?')
            return {
              pergunta: 'Quanto custa?',
              resposta: `{{preco}}, em pagamento único. Nenhuma assinatura começa, e ${naConta}.`,
            }
          if (item.pergunta === 'Por quanto tempo fico com o curso?')
            return {
              ...item,
              resposta: prazo
                ? `Por ${prazo}, ${contado} da aprovação do pagamento. Nesse tempo, você pode rever as aulas e consultar a apostila sempre que quiser.`
                : 'Confira o prazo na oferta antes de pagar. Com o plano mensal ou anual, o catálogo fica disponível enquanto a assinatura estiver ativa.',
            }
          if (item.pergunta === 'Já tenho conta no Sistema Zero. Preciso de outra?')
            return {
              ...item,
              resposta:
                'Use na compra o mesmo e-mail da sua conta. O curso aparece no Sistema Zero Família, na Escola de Pais.',
            }
          return item
        }),
        // A assinatura Kids inclui os cursos para pais (decisão da dona, 25/11/2026).
        {
          pergunta: 'Assino a Comunidade dos Criadores. Preciso comprar o curso?',
          resposta:
            'Não. A assinatura da Comunidade dos Criadores inclui os cursos para pais. Entre no Sistema Zero Família e abra o curso em Aprender, na Escola de Pais.',
        },
      ],
    },
    formato: {
      ...P.formato,
      itens: P.formato.itens.map((item) =>
        item.titulo === 'No Sistema Zero Família'
          ? {
              ...item,
              texto: `O curso fica no Sistema Zero Família${prazo ? ` por ${prazo}` : ''}, em Aprender, na Escola de Pais, e termina com o certificado.`,
            }
          : item,
      ),
    },
    fim: { ...P.fim, cta: CTA, nota: 'Pagamento único, sem assinatura.' },
    oferta: {
      selo: CURSO_PAIS_AUTISMO_TITULO,
      sufixo: 'pagamento único',
      texto: `5 aulas curtas em vídeo, apostila e certificado.${prazo ? ` O curso fica na sua conta por ${prazo}.` : ''}`,
      cta: CTA,
      garantia:
        garantiaDias === null
          ? null
          : `${garantiaDias} dias de garantia para pedir o reembolso. Pagamento único, sem renovação automática.`,
    },
  }
}
