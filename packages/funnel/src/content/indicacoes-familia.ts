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
