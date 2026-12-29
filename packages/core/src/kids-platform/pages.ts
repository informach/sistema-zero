import type { AgeBand } from '../age-bands'

const COPY: Record<AgeBand, { create: string; help: string; community: string }> = {
  faisca: {
    create:
      'Escolha uma: desenhar, montar, criar um jogo, ter uma ideia, fazer música ou usar o computador.',
    help: 'Escolha uma imagem ou um assunto. Você pode ouvir a explicação e chamar alguém para ajudar.',
    community:
      'Veja uma criação escolhida com ajuda. Você não precisa publicar nem conversar para aprender.',
  },
  explorador: {
    create: 'Veja o que cada ferramenta faz. Escolha uma, mude uma parte e teste.',
    help: 'Veja um exemplo e siga os passos. Depois você pode mudar uma escolha.',
    community:
      'Conheça as criações selecionadas do mural. A equipe acompanha o que é compartilhado.',
  },
  construtor: {
    create: 'Combine as partes de uma ideia pequena. Teste uma regra e revise sua criação.',
    help: 'Procure a parte que precisa resolver e teste no seu projeto.',
    community:
      'Mostre uma escolha do seu projeto e comente algo que ajude quem criou. A equipe acompanha as publicações.',
  },
  inventor: {
    create: 'Divida o projeto em partes, investigue uma hipótese e guarde o resultado do teste.',
    help: 'Ache o problema, veja um exemplo e teste uma solução de cada vez.',
    community:
      'Compartilhe uma versão e explique o que testou. Uma dúvida ou sugestão específica ajuda a conversa.',
  },
  arquiteto: {
    create: 'Integre componentes, compare soluções e revise o conjunto com critérios.',
    help: 'Compare caminhos e revise uma decisão com um critério.',
    community:
      'Apresente decisões e critérios do projeto. Compare soluções com respeito e dê crédito às referências.',
  },
  visionario: {
    create: 'Defina o propósito, o público e uma primeira versão viável para o seu projeto.',
    help: 'Encontre uma referência para o que você está fazendo agora.',
    community:
      'Apresente a intenção e as escolhas de uma versão. Escolha o que quer compartilhar; publicar é opcional.',
  },
  realizador: {
    create:
      'Parta de um objetivo real. Crie uma versão possível e use exemplos ou fundamentos conforme precisar.',
    help: 'Comece pelo fundamento ou pelo problema que precisa resolver.',
    community:
      'Troque experiências com outros participantes adultos. Apresente contexto, decisões e referências; publicar é opcional.',
  },
}

export function kidsPageCopy(band: AgeBand | null) {
  return band
    ? COPY[band]
    : {
        create: 'Encontre suas criações ou escolha uma ferramenta disponível.',
        help: 'Encontre uma explicação, um exemplo ou um caminho para pedir ajuda.',
        community: 'Consulte os espaços disponíveis para este perfil. Publicar é uma escolha.',
      }
}
