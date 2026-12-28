import { sanitizeReferralCode } from '@sistemazero/core/referrals'
import { type OfertaDoEmbaixador, type OpcaoDoEmbaixador, opcaoDeOferta } from './embaixador'

const cursos = new Map([
  [
    'como-ajudar-seu-filho-autista-nas-frustracoes',
    {
      titulo: 'Como ajudar seu filho autista a lidar com frustrações e evitar crises',
      tema: 'Frustrações e crises',
      src: '/comercial/eb50eae10652a681.svg',
      texto:
        'Com a psicóloga Vivianne Lima, aprenda a reconhecer sinais de sobrecarga e a acolher seu filho antes, durante e depois de uma crise.',
      mensagem:
        'A Vivi, psicóloga do Sistema Zero, mostra como reconhecer os sinais de sobrecarga de uma criança autista e o que pode ajudar quando uma mudança de planos vira uma frustração.',
    },
  ],
  [
    'transformando-o-vilao-em-aliado',
    {
      titulo: 'Transformando o Vilão em Aliado',
      tema: 'Jogos e tempo de tela',
      src: '/comercial/40a17f65ba556395.svg',
      texto:
        'Como encerrar o jogo sem transformar cada pausa numa briga? Com a Helena, você aprende a combinar limites e explorar o que seu filho pode criar.',
      mensagem:
        'Sabe aquele “só mais uma fase”? A Helena mostra como combinar a hora de parar e aproveitar o interesse pelos jogos para criar algo junto com os filhos.',
    },
  ],
])

/** A lista do administrativo decide o que está à venda. Não há presente implícito. */
export function cursosParaIndicar(offers: OfertaDoEmbaixador[] = []): OpcaoDoEmbaixador[] {
  return offers.flatMap((o) => {
    const curso = cursos.get(o.courseSlug ?? o.productSku ?? '')
    if (!curso || o.kind !== 'referral' || o.subscription || !/^https?:\/\//i.test(o.link))
      return []
    const checkoutLink =
      o.checkoutLink && /^https?:\/\//i.test(o.checkoutLink) ? o.checkoutLink : null
    const prazo = o.accessMonths ? ' Acesso por ' + o.accessMonths + ' meses.' : ''
    return [
      {
        ...opcaoDeOferta(o),
        checkoutLink,
        titulo: curso.titulo,
        chip: curso.tema,
        estilo: 'pais' as const,
        texto: curso.texto + prazo,
        imagem: { src: curso.src, width: 960, height: 540, alt: '' },
        convite: 'a indicação de ' + curso.titulo,
        mensagem:
          'Oi! Lembrei da nossa conversa. ' +
          curso.mensagem +
          ' É um curso pago do Sistema Zero Família.' +
          prazo +
          ' Este é o meu link de indicação: {{link}}',
      },
    ]
  })
}

const paginas = [
  {
    slug: 'inicio',
    titulo: 'Sistema Zero',
    chip: 'Para toda a família',
    arte: 'f93fd3e1586893b8.webp',
    texto:
      'Mostre como adultos e filhos podem aprender em espaços próprios, com uma só assinatura.',
    convite:
      'Lembrei de vocês porque no Sistema Zero cada um pode aprender no seu ritmo. Tem formação para os adultos e um espaço para os filhos exercitarem o raciocínio enquanto criam.',
  },
  {
    slug: 'familia',
    titulo: 'Família',
    chip: 'Para quem cuida',
    arte: '71001c507c76fc2c.svg',
    texto:
      'Para pais e cuidadores que querem estudar, trocar experiências e criar, mesmo sem usar o Kids.',
    convite:
      'Sabe aquela nossa conversa sobre os desafios de educar? No Família dá para estudar, trocar ideias com outras famílias e criar atividades para a rotina de casa. Dá para começar só por você.',
  },
  {
    slug: 'kids',
    titulo: 'Kids',
    chip: 'Dos 5 aos 24 anos',
    arte: '40a17f65ba556395.svg',
    texto:
      'Mostre como criar jogos ajuda a exercitar atenção, planejamento e raciocínio em cada faixa etária.',
    convite:
      'Já imaginou aproveitar o interesse pelos jogos para criar um também? No Kids, cada desafio é uma oportunidade de planejar, testar ideias e resolver problemas. As atividades mudam conforme a idade.',
  },
]

export function assinaturaParaIndicar(
  code: string | undefined,
  shareUrl: string,
): OpcaoDoEmbaixador[] {
  const clean = sanitizeReferralCode(code)
  if (!clean || !/^https?:\/\//i.test(shareUrl) || !URL.canParse(shareUrl)) return []
  const { origin } = new URL(shareUrl)
  return paginas.map((p) => ({
    id: 'assinatura-' + p.slug,
    modo: 'oferta',
    estilo: 'pais',
    audience: 'kids',
    chip: p.chip,
    titulo: p.titulo,
    texto: p.texto,
    imagem: { src: '/comercial/' + p.arte, width: 960, height: 540, alt: '' },
    convite: 'a assinatura do Sistema Zero',
    mensagem:
      'Oi! ' +
      p.convite +
      ' A assinatura inclui o Família e o Kids. Este é meu link de indicação: {{link}}',
    bonus: false,
    link: origin + '/i/' + clean + '/' + p.slug,
    checkoutLink: null,
    conviteOferta: null,
  }))
}
