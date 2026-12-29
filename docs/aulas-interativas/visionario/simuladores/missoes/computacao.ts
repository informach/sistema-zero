/** Computação do Visionário (15 a 17 anos), na equipe de dados do festival: versões, evidência e relatório. */
import {
  arquivo,
  folha,
  type Missao,
  type Parada,
  pasta,
} from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  apresentar,
  desenhar,
  escrever,
  fonte,
  mandar,
  pesquisar,
  tabela,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

/** Os detalhes de um arquivo: tamanho, quando mudou, quem mudou e a situação dele. */
const info = (size: string, when: string, who: string, status?: string) => ({
  info: { size, when, who, ...(status ? { status } : {}) },
})
const versao = (id: string, when: string, size: string, who: string, body: string) => ({
  id,
  when,
  size,
  who,
  body,
})

/* ══ 1. A versão que volta ══ */

const aVersaoQueVolta: Missao = {
  nome: 'A versão que volta',
  fala: 'O relatório perdeu uma página. Volte à versão completa mais nova, sem apagar a de hoje.',
  dica: 'O histórico guarda cada versão com a hora, o tamanho e quem mudou.',
  apps: 'Arquivos, Texto',
  arquivos: [
    arquivo('texto', 'relatorio', 'Relatório da fila', 'O que medimos.~A tabela.~A conclusão.', {
      ...info('3 páginas', 'hoje, 10:02', 'Debinha'),
      versions: [
        versao(
          'dez',
          'hoje, 10:02',
          '3 páginas',
          'Debinha',
          'O que medimos.~A tabela.~A conclusão.',
        ),
        versao(
          'nove',
          'hoje, 9:15',
          '4 páginas',
          'Debinha',
          'O que medimos.~A tabela.~O gráfico.~A conclusão.',
        ),
        versao(
          'ontem',
          'ontem, 16:30',
          '4 páginas',
          'Dedé',
          'O que medimos.~A tabela.~O gráfico.~A conclusão, por escrever.',
        ),
        versao(
          'segunda',
          'segunda, 14:00',
          '2 páginas',
          'Debinha',
          'O que medimos.~A tabela, pela metade.',
        ),
      ],
    }),
    arquivo('tabela', 'tempo', 'Tempo na fila', '120 pessoas, das 14 às 18 horas.', {
      ...info('120 linhas', 'ontem, 16:30', 'Dedé'),
    }),
    arquivo('slides', 'apresentacao', 'Apresentação', 'Resultado da fila, em 6 telas.', {
      ...info('6 telas', 'segunda, 14:00', 'Debinha'),
    }),
    pasta('fotos', 'Fotos do festival', { info: { when: 'sábado, 20:10' } }),
  ],
  passos: [
    [
      'Ler o relatório de hoje',
      'Arquivos',
      'Abra Relatório da fila e veja que página está faltando.',
      'Leia o nome de cada página. O texto fala de um gráfico?',
      'abriu:relatorio',
    ],
    [
      'Restaurar a versão',
      'Arquivos',
      'Escolha o relatório, toque em Versões e restaure a versão completa mais nova.',
      'Toque em cada hora para ler como o relatório estava.',
      'versao:relatorio=nove',
    ],
    [
      'Conferir',
      '',
      'O gráfico voltou. Responda embaixo.',
      'Abra Versões outra vez e veja o que há na lista.',
      'respondeu',
    ],
  ],
  faz: ['abrir relatorio', 'versao:relatorio nove'],
  confere: [
    ['abriu:relatorio', 'sim', 'Falta abrir o relatório para ver o que ele perdeu.'],
    [
      'versao:relatorio',
      'nove',
      'O relatório ainda está sem o gráfico. Abra Versões.',
      {
        ontem:
          'Essa tem 4 páginas, mas a conclusão ainda não estava escrita. Há uma completa mais nova.',
        segunda: 'Essa tem só 2 páginas. O trabalho da semana se perderia.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'E a versão das 10:02, a que perdeu a página?',
      opcoes: ['Continua no histórico', 'Foi apagada', 'Virou outro arquivo'],
      certa: 0,
      dica: 'Restaurar não joga nada fora. Onde ficam as versões?',
      enganos: {
        'Foi apagada': 'Abra Versões: a das 10:02 continua na lista.',
        'Virou outro arquivo': 'O arquivo é um só. O que ele tem é uma lista de versões.',
      },
    },
  ],
  fim: 'A versão das 9:15 voltou, com o gráfico e a conclusão. A das 10:02 continua no histórico, caso alguém precise dela.',
}

const linhasRepetidas: Missao = {
  nome: 'As linhas repetidas',
  fala: 'A tabela tem 240 linhas, mas a equipe ouviu 120 pessoas. Descubra o que aconteceu e volte à versão certa.',
  dica: 'O tamanho é a primeira pista. O texto de cada versão explica o resto.',
  apps: 'Arquivos, Planilha',
  arquivos: [
    arquivo('tabela', 'tempo', 'Tempo na fila', '240 linhas. Cada pessoa aparece duas vezes.', {
      ...info('240 linhas', 'hoje, 11:20', 'Téo'),
      versions: [
        versao('repetida', 'hoje, 11:20', '240 linhas', 'Téo', 'Cada pessoa aparece duas vezes.'),
        versao('certa', 'hoje, 10:50', '120 linhas', 'Dedé', '120 pessoas, uma linha para cada.'),
        versao(
          'metade',
          'ontem, 17:40',
          '62 linhas',
          'Dedé',
          'Só as pessoas das 14 e das 15 horas.',
        ),
      ],
    }),
    arquivo('texto', 'registro', 'Registro da coleta', 'Ouvimos 120 pessoas, das 14 às 18 horas.', {
      ...info('1 página', 'ontem, 18:05', 'Debinha'),
    }),
  ],
  passos: [
    [
      'Ler o registro',
      'Arquivos',
      'Abra Registro da coleta e veja quantas pessoas a equipe ouviu.',
      'A tabela precisa ter uma linha para cada pessoa.',
      'abriu:registro',
    ],
    [
      'Voltar à versão certa',
      'Arquivos',
      'Em Tempo na fila, abra Versões e restaure a que bate com o registro.',
      'Leia o tamanho e o texto de cada versão.',
      'abriu:registro + versao:tempo=certa',
    ],
    [
      'Responder',
      '',
      'A tabela voltou a 120 linhas. Responda embaixo.',
      'Pense no que muda e no que não muda quando tudo se repete.',
      'respondeu',
    ],
  ],
  faz: ['abrir registro', 'versao:tempo certa'],
  confere: [
    ['abriu:registro', 'sim', 'Falta abrir Registro da coleta.'],
    [
      'versao:tempo',
      'certa',
      'A tabela ainda tem cada pessoa duas vezes. Abra Versões.',
      { metade: 'Essa só tem as duas primeiras horas. Faltam 58 pessoas.' },
    ],
  ],
  perguntas: [
    {
      texto: 'Com todas as linhas repetidas, o que a planilha mostraria errado?',
      opcoes: ['O número de pessoas', 'A média de espera', 'A maior espera'],
      certa: 0,
      dica: 'Some e divida com os valores em dobro. O que se cancela?',
      enganos: {
        'A média de espera': 'A soma dobra e o número de linhas também. A média fica igual.',
        'A maior espera': 'O maior valor é o mesmo, só aparece duas vezes.',
      },
    },
  ],
  fim: 'Com as linhas em dobro, a média fica igual, mas o relatório diria 240 pessoas. Um erro escondido parece certo até alguém conferir.',
}

const aEntregaCongelada: Missao = {
  nome: 'A entrega congelada',
  fala: 'O relatório vai para a prefeitura hoje, mas a equipe continua mexendo nele. Guarde em Entregas uma cópia que não muda.',
  dica: 'O nome da cópia precisa dizer que ela é a entregue e de que dia é.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    pasta('entregas', 'Entregas', { info: { when: 'dia 15' } }),
    arquivo('texto', 'relatorio', 'Relatório da fila', 'Espera média: 18 minutos. Em revisão.', {
      ...info('4 páginas', 'hoje, 11:40', 'Debinha', 'A equipe edita'),
    }),
    arquivo('texto', 'antigo', 'Relatório de teste', 'Só o modelo, sem dados.', {
      ...info('2 páginas', 'dia 10', 'Dedé'),
    }),
  ],
  passos: [
    [
      'Copiar para Entregas',
      'Arquivos',
      'Copie Relatório da fila e cole na pasta Entregas. O original fica com a equipe.',
      'Recortar tiraria o relatório de quem ainda está trabalhando nele.',
      'em:relatorio:entregas',
    ],
    [
      'Dar nome à entrega',
      'Arquivos',
      'Na pasta Entregas, mude o nome da cópia para Relatório entregue dia 22.',
      'Escolha a cópia e toque em Renomear.',
      'em:relatorio:entregas + tem:relatorio-entregue-dia-22:entregas',
    ],
    [
      'Responder',
      '',
      'A entrega está guardada. Responda embaixo.',
      'São dois arquivos agora. O que liga um ao outro?',
      'respondeu',
    ],
  ],
  faz: ['copiar relatorio', 'colar entregas', 'renomear:novo-1 Relatório entregue dia 22'],
  confere: [
    [
      'em:antigo:entregas',
      'nao',
      'O de teste não tem dados. A prefeitura espera o Relatório da fila.',
    ],
    ['em:relatorio:entregas', 'sim', 'A pasta Entregas ainda não tem o Relatório da fila.'],
    [
      'em:relatorio:pc',
      'sim',
      'O relatório saiu de Este PC, e a equipe ainda precisa dele. Use Copiar.',
    ],
    [
      'tem:relatorio-entregue-dia-22:entregas',
      'sim',
      'O nome da cópia ainda não diz que é a entregue. Use Relatório entregue dia 22.',
    ],
  ],
  perguntas: [
    {
      texto: 'Amanhã a equipe corrige um número no original. E a cópia em Entregas?',
      opcoes: ['Fica como foi entregue', 'Muda junto', 'Some da pasta'],
      certa: 0,
      dica: 'Uma cópia é outro arquivo. Lembre da diferença entre cópia e link.',
      enganos: {
        'Muda junto': 'Isso aconteceria com um link. A cópia parou no tempo.',
        'Some da pasta': 'Mudar o original não apaga nada em Entregas.',
      },
    },
  ],
  fim: 'O original segue mudando, e a cópia mostra o que a prefeitura recebeu no dia 22. Se alguém perguntar, a equipe tem a prova.',
}

