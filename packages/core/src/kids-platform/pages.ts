import type { AgeBand } from '../age-bands'

const COPY: Record<AgeBand, { create: string; space: string; help: string; community: string }> = {
  faisca: {
    create: 'Escolha: desenhar, montar ou experimentar. Uma escolha de cada vez.',
    space: 'Seu nome, seu personagem e as coisas que você fez.',
    help: 'Escolha uma imagem ou um assunto. Você pode ouvir a explicação e chamar alguém para ajudar.',
    community:
      'Veja uma criação escolhida com ajuda. Você não precisa publicar nem conversar para aprender.',
  },
  explorador: {
    create: 'Veja o que cada ferramenta faz. Escolha uma, mude uma parte e teste.',
    space: 'Encontre suas criações, seu personagem e o que você já experimentou.',
    help: 'Veja um exemplo e siga os passos. Depois você pode mudar uma escolha.',
    community:
      'Conheça as criações selecionadas do mural. A equipe acompanha o que é compartilhado.',
  },
  construtor: {
    create: 'Combine as partes de uma ideia pequena. Teste uma regra e revise sua criação.',
    space: 'Seus projetos, suas conquistas e as escolhas para usar a plataforma.',
    help: 'Procure a parte que precisa resolver. Use o exemplo e teste no seu projeto.',
    community:
      'Mostre uma escolha do seu projeto e comente algo que ajude quem criou. A equipe acompanha as publicações.',
  },
  inventor: {
    create: 'Divida o projeto em partes, investigue uma hipótese e guarde o resultado do teste.',
    space: 'Acompanhe projetos, registros e conquistas. Escolha seus apoios e preferências.',
    help: 'Localize o problema, consulte uma referência e experimente uma solução de cada vez.',
    community:
      'Compartilhe uma versão e explique o que testou. Uma dúvida ou sugestão específica ajuda a conversa.',
  },
  arquiteto: {
    create: 'Integre componentes, compare soluções e revise o conjunto com critérios.',
    space: 'Reúna suas versões, conquistas e referências para o próximo projeto.',
    help: 'Compare caminhos, consulte os fundamentos e revise uma decisão com um critério.',
    community:
      'Apresente decisões e critérios do projeto. Compare soluções com respeito e dê crédito às referências.',
  },
  visionario: {
    create: 'Defina o propósito, o público e uma primeira versão viável para o seu projeto.',
    space: 'Seus projetos, evidências do percurso e preferências de trabalho.',
    help: 'Encontre uma referência para a tarefa atual. Retome os fundamentos e peça orientação quando precisar.',
    community:
      'Apresente a intenção e as escolhas de uma versão. Escolha o que quer compartilhar; publicar é opcional.',
  },
  realizador: {
    create:
      'Parta de um objetivo real. Crie uma versão possível e use exemplos ou fundamentos conforme precisar.',
    space: 'Seus projetos, seu percurso e os apoios que ajudam você a trabalhar.',
    help: 'Comece pelo fundamento ou pelo problema que precisa resolver. Exemplos, explicações e apoio continuam disponíveis.',
    community:
      'Troque experiências com outros participantes adultos. Apresente contexto, decisões e referências; publicar é opcional.',
  },
}

export function kidsPageCopy(band: AgeBand | null) {
  return band
    ? COPY[band]
    : {
        create: 'Encontre suas criações ou escolha uma ferramenta disponível.',
        space: 'Seus trabalhos e preferências ficam reunidos aqui.',
        help: 'Encontre uma explicação, um exemplo ou um caminho para pedir ajuda.',
        community: 'Consulte os espaços disponíveis para este perfil. Publicar é uma escolha.',
      }
}