const quemMudouONumero: Missao = {
  nome: 'Quem mudou o número?',
  fala: 'Às 17 horas, a tabela diz 84 minutos de espera. Compare com o registro do portão e volte ao número medido.',
  dica: 'O histórico mostra quem mudou e quando. Ele serve para entender, e não para culpar.',
  apps: 'Arquivos, Texto, Planilha',
  arquivos: [
    arquivo('texto', 'portao', 'Registro do portão', 'Às 17 horas, espera de 24 minutos.', {
      ...info('1 página', 'ontem, 17:10', 'Portaria'),
    }),
    arquivo('tabela', 'espera', 'Espera por hora', '16 horas: 21. 17 horas: 84.', {
      ...info('4 linhas', 'hoje, 14:10', 'Téo'),
      versions: [
        versao('tres', 'hoje, 14:10', '4 linhas', 'Téo', '16 horas: 21. 17 horas: 84.'),
        versao('dois', 'hoje, 11:00', '4 linhas', 'Dedé', '16 horas: 21. 17 horas: 24.'),
        versao('um', 'ontem, 16:40', '3 linhas', 'Dedé', '16 horas: 21. 17 horas: sem medir.'),
      ],
    }),
  ],
  passos: [
    [
      'Ler o registro do portão',
      'Arquivos',
      'Abra Registro do portão e veja quanto foi a espera das 17 horas.',
      'O registro foi feito na hora, por quem estava lá.',
      'abriu:portao',
    ],
    [
      'Voltar ao número medido',
      'Arquivos',
      'Em Espera por hora, abra Versões e restaure a que bate com o registro.',
      'Compare o número das 17 horas em cada versão.',
      'abriu:portao + versao:espera=dois',
    ],
    [
      'Decidir',
      '',
      'A tabela voltou a 24 minutos. Pense em como falar com Téo e responda embaixo.',
      'Um 8 no lugar de um 2 pode ser só um dedo na tecla errada.',
      'respondeu',
    ],
  ],
  faz: ['abrir portao', 'versao:espera dois'],
  confere: [
    ['abriu:portao', 'sim', 'Falta abrir Registro do portão. Ele é a medida original.'],
    [
      'versao:espera',
      'dois',
      'A tabela ainda diz 84 minutos. Abra Versões.',
      { um: 'Nessa, as 17 horas ainda não tinham sido medidas. Procure a que diz 24.' },
    ],
  ],
  perguntas: [
    {
      texto: 'Como avisar Téo?',
      opcoes: [
        'Mostrar o registro e o que você corrigiu',
        'Tirar Téo da equipe',
        'Corrigir e não contar',
      ],
      certa: 0,
      dica: 'O que ajuda a equipe a não repetir o erro?',
      enganos: {
        'Tirar Téo da equipe':
          'Foi um número trocado, e o histórico resolveu. Conversar ensina mais.',
        'Corrigir e não contar': 'Sem saber, Téo pode usar o número errado em outro lugar.',
      },
    },
  ],
  fim: 'O registro diz 24, e a versão das 11 horas também. Mostrar a medida e a correção deixa a equipe mais forte que procurar um culpado.',
}

const duasCopias: Missao = {
  nome: 'Duas cópias em dois lugares',
  fala: 'Os dados da fila só existem em Este PC. Guarde uma cópia na Nuvem e outra no Disco externo.',
  dica: 'Um computador pode quebrar e uma conta pode falhar. Os dois no mesmo dia é bem mais raro.',
  apps: 'Arquivos, Planilha, Lixeira',
  arquivos: [
    pasta('disco', 'Disco externo', { info: { when: 'dia 8' } }),
    arquivo('tabela', 'dados', 'Dados da fila', '120 pessoas, das 14 às 18 horas.', {
      ...info('120 linhas', 'hoje, 12:00', 'Dedé', 'Sem cópia'),
    }),
    arquivo('imagem', 'rascunho', 'Rascunho do ícone', '', {
      art: 'relogio',
      ...info('40 KB', 'ontem, 15:20', 'Debinha'),
    }),
  ],
  passos: [
    [
      'Copiar para a Nuvem',
      'Arquivos',
      'Copie Dados da fila e cole na Nuvem.',
      'O arquivo que não dá para refazer vem primeiro.',
      'em:dados:nuvem',
    ],
    [
      'Copiar para o Disco externo',
      'Arquivos',
      'Agora cole outra cópia na pasta Disco externo.',
      'O que você copiou continua na mão. Dá para colar de novo.',
      'em:dados:nuvem + em:dados:disco',
    ],
    [
      'Responder',
      '',
      'São três: a de Este PC e duas cópias. Responda embaixo.',
      'Pense no dia em que alguém apaga o arquivo sem querer.',
      'respondeu',
    ],
  ],
  faz: ['copiar dados', 'colar nuvem', 'copiar dados', 'colar disco'],
  confere: [
    ['em:dados:nuvem', 'sim', 'Falta a cópia de Dados da fila na Nuvem.'],
    ['em:dados:disco', 'sim', 'Falta a cópia de Dados da fila no Disco externo.'],
    ['em:dados:pc', 'sim', 'Os dados saíram de Este PC. Use Copiar, e não Recortar.'],
  ],
  perguntas: [
    {
      texto:
        'Algumas nuvens apagam na hora o que você apaga no computador. O que protege os dados?',
      opcoes: ['A cópia no Disco externo', 'A cópia que se apaga junto', 'Um nome mais claro'],
      certa: 0,
      dica: 'Qual das cópias não fica ligada ao computador?',
      enganos: {
        'A cópia que se apaga junto': 'Se ela some junto, não sobra nada. Isso é sincronizar.',
        'Um nome mais claro': 'Nome bom ajuda a achar. Ele não traz de volta o que sumiu.',
      },
    },
  ],
  fim: 'Sincronizar deixa tudo igual, até o erro. Cópia de segurança fica separada. Com uma na Nuvem e uma no disco, a equipe aguenta um acidente.',
}

const oFormatoParaCadaUm = mandar({
  nome: 'O formato para cada um',
  fala: 'A universidade quer refazer as contas da fila. Mande o arquivo que permite calcular de novo.',
  dica: 'O mesmo resultado pode ser um texto, uma figura ou uma tabela. Só um deles dá para calcular.',
  para: 'Laboratório da universidade',
  apps: 'Mensagens, Arquivos, Planilha',
  arquivos: [
    arquivo('imagem', 'grafico', 'Gráfico da fila', '', {
      art: 'grafico',
      ...info('400 KB', 'hoje, 9:30', 'Debinha'),
    }),
    arquivo(
      'tabela',
      'dados',
      'Dados da fila',
      '120 linhas: hora da chegada, hora da entrada e espera.',
      {
        ...info('120 linhas', 'hoje, 9:10', 'Dedé'),
      },
    ),
    arquivo('texto', 'resumo', 'Resumo da fila', 'A espera média foi de 18 minutos.', {
      ...info('1 página', 'hoje, 9:45', 'Debinha'),
    }),
  ],
  certo: 'dados',
  escolher: [
    'Leia o que há em cada arquivo. Em Mensagens, anexe o que deixa a universidade refazer a média.',
    'Para achar uma média, é preciso ter cada valor.',
  ],
  recado: 'Segue a tabela com as 120 esperas, uma por linha.',
  escrever: [
    'Escreva um recado que diga o que há em cada linha da tabela e envie.',
    'Quem recebe não estava na coleta. O que cada linha conta?',
  ],
  ficam: {
    grafico:
      'O gráfico mostra o resultado, mas não guarda cada valor. Não dá para refazer a conta.',
    resumo: 'O resumo já traz a média pronta. A universidade quer calcular.',
  },
  perguntas: [
    {
      texto: 'E o jornal, que só quer mostrar o resultado na página?',
      opcoes: ['Recebe o gráfico', 'Recebe a tabela', 'Não recebe nada'],
      certa: 0,
      dica: 'O jornal não vai calcular. Ele vai publicar.',
      enganos: {
        'Recebe a tabela': 'O jornal teria que montar a figura. O gráfico já está pronto.',
        'Não recebe nada': 'O resultado é público. Falta só escolher o formato.',
      },
    },
  ],
  fim: 'A tabela serve para calcular, o gráfico para mostrar e o texto para explicar. O formato certo depende do que a pessoa vai fazer.',
})

const dadosQueIdentificam = mandar({
  nome: 'Dados que identificam',
  fala: 'Uma revista pediu as respostas da pesquisa. Mande o que ela precisa sem revelar quem respondeu.',
  dica: 'Dado pessoal é o que aponta para alguém: nome, telefone, endereço. A lei protege esses dados.',
  para: 'Revista de ciência',
  apps: 'Mensagens, Arquivos, Planilha',
  arquivos: [
    arquivo('tabela', 'completa', 'Respostas completas', 'Nome, telefone, idade, hora e espera.', {
      ...info('120 linhas', 'hoje, 8:20', 'Dedé', 'Só a equipe'),
    }),
    arquivo('tabela', 'semnome', 'Respostas sem nome', 'Faixa de idade, hora e espera.', {
      ...info('120 linhas', 'hoje, 8:50', 'Debinha'),
    }),
    arquivo('tabela', 'telefones', 'Lista do sorteio', 'Nome e telefone de cada pessoa.', {
      ...info('120 linhas', 'sábado, 18:30', 'Dedé', 'Só a equipe'),
    }),
  ],
  certo: 'semnome',
  escolher: [
    'Leia as colunas de cada tabela. Anexe a que tem as respostas e não aponta para ninguém.',
    'Pergunte de cada coluna: com ela, dá para achar a pessoa?',
  ],
  recado: 'Seguem as respostas, sem nome e sem telefone.',
  escrever: [
    'Escreva um recado que conte o que foi tirado da tabela e envie.',
    'Dizer o que saiu evita que a revista pense que faltou.',
  ],
  ficam: {
    completa:
      'Essa tem nome e telefone. As pessoas responderam para a equipe, e não para a revista.',
    telefones: 'Essa só tem dados pessoais e nenhuma resposta.',
  },
  perguntas: [
    {
      texto: 'Por que a tabela traz a faixa de idade, e não o dia do aniversário?',
      opcoes: [
        'Data exata ajuda a achar a pessoa',
        'A faixa ocupa menos espaço',
        'Ninguém sabe o aniversário',
      ],
      certa: 0,
      dica: 'Quantas pessoas na praça fazem aniversário no mesmo dia que você?',
      enganos: {
        'A faixa ocupa menos espaço': 'A diferença de tamanho é mínima. Pense em quem respondeu.',
        'Ninguém sabe o aniversário': 'Amigos e redes sabem. É isso que torna a data uma pista.',
      },
    },
  ],
  fim: 'A revista recebeu as 120 respostas, e ninguém foi exposto. Tirar o nome é o começo: hora, idade e bairro juntos também podem apontar alguém.',
})

const oPrazoDosDados: Missao = {
  nome: 'O prazo dos dados',
  fala: 'O sorteio acabou, e a lista com telefones já cumpriu o papel. Feche o acesso às respostas e apague a lista.',
  dica: 'A lei pede um motivo para guardar dado pessoal. Quando o motivo acaba, o dado sai.',
  apps: 'Arquivos, Planilha, Lixeira',
  arquivos: [
    arquivo('tabela', 'telefones', 'Lista do sorteio', 'Nome e telefone de 120 pessoas.', {
      ...info('120 linhas', 'sábado, 18:30', 'Dedé', 'Sorteio já feito'),
    }),
    arquivo('tabela', 'respostas', 'Respostas completas', 'Nome, idade, hora e espera.', {
      folder: 'nuvem',
      ...info('120 linhas', 'hoje, 8:20', 'Você', 'A equipe pode mudar'),
    }),
    arquivo('texto', 'relatorio', 'Relatório da fila', 'Espera média: 18 minutos, sem nomes.', {
      ...info('4 páginas', 'hoje, 11:40', 'Debinha'),
    }),
  ],
  passos: [
    [
      'Fechar o acesso',
      'Arquivos',
      'Na Nuvem, escolha Respostas completas, toque em Compartilhar e deixe só para você.',
      'A análise acabou. Quem ainda precisa ver os nomes?',
      'acesso:respostas=Só eu',
    ],
    [
      'Apagar a lista',
      'Arquivos',
      'Em Este PC, exclua a Lista do sorteio.',
      'Leia a situação dela: o sorteio já aconteceu.',
      'acesso:respostas=Só eu + em:telefones:lixo',
    ],
    [
      'Responder',
      '',
      'A lista saiu de Este PC. Responda embaixo.',
      'Abra a Lixeira e veja o que ela ainda deixa fazer.',
      'respondeu',
    ],
  ],
  faz: ['acesso:respostas Só eu', 'excluir telefones'],
  confere: [
    ['em:relatorio:lixo', 'nao', 'O relatório não tem nomes e a equipe usa. Traga da Lixeira.'],
    [
      'em:respostas:lixo',
      'nao',
      'As respostas ainda servem para conferir. O pedido é só fechar o acesso.',
    ],
    [
      'acesso:respostas',
      'Só eu',
      'Respostas completas ainda está aberta para a equipe.',
      {
        Leitura: 'Quem lê já vê os nomes. Deixe só para você.',
        Edição: 'Assim a equipe lê e ainda muda. Deixe só para você.',
      },
    ],
    ['em:telefones:lixo', 'sim', 'A Lista do sorteio ainda está em Este PC.'],
  ],
  perguntas: [
    {
      texto: 'A lista está na Lixeira. Os telefones já sumiram?',
      opcoes: ['Não, ainda dá para restaurar', 'Sim, para sempre', 'Sim, menos os da Nuvem'],
      certa: 0,
      dica: 'O que o botão da Lixeira oferece fazer com um arquivo?',
      enganos: {
        'Sim, para sempre': 'Abra a Lixeira: a lista está lá, e dá para restaurar.',
        'Sim, menos os da Nuvem': 'A lista não estava na Nuvem. Ela está na Lixeira.',
      },
    },
  ],
  fim: 'O acesso fechou e a lista saiu. Mas ela só some quando a Lixeira é esvaziada. Guardar menos dado pessoal é a melhor proteção.',
}

const oNumeroDoAssistente = escrever({
  nome: 'O número que ninguém mediu',
  fala: 'Um assistente automático escreveu o resumo da fila. Confira o número dele com a tabela e escreva a versão certa.',
  dica: 'Um texto bem escrito pode trazer um número inventado. Quem assina responde por ele.',
  titulo: 'Resumo da fila, conferido',
  arquivo: 'Resumo conferido',
  apps: 'Texto, Arquivos, Planilha',
  arquivos: [
    arquivo(
      'texto',
      'automatico',
      'Resumo automático',
      'O público esperou em média 28 minutos, segundo a pesquisa com 120 pessoas.',
      { ...info('1 página', 'hoje, 13:00', 'Assistente automático') },
    ),
    arquivo('tabela', 'dados', 'Dados da fila', '120 pessoas. Espera média: 18 minutos.', {
      ...info('120 linhas', 'ontem, 16:30', 'Dedé'),
    }),
  ],
  antes: {
    passos: [
      [
        'Comparar os dois',
        'Arquivos',
        'Abra Resumo automático e Dados da fila. Compare os números de cada um.',
        'São dois números em cada arquivo. Um par bate e o outro não.',
        'abriu:automatico + abriu:dados',
      ],
    ],
    faz: ['abrir automatico', 'abrir dados'],
    confere: [
      ['abriu:automatico', 'sim', 'Falta abrir o Resumo automático.'],
      ['abriu:dados', 'sim', 'Falta abrir Dados da fila, que é a medida da equipe.'],
    ],
  },
  linhas: [
    [
      'Resultado: ',
      'Na primeira linha, escreva a espera média que está nos dados.',
      'Use o número da tabela, e diga quantas pessoas responderam.',
      'espera média de 18 minutos, com 120 pessoas.',
    ],
    [
      'Como foi feito: ',
      'Na segunda linha, conte que o assistente fez o rascunho e que você conferiu.',
      'Quem lê tem o direito de saber que parte veio de uma máquina.',
      'rascunho de um assistente automático, conferido com a tabela.',
    ],
  ],
  perguntas: [
    {
      texto: 'De onde veio o 28?',
      opcoes: ['O assistente errou, e parecia certo', 'A tabela mudou', 'Eram outras pessoas'],
      certa: 0,
      dica: 'Os dois falam das mesmas 120 pessoas. A tabela é de ontem.',
      enganos: {
        'A tabela mudou': 'A tabela é de ontem, antes do resumo.',
        'Eram outras pessoas': 'Os dois arquivos falam da mesma pesquisa, com 120 pessoas.',
      },
    },
  ],
  fim: 'O texto automático estava bem escrito, com um número que ninguém mediu. Conferir na fonte e contar como foi feito é parte do trabalho.',
})

/* ══ 2. Dado ou opinião? ══ */

const dadoOuOpiniao = pesquisar({
  nome: 'Dado ou opinião?',
  fala: 'Quanto tempo se espera na fila? Separe o que foi medido do que é opinião e conclua com duas fontes.',
  dica: 'Dado dá para conferir: alguém mediu, em um dia, com um número de pessoas.',
  busca: 'tempo na fila',
  paginas: [
    fonte({
      id: 'organizacao',
      titulo: 'Tempo médio na fila: 18 minutos',
      quem: 'Organização do festival',
      quando: 'Dia 22',
      texto: 'Medimos a espera de 120 pessoas, das 14 às 18 horas. A média foi de 18 minutos.',
      origem: 'organizacao',
      busca: 'tempo fila espera media minutos',
      sabe: 'Mediu 120 pessoas',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'comentario',
      titulo: 'A fila é interminável',
      quem: 'Comentário no mural',
      quando: 'Dia 22',
      texto: 'Fiquei horas na fila. Nunca mais volto nesse festival!',
      origem: 'mural',
      busca: 'tempo fila interminavel horas',
      sabe: 'Conta o que sentiu',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'laboratorio',
      titulo: 'Filas do festival em números',
      quem: 'Laboratório de dados',
      quando: 'Dia 23',
      texto: 'Cronometramos dois horários: às 15 horas, 16 minutos; às 17 horas, 21 minutos.',
      origem: 'laboratorio',
      busca: 'tempo fila numeros festival minutos',
      sabe: 'Cronometrou a fila',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'passe',
      titulo: 'Fure a fila com o passe',
      quem: 'Bilheteria rápida',
      quando: 'Dia 22',
      texto: 'A fila demora mais de uma hora. Compre o passe e entre na frente.',
      origem: 'bilheteria',
      busca: 'tempo fila passe comprar',
      sabe: 'Quer vender o passe',
      resto: { ad: true },
    }),
  ],
  separar: {
    passo: [
      'Separar dado e opinião',
      'Leia “A fila é interminável”. Isso é um dado ou uma opinião? Responda embaixo.',
      'A página diz quantos minutos, com quantas pessoas e em que horário?',
    ],
    pergunta: {
      texto: '“A fila é interminável” é o quê?',
      opcoes: ['Uma opinião', 'Um dado', 'Um anúncio'],
      certa: 0,
      dica: 'Dá para conferir com um relógio o que a frase diz?',
      enganos: {
        'Um dado': 'Dado tem medida. “Interminável” conta como a pessoa se sentiu.',
        'Um anúncio': 'A página não vende nada. Ela reclama.',
      },
    },
  },
  certas: ['organizacao', 'laboratorio'],
  citar: 'Agora cite as duas páginas que mediram a espera e contam como mediram.',
  ondeOlhar: 'Veja a linha Como sabe? em cada página.',
  falta: 'Cite as duas páginas que mediram a fila com um relógio.',
  porque: {
    comentario: 'A pessoa conta o que sentiu. A opinião vale, mas não é uma medida.',
    passe: 'Quem vende o passe ganha se a fila parecer enorme. A página não mostra medida.',
  },
  perguntas: [
    {
      texto: 'Que conclusão os dados permitem?',
      opcoes: [
        'À tarde, a espera média ficou entre 16 e 21 min',
        'Todo mundo espera uma hora',
        'A fila do festival não existe',
      ],
      certa: 0,
      dica: 'Junte os números das duas fontes que você citou.',
      enganos: {
        'Todo mundo espera uma hora': 'Esse número é do anúncio, e ninguém mediu.',
        'A fila do festival não existe': 'As duas medidas mostram espera. O que muda é o tamanho.',
      },
    },
  ],
  fim: 'Uma fonte achou 18 minutos e a outra, entre 16 e 21. As medidas combinam. A opinião mostra que esperar incomoda, e isso também importa.',
})

const mediramAMesmaCoisa = pesquisar({
  nome: 'Mediram a mesma coisa?',
  fala: 'Uma página diz 18 minutos e outra diz 35. Descubra o que cada uma mediu e cite as duas que mediram o mesmo trecho.',
  dica: 'Antes de comparar números, veja onde a medida começa e onde termina.',
  busca: 'espera na entrada do festival',
  paginas: [
    fonte({
      id: 'organizacao',
      titulo: 'Entrada em 18 minutos',
      quem: 'Organização do festival',
      quando: 'Dia 22',
      texto: 'Contamos do fim da fila até o portão, com 120 pessoas.',
      origem: 'organizacao',
      busca: 'espera entrada festival fila portao',
      sabe: 'Cronometrou no local',
      fatos: { Trecho: 'Da fila ao portão' },
    }),
    fonte({
      id: 'transito',
      titulo: 'Leva 35 minutos para entrar',
      quem: 'Boletim do trânsito',
      quando: 'Dia 22',
      texto: 'Contamos do estacionamento até o palco, com 40 pessoas.',
      origem: 'transito',
      busca: 'espera entrada festival estacionamento palco',
      sabe: 'Cronometrou no local',
      fatos: { Trecho: 'Do carro ao palco' },
    }),
    fonte({
      id: 'laboratorio',
      titulo: 'A espera no portão, hora a hora',
      quem: 'Laboratório de dados',
      quando: 'Dia 23',
      texto: 'Contamos do fim da fila até o portão. Às 15 horas, 16 minutos; às 17, 21.',
      origem: 'laboratorio',
      busca: 'espera entrada festival portao hora',
      sabe: 'Cronometrou no local',
      fatos: { Trecho: 'Da fila ao portão' },
    }),
    fonte({
      id: 'debate',
      titulo: '18 ou 35? Alguém está mentindo',
      quem: 'Página de debates',
      quando: 'Dia 23',
      texto: 'Os números não batem. Só pode ser mentira de um dos dois.',
      origem: 'debates',
      busca: 'espera entrada festival mentira numeros',
      sabe: 'Comparou só os títulos',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['organizacao', 'laboratorio'],
  citar: 'Leia a linha Trecho. Cite as duas páginas que mediram do fim da fila até o portão.',
  ondeOlhar: 'O título não diz o trecho. Ele está dentro da página.',
  falta: 'Cite as duas páginas que mediram da fila ao portão.',
  porque: {
    transito: 'Essa mediu do estacionamento ao palco. O caminho é maior.',
    debate: 'Essa não mediu. Ela só comparou os títulos.',
  },
  perguntas: [
    {
      texto: 'Então o 35 está errado?',
      opcoes: ['Não, ele mede outro trecho', 'Sim, o certo é 18', 'Não dá para saber nada'],
      certa: 0,
      dica: 'O que acontece entre o estacionamento e o fim da fila?',
      enganos: {
        'Sim, o certo é 18': 'Os dois números estão certos, cada um para o seu trecho.',
        'Não dá para saber nada': 'As páginas dizem onde a medida começa e termina. Compare.',
      },
    },
  ],
  fim: 'Da fila ao portão são 18 minutos. Do carro ao palco, 35. Dois números diferentes podem estar certos, porque respondem a perguntas diferentes.',
})

const causaOuCoincidencia = pesquisar({
  nome: 'Causa ou coincidência?',
  fala: 'Um portal diz que vender sorvete aumenta a fila. Investigue o que sobe junto e o que causa o quê.',
  dica: 'Duas coisas podem subir juntas por causa de uma terceira.',
  busca: 'sorvete e fila',
  paginas: [
    fonte({
      id: 'portal',
      titulo: 'Sorvete aumenta a fila, dizem dados',
      quem: 'Portal Notícia Já',
      quando: 'Dia 23',
      texto: 'Nas horas em que mais se vende sorvete, a fila é maior. Proíbam o sorvete!',
      origem: 'portal',
      busca: 'sorvete fila aumenta',
      sabe: 'Juntou dois gráficos',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'bilheteria',
      titulo: 'Público, fila e sorvete por hora',
      quem: 'Bilheteria do festival',
      quando: 'Dia 22',
      texto: 'Às 11 horas, pouca gente, pouca fila, pouco sorvete. Às 16, os três são altos.',
      origem: 'bilheteria',
      busca: 'sorvete fila publico hora',
      sabe: 'Contou o público',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'tempo',
      titulo: 'Calor leva gente à praça',
      quem: 'Estação do tempo',
      quando: 'Dia 22',
      texto: 'Das 14 às 17 horas fez 30 graus, e a praça recebeu o triplo de visitantes.',
      origem: 'estacao',
      busca: 'sorvete fila calor publico praca',
      sabe: 'Mediu e contou',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'sorveteria',
      titulo: 'O melhor sorvete da fila',
      quem: 'Sorveteria Polo',
      quando: 'Dia 22',
      texto: 'Está na fila? Peça o seu pelo celular!',
      origem: 'sorveteria',
      busca: 'sorvete fila pedir',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['bilheteria', 'tempo'],
  citar: 'Cite as duas páginas que mediram alguma coisa e ajudam a explicar por que os dois sobem.',
  ondeOlhar: 'Procure uma causa que faça crescer a fila e o sorvete ao mesmo tempo.',
  falta: 'Cite as duas páginas com medidas do público e do calor.',
  porque: {
    portal: 'O portal viu os dois subirem juntos e pulou para a causa. Ele não testou nada.',
    sorveteria: 'A sorveteria quer vender. Ela não explica a fila.',
  },
  perguntas: [
    {
      texto: 'O que explica as duas subidas?',
      opcoes: [
        'O calor traz mais gente',
        'O sorvete faz a fila crescer',
        'A fila faz o calor aumentar',
      ],
      certa: 0,
      dica: 'Com mais gente na praça, o que acontece com a fila? E com a venda?',
      enganos: {
        'O sorvete faz a fila crescer':
          'Sem sorvete, o calor ainda traria gente. A fila continuaria.',
        'A fila faz o calor aumentar': 'O calor vem do tempo. A causa não pode ser a fila.',
      },
    },
  ],
  fim: 'Fila e sorvete sobem juntos porque o calor enche a praça. Subir junto se chama correlação. Para falar em causa, é preciso mais que isso.',
})

const tresPaginasUmaFonte = pesquisar({
  nome: 'Três páginas, uma fonte só',
  fala: 'Muitas páginas repetem o tempo da fila. Descubra quem mediu e cite duas fontes que não copiam uma da outra.',
  dica: 'Repetir não é confirmar. Siga cada número até quem o mediu.',
  busca: 'fila 18 minutos',
  paginas: [
    fonte({
      id: 'organizacao',
      titulo: 'Relatório: 18 minutos de fila',
      quem: 'Organização do festival',
      quando: 'Dia 22',
      texto: 'Medimos 120 pessoas, das 14 às 18 horas. Média de 18 minutos.',
      origem: 'organizacao',
      busca: 'fila 18 minutos relatorio',
      sabe: 'Mediu 120 pessoas',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'gazeta',
      titulo: 'Fila de 18 minutos no festival',
      quem: 'Gazeta da cidade',
      quando: 'Dia 23',
      texto: 'Segundo a organização, a espera média foi de 18 minutos.',
      origem: 'organizacao',
      busca: 'fila 18 minutos festival',
      sabe: 'Copiou do relatório',
    }),
    fonte({
      id: 'radio',
      titulo: 'Público espera 18 minutos',
      quem: 'Rádio da cidade',
      quando: 'Dia 23',
      texto: 'O relatório da organização fala em 18 minutos de fila.',
      origem: 'organizacao',
      busca: 'fila 18 minutos publico',
      sabe: 'Copiou do relatório',
    }),
    fonte({
      id: 'laboratorio',
      titulo: 'Nossa medida da fila',
      quem: 'Laboratório de dados',
      quando: 'Dia 23',
      texto: 'Com outro cronômetro e outras 90 pessoas, achamos 19 minutos.',
      origem: 'laboratorio',
      busca: 'fila 18 minutos medida cronometro',
      sabe: 'Mediu outras 90',
      resto: { kind: 'relatorio' },
    }),
  ],
  certas: ['organizacao', 'laboratorio'],
  citar: 'Leia Como sabe? em cada página. Cite as duas que mediram, cada uma por conta própria.',
  ondeOlhar: 'Procure a expressão “segundo a organização”. Ela mostra quem copiou.',
  falta: 'Cite as duas páginas que fizeram a própria medida.',
  porque: {
    gazeta: 'A Gazeta copiou o relatório. Ela não mediu nada.',
    radio: 'A rádio leu o relatório da organização. É a mesma fonte outra vez.',
  },
  perguntas: [
    {
      texto: 'Três páginas dizem 18 minutos. São três provas?',
      opcoes: ['Não, é uma medida repetida', 'Sim, três é maioria', 'Sim, são jornais diferentes'],
      certa: 0,
      dica: 'Quantas pessoas com cronômetro existem por trás das três?',
      enganos: {
        'Sim, três é maioria': 'Se o relatório errou, as três erraram junto.',
        'Sim, são jornais diferentes': 'Os jornais são dois, mas o número saiu do mesmo relatório.',
      },
    },
  ],
  fim: 'Gazeta e rádio repetem a organização. A segunda prova é a do laboratório, com outras 90 pessoas e 19 minutos: medida nova, resultado parecido.',
})

const valeParaONosso = pesquisar({
  nome: 'Vale para o nosso festival?',
  fala: 'O nosso festival recebe 600 pessoas. Descubra se abrir um segundo portão ajuda, com estudos de festivais parecidos.',
  dica: 'Um resultado vale para o lugar onde foi medido. Procure lugares parecidos com o seu.',
  busca: 'segundo portão na fila',
  paginas: [
    fonte({
      id: 'lago',
      titulo: 'Dois portões na Festa do Lago',
      quem: 'Equipe da Festa do Lago',
      quando: 'Em maio',
      texto: 'Com o segundo portão, a fila foi de 20 para 12 minutos.',
      origem: 'lago',
      busca: 'segundo portao fila festa dois portoes',
      sabe: 'Mediu antes e depois',
      fatos: { Público: '500 pessoas' },
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'vale',
      titulo: 'Feira do Vale testa dois portões',
      quem: 'Escola técnica do Vale',
      quando: 'Em agosto',
      texto: 'Com o segundo portão, a espera foi de 15 para 9 minutos.',
      origem: 'escola',
      busca: 'segundo portao fila feira dois portoes',
      sabe: 'Mediu antes e depois',
      fatos: { Público: '700 pessoas' },
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'estadio',
      titulo: 'No estádio, segundo portão não mudou nada',
      quem: 'Estádio Central',
      quando: 'Em julho',
      texto: 'Já eram 20 portões. Com mais um, a fila ficou igual.',
      origem: 'estadio',
      busca: 'segundo portao fila estadio',
      sabe: 'Mediu antes e depois',
      fatos: { Público: '30.000 pessoas' },
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'catraca',
      titulo: 'Portão novo acaba com a fila',
      quem: 'Loja de catracas',
      quando: 'Este mês',
      texto: 'Compre um portão e diga adeus à fila. Funciona em qualquer lugar!',
      origem: 'loja',
      busca: 'segundo portao fila comprar catraca',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['lago', 'vale'],
  citar:
    'Compare o público de cada estudo com as 600 pessoas do nosso. Cite os dois mais parecidos.',
  ondeOlhar: 'A linha Público está dentro de cada página.',
  falta: 'Cite os dois estudos com público parecido com 600 pessoas.',
  porque: {
    estadio: 'O estádio recebe 30.000 pessoas e já tinha 20 portões. É outro caso.',
    catraca: 'A loja promete acabar com a fila em qualquer lugar, e não mostra medida.',
  },
  perguntas: [
    {
      texto: 'O que dá para esperar aqui, com o segundo portão?',
      opcoes: ['Uma fila cerca de 40% menor', 'Nenhuma fila', 'Nenhuma mudança'],
      certa: 0,
      dica: 'De 20 para 12 e de 15 para 9: que parte da espera saiu?',
      enganos: {
        'Nenhuma fila': 'Nos dois estudos a fila diminuiu, e não sumiu.',
        'Nenhuma mudança': 'Isso foi no estádio, que já tinha 20 portões.',
      },
    },
  ],
  fim: 'De 20 para 12 e de 15 para 9, a queda foi de 40% nas duas. Os lugares são parecidos com o nosso, então vale testar. E medir também aqui.',
})

const oDiaQueFaltou = pesquisar({
  nome: 'O dia que ficou de fora',
  fala: 'A manchete diz que a fila caiu pela metade. Veja os três dias do festival e descubra o que ela não contou.',
  dica: 'Quem escolhe os dias escolhe a história. Procure a série inteira.',
  busca: 'fila caiu pela metade',
  paginas: [
    fonte({
      id: 'manchete',
      titulo: 'Fila cai pela metade!',
      quem: 'Portal Notícia Já',
      quando: 'Dia 24',
      texto: 'Na sexta, a espera foi de 24 minutos. No domingo, só 12. Um sucesso!',
      origem: 'portal',
      busca: 'fila caiu cai metade',
      sabe: 'Usou dois dos três dias',
      fatos: { Dias: 'Sexta e domingo' },
    }),
    fonte({
      id: 'organizacao',
      titulo: 'A fila nos três dias',
      quem: 'Organização do festival',
      quando: 'Dia 24',
      texto: 'Sexta, 24 minutos. Sábado, 30. Domingo, 12.',
      origem: 'organizacao',
      busca: 'fila caiu metade dias espera',
      sabe: 'Mediu todos os dias',
      fatos: { Dias: 'Sexta, sábado e domingo' },
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'portaria',
      titulo: 'Movimento do portão no fim de semana',
      quem: 'Equipe da portaria',
      quando: 'Dia 24',
      texto: 'No domingo choveu e veio metade do público de sexta.',
      origem: 'portaria',
      busca: 'fila caiu metade portao domingo chuva',
      sabe: 'Contou os ingressos',
      fatos: { Dias: 'Sexta, sábado e domingo' },
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'fa',
      titulo: 'Eu falei que ia melhorar',
      quem: 'Comentário de leitor',
      quando: 'Dia 24',
      texto: 'Caiu pela metade, tá aí a prova. A equipe é genial.',
      origem: 'comentario',
      busca: 'fila caiu metade prova',
      sabe: 'Leu a manchete',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['organizacao', 'portaria'],
  citar: 'Leia a linha Dias. Cite as duas páginas que mostram os três dias.',
  ondeOlhar: 'A manchete compara dois dias. O que houve no outro?',
  falta: 'Cite as duas páginas que mostram sexta, sábado e domingo.',
  porque: {
    manchete: 'A manchete pulou o sábado, o pior dia. Ela não mostra a série inteira.',
    fa: 'A pessoa repetiu a manchete. Ela não mediu nada.',
  },
  perguntas: [
    {
      texto: 'Por que a fila de domingo foi menor?',
      opcoes: [
        'Choveu e veio metade do público',
        'A equipe trabalhou melhor',
        'Abriram outro portão',
      ],
      certa: 0,
      dica: 'A portaria conta o que mudou no domingo.',
      enganos: {
        'A equipe trabalhou melhor':
          'Pode ser, mas nenhuma página mediu isso. O público caiu pela metade.',
        'Abriram outro portão': 'Nenhuma página fala de portão novo.',
      },
    },
  ],
  fim: 'Foi de 24 para 30 e só então para 12, com chuva e metade do público. A manchete escolheu dois dias e deixou de fora o que atrapalhava.',
})

const oResumoDaBusca = pesquisar({
  nome: 'O resumo no topo da busca',
  fala: 'A busca mostra um resumo automático que fala em 45 minutos de fila. Confira nas páginas que ele diz ter lido.',
  dica: 'O resumo junta pedaços de páginas, e pode juntar errado. A fonte é que vale.',
  busca: 'quanto tempo de fila no festival',
  paginas: [
    fonte({
      id: 'resumo',
      titulo: 'Resumo automático: 45 minutos',
      quem: 'Assistente da busca',
      quando: 'Agora',
      texto: 'A fila do festival dura 45 minutos. Fontes: organização e laboratório.',
      origem: 'assistente',
      busca: 'quanto tempo fila festival resumo',
      sabe: 'Juntou outras páginas',
    }),
    fonte({
      id: 'organizacao',
      titulo: 'Tempo de fila no festival',
      quem: 'Organização do festival',
      quando: 'Dia 22',
      texto: 'Espera média de 18 minutos. O show de abertura dura 45 minutos.',
      origem: 'organizacao',
      busca: 'quanto tempo fila festival espera',
      sabe: 'Mediu 120 pessoas',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'laboratorio',
      titulo: 'Fila do festival, medida nossa',
      quem: 'Laboratório de dados',
      quando: 'Dia 23',
      texto: 'Achamos 19 minutos, com 90 pessoas.',
      origem: 'laboratorio',
      busca: 'quanto tempo fila festival medida',
      sabe: 'Mediu 90 pessoas',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'grupo',
      titulo: '45 minutos! Saiu na busca',
      quem: 'Mensagem encaminhada',
      quando: 'Sem data',
      texto: 'Nem vão, a fila é de 45 minutos. Repassem!',
      origem: 'mensagem',
      busca: 'quanto tempo fila festival 45',
      sabe: 'Leu o resumo',
      resto: { kind: 'encaminhada' },
    }),
  ],
  certas: ['organizacao', 'laboratorio'],
  citar: 'Abra as duas páginas que o resumo diz ter lido. Cite as que mediram a fila.',
  ondeOlhar: 'Procure o número 45 dentro delas e veja do que ele fala.',
  falta: 'Cite as duas páginas originais, e não quem as resumiu.',
  porque: {
    resumo: 'O resumo não mediu. Ele juntou pedaços e trocou um número.',
    grupo: 'A mensagem repete o resumo, sem conferir.',
  },
  perguntas: [
    {
      texto: 'De onde saiu o 45?',
      opcoes: ['Do tempo do show', 'Da medida do laboratório', 'Da média das duas fontes'],
      certa: 0,
      dica: 'Releia a página da organização até o fim.',
      enganos: {
        'Da medida do laboratório': 'O laboratório achou 19 minutos.',
        'Da média das duas fontes': 'A média de 18 e 19 é 18,5. O 45 está em outra frase.',
      },
    },
  ],
  fim: 'O 45 era a duração do show, e o resumo ligou o número à fila. Resumo automático ajuda a achar a página. Quem confirma é a página.',
})

const porQueIssoApareceu = pesquisar({
  nome: 'Por que isso apareceu para mim?',
  fala: 'O seu mural só mostra reclamações do festival. Descubra se todo mundo reclama ou se o mural escolheu isso para você.',
  dica: 'O mural não mostra tudo. Ele escolhe o que acha que vai prender você.',
  busca: 'como o mural escolhe',
  paginas: [
    fonte({
      id: 'ajuda',
      titulo: 'Como o mural escolhe o que você vê',
      quem: 'Central de ajuda do mural',
      quando: 'Este mês',
      texto: 'Mostramos mais do que você já tocou, comentou ou olhou por mais tempo.',
      origem: 'mural',
      busca: 'como mural escolhe mostra',
      sabe: 'Criou o mural',
    }),
    fonte({
      id: 'teste',
      titulo: 'Dois perfis, dois festivais',
      quem: 'Laboratório de dados',
      quando: 'Dia 24',
      texto:
        'Um perfil tocou em elogios e o outro, em queixas. Em um dia, cada um só via o seu lado.',
      origem: 'laboratorio',
      busca: 'como mural escolhe perfis teste',
      sabe: 'Testou dois perfis',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'todos',
      titulo: 'Todo mundo odiou o festival',
      quem: 'Comentário no mural',
      quando: 'Dia 24',
      texto: 'É só abrir o mural: ninguém gostou. Está todo mundo reclamando.',
      origem: 'comentario',
      busca: 'como mural escolhe todo mundo reclama',
      sabe: 'Olhou o próprio mural',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'curtidas',
      titulo: 'Apareça no topo do mural',
      quem: 'Loja de curtidas',
      quando: 'Este mês',
      texto: 'Pague e o mural escolhe você!',
      origem: 'loja',
      busca: 'como mural escolhe topo pagar',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['ajuda', 'teste'],
  citar: 'Cite a página que explica a regra do mural e a que testou essa regra.',
  ondeOlhar: 'Uma conta como funciona. A outra fez uma experiência com dois perfis.',
  falta: 'Cite quem explica a regra do mural e quem testou.',
  porque: {
    todos: 'A pessoa olhou só o próprio mural. É o mesmo problema que você está investigando.',
    curtidas: 'A loja vende curtidas. Ela não explica o que você vê.',
  },
  perguntas: [
    {
      texto: 'O seu mural só tem queixas. O que dá para concluir?',
      opcoes: [
        'Que você tocou mais em queixas',
        'Que ninguém gostou do festival',
        'Que o mural mostra tudo',
      ],
      certa: 0,
      dica: 'O que o teste dos dois perfis mostrou?',
      enganos: {
        'Que ninguém gostou do festival': 'O outro perfil só via elogios, no mesmo dia.',
        'Que o mural mostra tudo': 'A própria ajuda diz que ele escolhe.',
      },
    },
  ],
  fim: 'O mural mostra mais do que você já tocou, e parece que todo mundo pensa igual. Para saber a opinião do público, é preciso uma pesquisa.',
})

const duzentosComentarios = pesquisar({
  nome: 'Duzentos comentários iguais',
  fala: 'Em três minutos, 200 contas escreveram a mesma reclamação. Investigue se são 200 pessoas.',
  dica: 'Quantidade impressiona. Veja a hora, o texto e a idade das contas.',
  busca: 'comentários iguais no mural',
  paginas: [
    fonte({
      id: 'relatorio',
      titulo: 'O pico de comentários do dia 23',
      quem: 'Equipe do mural',
      quando: 'Dia 24',
      texto: 'Das 3:10 às 3:13 da madrugada chegaram 200 comentários com o mesmo texto.',
      origem: 'mural',
      busca: 'comentarios iguais mural pico',
      sabe: 'Leu o registro das horas',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'checagem',
      titulo: 'As contas nasceram no mesmo dia',
      quem: 'Agência de checagem',
      quando: 'Dia 25',
      texto: 'Das 200 contas, 194 foram criadas no dia 23 e nunca escreveram outra coisa.',
      origem: 'checagem',
      busca: 'comentarios iguais mural contas',
      sabe: 'Abriu cada conta',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'conta',
      titulo: 'PIOR FESTIVAL DO ANO',
      quem: 'Conta fila8841',
      quando: 'Dia 23, 3:11',
      texto: 'Pior festival do ano. Pior festival do ano. Compartilhem.',
      origem: 'conta',
      busca: 'comentarios iguais mural pior festival',
      sabe: 'Não conta',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'loja',
      titulo: 'Mil comentários por R$ 20',
      quem: 'Loja de curtidas',
      quando: 'Este mês',
      texto: 'Escolha o texto e receba mil comentários em minutos.',
      origem: 'loja',
      busca: 'comentarios iguais mural comprar',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['relatorio', 'checagem'],
  citar: 'Cite as duas páginas que investigaram as contas e as horas.',
  ondeOlhar: 'Uma olhou o relógio. A outra abriu as contas.',
  falta: 'Cite as duas páginas que investigaram os comentários.',
  porque: {
    conta: 'Essa é uma das contas investigadas. Ela não prova nada sobre as outras.',
    loja: 'O anúncio mostra que dá para comprar comentário. Mas ele não investigou este caso.',
  },
  perguntas: [
    {
      texto: 'O que os 200 comentários provam?',
      opcoes: [
        'Que alguém automatizou o envio',
        'Que 200 pessoas reclamaram',
        'Que o festival foi ruim',
      ],
      certa: 0,
      dica: 'Mesma frase, três minutos de madrugada, contas do mesmo dia.',
      enganos: {
        'Que 200 pessoas reclamaram': 'Quase todas as contas nasceram no dia e só escreveram isso.',
        'Que o festival foi ruim':
          'O número veio de um programa. Para saber do festival, ouça o público.',
      },
    },
  ],
  fim: 'Hora, texto e idade das contas mostram um envio automático. Muitos comentários podem vir de uma pessoa só. Volume não é opinião pública.',
})

/* ══ 3. O relatório da fila ══ */

const RELOGIO = folha(
  '22222222',
  '02111120',
  '00211200',
  '00033000',
  '00033000',
  '00233200',
  '02333320',
  '22222222',
)

const oRelatorioDaFila = tabela({
  nome: 'O relatório da fila',
  fala: 'Descubra quanto se espera à tarde. Depois, escolha a conclusão que cabe nos dados.',
  dica: 'As horas da manhã também estão na tabela. O pedido fala só da tarde.',
  titulo: 'A fila por horário',
  colunas: ['Horário', 'Pessoas', 'Minutos'],
  linhas: [
    ['10h', 12, 4],
    ['11h', 18, 8],
    ['14h', 32, 12],
    ['15h', 30, 15],
    ['16h', 28, 21],
    ['17h', 30, 24],
  ],
  coluna: 2,
  comandos: ['filtro', 'media', 'grafico'],
  usa: ['filtro', 'media', 'grafico'],
  filtro: { nome: 'a tarde', linhas: [2, 3, 4, 5] },
  perguntas: [
    {
      texto: 'Qual foi a espera média da tarde?',
      opcoes: ['14 minutos', '18 minutos', '72 minutos'],
      certa: 1,
      dica: 'Com o filtro ligado, a Média usa só as linhas que aparecem.',
      enganos: {
        '14 minutos': 'Essa é a média do dia todo. Ligue o filtro da tarde.',
        '72 minutos': 'Setenta e dois é a soma das quatro horas. Divida por 4.',
      },
      conta: (x) => `${[2, 3, 4, 5].reduce((t, i) => t + x.celula(i, 1), 0) / 4} minutos`,
    },
    {
      texto: 'O que os dados mostram?',
      opcoes: ['A espera cresce à tarde', 'De manhã não tem fila', 'A espera é igual o dia todo'],
      certa: 0,
      dica: 'Leia as barras na ordem das horas.',
      enganos: {
        'De manhã não tem fila': 'Tire o filtro: às 10 horas já se espera 4 minutos.',
        'A espera é igual o dia todo': 'Ela vai de 4 a 24 minutos. Olhe as barras.',
      },
    },
  ],
  fim: 'À tarde, a média é 18 minutos, e a espera sobe de 12 para 24. O filtro mudou a resposta: no dia todo, a média seria 14.',
})

const resultadoEmDois = apresentar({
  nome: 'O resultado em dois slides',
  fala: 'Mostre o resultado da fila em dois slides: o número que importa e o que ele significa.',
  dica: 'No primeiro, um número grande. No segundo, de onde ele saiu.',
  arquivo: 'Resultado da fila',
  art: 'relogio',
  slides: [
    [
      'O número que importa',
      'No primeiro slide, escreva a espera média e escolha a figura.',
      'A média da tarde foi de 18 minutos. Diga do que é o número.',
      '18 minutos de espera',
    ],
    [
      'O que ele significa',
      'No segundo, conte quantas pessoas foram medidas e em que parte do dia.',
      'Foram 120 pessoas, à tarde.',
      'É a média de 120 pessoas, medidas à tarde.',
    ],
  ],
  perguntas: [
    {
      texto: 'Por que contar que foram 120 pessoas?',
      opcoes: [
        'Para quem vê saber quanto confiar',
        'Para o slide ficar cheio',
        'Para dizer que a fila é grande',
      ],
      certa: 0,
      dica: 'E se fossem só 3 pessoas? Você confiaria igual?',
      enganos: {
        'Para o slide ficar cheio': 'Slide cheio atrapalha. A frase está ali por outro motivo.',
        'Para dizer que a fila é grande':
          'As 120 foram ouvidas ao longo da tarde, e não estavam juntas.',
      },
    },
  ],
  fim: 'O primeiro slide dá o número e o segundo diz de onde ele veio. Com os dois, quem assiste entende e pode conferir.',
})

const oIconeDeEspera = desenhar({
  nome: 'O ícone de espera',
  fala: 'Desenhe um ícone de espera para o relatório. Ele precisa ser entendido mesmo pequeno. Depois, salve e exporte.',
  dica: 'Pense em uma figura que todo mundo liga a esperar: um relógio, uma ampulheta, uma fila.',
  oque: 'o ícone',
  arquivo: 'Ícone de espera',
  arte: RELOGIO,
  cores: ['azul', 'verde', 'laranja'],
  minimo: 2,
  como: [
    'Desenhe um ícone que lembre espera, com duas cores ou mais.',
    'Comece pelo contorno. Depois, ponha dentro só o que ajuda a reconhecer.',
  ],
  perguntas: [
    {
      texto: 'Como saber se o ícone funciona?',
      opcoes: [
        'Mostrar pequeno, sem dizer o que é',
        'Perguntar se está bonito',
        'Contar quantas cores ele tem',
      ],
      certa: 0,
      dica: 'No relatório, o ícone aparece pequeno e ninguém está do lado para explicar.',
      enganos: {
        'Perguntar se está bonito':
          'Bonito e claro são coisas diferentes. Você precisa saber se entendem.',
        'Contar quantas cores ele tem': 'As cores ajudam, mas não provam que alguém entendeu.',
      },
    },
  ],
  fim: 'O projeto fica para ajustar e a imagem entra no relatório. Se alguém entende sem explicação, o ícone cumpriu o papel.',
})

const oGraficoParaAPergunta = tabela({
  nome: 'O gráfico para a pergunta',
  fala: 'O festival tem quatro portões. Ordene, compare as barras e descubra quanto o pior deles passa da média.',
  dica: 'Barras comparam grupos. Outras perguntas pedem outros gráficos.',
  titulo: 'A espera por portão',
  colunas: ['Portão', 'Minutos'],
  linhas: [
    ['Norte', 22],
    ['Sul', 14],
    ['Leste', 30],
    ['Oeste', 18],
  ],
  comandos: ['ordem', 'grafico', 'media'],
  usa: ['ordem', 'grafico', 'media'],
  perguntas: [
    {
      texto: 'Quantos minutos o Leste passa da média?',
      opcoes: ['8 minutos', '9 minutos', '16 minutos'],
      certa: 1,
      dica: 'Veja a média na planilha e compare com a primeira barra.',
      enganos: {
        '8 minutos': 'Oito é a distância até o Norte. Compare com a média.',
        '16 minutos': 'Dezesseis é a distância até o Sul, o menor.',
      },
      conta: (x) => `${x.celula(2) - x.soma() / 4} minutos`,
    },
    {
      texto: 'E para mostrar como a espera muda de hora em hora?',
      opcoes: ['Linha, na ordem das horas', 'Setores, a “pizza”', 'Barras, da maior para a menor'],
      certa: 0,
      dica: 'O tempo tem uma ordem. Que gráfico mostra subida e descida?',
      enganos: {
        'Setores, a “pizza”':
          'Setores mostram as partes de um total. Minutos de espera não somam um todo.',
        'Barras, da maior para a menor': 'Ordenar pelo tamanho embaralha as horas.',
      },
    },
  ],
  fim: 'A média é 21 e o Leste tem 30: 9 a mais. Barras comparam portões, linhas mostram o tempo e setores mostram partes de um todo.',
})

const oMesmoDadoDoisPublicos = escrever({
  nome: 'O mesmo dado, dois públicos',
  fala: 'A direção precisa decidir e o público precisa saber quando vir. Escreva uma linha para cada um, com o mesmo dado.',
  dica: 'A direção quer saber o que fazer. O público quer saber o que muda no dia dele.',
  titulo: 'A espera das 17 horas',
  arquivo: 'Recados da fila',
  arquivos: [
    arquivo(
      'texto',
      'resultado',
      'Resultado da fila',
      'Às 14 horas, espera de 12 minutos. Às 17 horas, 24. Há 1 portão aberto o dia todo.',
      { ...info('1 página', 'hoje, 9:45', 'Debinha') },
    ),
  ],
  antes: {
    passos: [
      [
        'Ler o resultado',
        'Arquivos',
        'Abra Resultado da fila e guarde os dois horários.',
        'Compare a espera do começo com a do fim da tarde.',
        'abriu:resultado',
      ],
    ],
    faz: ['abrir resultado'],
    confere: [['abriu:resultado', 'sim', 'Falta abrir Resultado da fila antes de escrever.']],
  },
  linhas: [
    [
      'Para a direção: ',
      'Escreva à direção o que os dados mostram e o que você propõe.',
      'Use o número das 17 horas e sugira uma mudança que caiba nele.',
      'às 17 horas a espera chega a 24 minutos. Abrir outro portão.',
    ],
    [
      'Para o público: ',
      'Escreva ao público a hora em que a fila é menor.',
      'Uma frase que ajude a pessoa a escolher quando chegar.',
      'chegue às 14 horas e espere só 12 minutos.',
    ],
  ],
  perguntas: [
    {
      texto: 'O que mudou de um recado para o outro?',
      opcoes: ['O que cada um pode fazer', 'O resultado da medida', 'O dia da pesquisa'],
      certa: 0,
      dica: 'A direção abre portões. O público escolhe a hora de chegar.',
      enganos: {
        'O resultado da medida': 'Os números são os mesmos. Você só escolheu qual destacar.',
        'O dia da pesquisa': 'Os dois recados vêm da mesma pesquisa.',
      },
    },
  ],
  fim: 'O dado é um só. Para a direção, ele vira proposta. Para o público, vira a hora de chegar. Escrever bem começa por saber quem lê.',
})

const causaEfeitoProposta = apresentar({
  nome: 'Causa, efeito e proposta',
  fala: 'Às 17 horas chegam 30 pessoas a cada meia hora, há um portão só e a espera vai a 24 minutos. Conte isso em três slides.',
  dica: 'Cada slide responde a uma pergunta: por quê? O que acontece? E agora?',
  arquivo: 'Proposta para a fila',
  art: 'grafico',
  slides: [
    [
      'Por que a fila cresce',
      'No primeiro slide, escreva a causa: quem chega e por onde entra.',
      'Muita gente chega junto, e o caminho é um só.',
      'Muita gente chega às 17 horas, e só há um portão.',
    ],
    [
      'O que acontece',
      'No segundo, escreva o efeito, com o número.',
      'O efeito é o que a equipe mediu.',
      'A espera chega a 24 minutos.',
    ],
    [
      'O que propomos',
      'No terceiro, escreva uma proposta que mexa na causa.',
      'Se a causa é o portão único, o que dá para mudar?',
      'Abrir um segundo portão das 16 às 18 horas.',
    ],
  ],
  perguntas: [
    {
      texto: 'Que dado mostraria se a proposta funcionou?',
      opcoes: [
        'A espera das 17 h com dois portões',
        'O número de slides da apresentação',
        'A opinião de quem fez a proposta',
      ],
      certa: 0,
      dica: 'Meça a mesma coisa, no mesmo horário, antes e depois.',
      enganos: {
        'O número de slides da apresentação': 'Isso não diz nada sobre a fila.',
        'A opinião de quem fez a proposta': 'Quem propôs quer que dê certo. Uma medida não torce.',
      },
    },
  ],
  fim: 'Causa, efeito e proposta formam um argumento. A proposta mexe na causa, e a medida das 17 horas dirá se ela funcionou.',
})

const aPrevisaoDosPortoes = tabela({
  nome: 'A previsão dos portões',
  fala: 'A equipe montou um modelo: com um portão, 24 minutos, e a espera se divide entre os portões. Veja o que ele prevê.',
  dica: 'Um modelo é uma conta que imita a realidade. Ele deixa coisas de fora.',
  titulo: 'O que o modelo prevê',
  colunas: ['Plano', 'Portões', 'Espera'],
  linhas: [
    ['Hoje', 1, 24],
    ['Plano A', 2, 12],
    ['Plano B', 3, 8],
    ['Plano C', 4, 6],
  ],
  coluna: 2,
  comandos: ['grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Cada portão novo ajuda menos. Quanto o quarto portão corta?',
      opcoes: ['2 minutos', '4 minutos', '12 minutos'],
      certa: 0,
      dica: 'Compare a espera com 3 e com 4 portões.',
      enganos: {
        '4 minutos': 'Quatro é o que o terceiro portão corta: de 12 para 8.',
        '12 minutos': 'Doze é o que o segundo portão corta: de 24 para 12.',
      },
      conta: (x) => `${x.celula(2, 1) - x.celula(3, 1)} minutos`,
    },
    {
      texto: 'Por que a realidade pode ser diferente do modelo?',
      opcoes: [
        'O público pode não se dividir por igual',
        'O modelo usa números',
        'O gráfico tem poucas barras',
      ],
      certa: 0,
      dica: 'O modelo supõe que cada portão recebe a mesma quantidade de gente.',
      enganos: {
        'O modelo usa números': 'Usar números é o que deixa testar. Pense no que a conta supõe.',
        'O gráfico tem poucas barras':
          'As barras mostram o que a conta deu. O limite está na conta.',
      },
    },
  ],
  fim: 'A espera é 24 dividido pelos portões: 12, 8, 6. O ganho encolhe a cada um. E o modelo supõe filas iguais, o que só medindo se confirma.',
})

const osLimitesDoRelatorio = escrever({
  nome: 'Os limites do relatório',
  fala: 'Todo relatório tem uma parte que a equipe não mediu. Leia as anotações e escreva o que vocês sabem e o que não sabem.',
  dica: 'Dizer o limite evita que alguém use o dado onde ele não vale.',
  titulo: 'O que sabemos e o que falta',
  arquivo: 'Limites do relatório',
  arquivos: [
    arquivo(
      'texto',
      'anotacoes',
      'Anotações da coleta',
      'Medimos a tarde de sábado, com 120 pessoas. Não medimos a manhã. No domingo choveu e ninguém mediu.',
      { ...info('1 página', 'domingo, 19:00', 'Dedé') },
    ),
  ],
  antes: {
    passos: [
      [
        'Ler as anotações',
        'Arquivos',
        'Abra Anotações da coleta e separe o que foi medido do que não foi.',
        'Procure as frases com “não” e “ninguém”.',
        'abriu:anotacoes',
      ],
    ],
    faz: ['abrir anotacoes'],
    confere: [['abriu:anotacoes', 'sim', 'Falta abrir Anotações da coleta.']],
  },
  linhas: [
    [
      'O que medimos: ',
      'Na primeira linha, escreva o dia, a parte do dia e quantas pessoas.',
      'Está na primeira frase das anotações.',
      'a tarde de sábado, com 120 pessoas.',
    ],
    [
      'O que não sabemos: ',
      'Na segunda linha, escreva uma coisa que a equipe não mediu.',
      'Pode ser um horário ou um dia.',
      'como é a fila de manhã e em dia de chuva.',
    ],
  ],
  perguntas: [
    {
      texto: 'Contar o que falta enfraquece o relatório?',
      opcoes: [
        'Não, mostra até onde confiar',
        'Sim, parece trabalho ruim',
        'Sim, é melhor esconder',
      ],
      certa: 0,
      dica: 'O que aconteceria se alguém usasse os 18 minutos para planejar uma manhã de chuva?',
      enganos: {
        'Sim, parece trabalho ruim':
          'Todo estudo tem limite. Esconder é que parece ruim quando alguém descobre.',
        'Sim, é melhor esconder': 'Quem decidir com base nisso pode errar feio.',
      },
    },
  ],
  fim: 'A equipe conhece a tarde de sábado, e não a manhã nem a chuva. Com o limite escrito, ninguém usa o número onde ele não foi medido.',
})

/** Planilha e Slides na mesma missão: a média sai de uma e vira a frase da outra. */
const contaDosTresDias = tabela({
  nome: 'Do dado à decisão',
  fala: 'A reunião é em cinco minutos. Ache a média dos três dias, leve para o slide e termine com o que a direção deve decidir.',
  dica: 'Faça a conta primeiro. O slide só repete o que a planilha provou.',
  titulo: 'A espera nos três dias',
  colunas: ['Dia', 'Minutos'],
  linhas: [
    ['Sexta', 20],
    ['Sábado', 26],
    ['Domingo', 14],
  ],
  comandos: ['media', 'grafico'],
  usa: ['media'],
  perguntas: [
    {
      texto: 'Um diretor pergunta: “20 minutos vale para todos os dias?”',
      opcoes: ['Não, foi de 14 a 26', 'Sim, é a média', 'Sim, sempre foi 20'],
      certa: 0,
      dica: 'Olhe o menor e o maior dia na planilha.',
      enganos: {
        'Sim, é a média': 'A média resume os três. Só a sexta teve mesmo 20.',
        'Sim, sempre foi 20': 'Sábado teve 26 e domingo, 14.',
      },
      conta: (x) => {
        const v = [0, 1, 2].map((i) => x.celula(i))
        return `Não, foi de ${Math.min(...v)} a ${Math.max(...v)}`
      },
    },
  ],
  fim: 'A média é 20 minutos, entre 14 e 26. O número saiu da planilha, foi para o slide e virou decisão. Leve sempre a prova junto.',
})
const slidesDosTresDias = apresentar({
  nome: 'Do dado à decisão',
  fala: '',
  arquivo: 'Reunião da fila',
  art: 'grafico',
  slides: [
    [
      'O número dos três dias',
      'Em Slides, escreva no primeiro a média que a planilha mostrou.',
      'Diga o número e do que ele é a média.',
      'Espera média de 20 minutos em três dias',
    ],
    [
      'O que decidir',
      'No segundo, escreva o que a direção precisa decidir, com o pior dia.',
      'Sábado teve 26 minutos. O que pode mudar nesse dia?',
      'No sábado foram 26 minutos: abrir outro portão.',
    ],
  ],
  fim: '',
})
const doDadoADecisao: Missao = {
  ...slidesDosTresDias,
  ...contaDosTresDias,
  apps: 'Planilha, Slides, Arquivos, Calculadora',
  passos: [
    ...(contaDosTresDias.passos ?? []).slice(0, -1),
    ...(slidesDosTresDias.passos ?? []),
    ...(contaDosTresDias.passos ?? []).slice(-1),
  ],
  faz: [...contaDosTresDias.faz, ...slidesDosTresDias.faz],
  confere: [...(contaDosTresDias.confere ?? []), ...(slidesDosTresDias.confere ?? [])],
}

export const COMPUTACAO: [Parada, Parada, Parada] = [
  {
    nome: 'A versão que volta',
    sobre: 'Histórico de versões, cópias de segurança, formatos e proteção de dados pessoais.',
    aprende:
      'Recuperar trabalho perdido, guardar provas e cuidar dos dados de quem confiou em você.',
    casa: 'Abra um documento seu na nuvem e procure o histórico de versões. Até que dia ele vai?',
    bncc: ['EM13CO12', 'EM13CO18', 'EM13CO26'],
    niveis: [
      [aVersaoQueVolta, linhasRepetidas, aEntregaCongelada],
      [quemMudouONumero, duasCopias, oFormatoParaCadaUm],
      [dadosQueIdentificam, oPrazoDosDados, oNumeroDoAssistente],
    ],
  },
  {
    nome: 'Dado ou opinião?',
    sobre: 'Medida, opinião, causa, fonte repetida, resumo automático e o que o mural escolhe.',
    aprende: 'Chegar a uma conclusão que as fontes sustentam e dizer onde ela para de valer.',
    casa: 'Escolha um número que apareceu para você hoje. Quem mediu, como e com quantas pessoas?',
    bncc: ['EM13CO14', 'EM13CO13', 'EM13CO23'],
    niveis: [
      [dadoOuOpiniao, mediramAMesmaCoisa, causaOuCoincidencia],
      [tresPaginasUmaFonte, valeParaONosso, oDiaQueFaltou],
      [oResumoDaBusca, porQueIssoApareceu, duzentosComentarios],
    ],
  },
  {
    nome: 'O relatório da fila',
    sobre: 'Planilha, slides, desenho e texto para transformar dados em uma decisão.',
    aprende: 'Apresentar um resultado com a prova, o limite e a proposta, para cada público.',
    casa: 'Explique um gráfico para alguém em uma frase. A pessoa entendeu o que você queria dizer?',
    bncc: ['EM13CO22', 'EM13CO21', 'EM13CO11'],
    niveis: [
      [oRelatorioDaFila, resultadoEmDois, oIconeDeEspera],
      [oGraficoParaAPergunta, oMesmoDadoDoisPublicos, causaEfeitoProposta],
      [aPrevisaoDosPortoes, osLimitesDoRelatorio, doDadoADecisao],
    ],
  },
]
