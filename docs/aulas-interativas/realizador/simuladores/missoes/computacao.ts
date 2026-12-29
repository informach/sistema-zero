/** Computação do Realizador (18 anos ou mais), no balcão da cooperativa: documento, golpe e relatório. */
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

/** Os detalhes de um documento: tamanho, quando mudou e a situação dele. */
const info = (size: string, when: string, status?: string, who?: string) => ({
  info: { size, when, ...(status ? { status } : {}), ...(who ? { who } : {}) },
})

/* ══ 1. Documentos do balcão ══ */

const aSegundaVia: Missao = {
  nome: 'A segunda via do contrato',
  fala: 'Uma cliente pediu a segunda via do contrato. Ache a versão assinada e guarde uma cópia no computador.',
  dica: 'Os documentos estão na Nuvem da cooperativa. A situação de cada um aparece na lista.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'rascunho', 'Contrato, rascunho', 'Prazo da obra: a combinar.', {
      folder: 'nuvem',
      ...info('4 páginas', '2 de dezembro', 'Sem assinatura'),
    }),
    arquivo(
      'texto',
      'assinado',
      'Contrato assinado',
      'Prazo da obra: 30 dias. Assinado pelas duas partes.',
      {
        folder: 'nuvem',
        ...info('4 páginas', '5 de dezembro', 'Assinado'),
      },
    ),
    arquivo('tabela', 'telhado', 'Orçamento do telhado', 'Telhas, madeira e mão de obra.', {
      folder: 'nuvem',
      ...info('18 linhas', 'segunda'),
    }),
    arquivo('slides', 'reuniao', 'Reunião de dezembro', 'Resultado do mês e próximo passo.', {
      ...info('2 telas', 'ontem'),
    }),
  ],
  passos: [
    [
      'Achar a versão assinada',
      'Arquivos',
      'Abra a Nuvem e leia a situação dos contratos. Abra o que foi assinado.',
      'Os dois têm 4 páginas. O tamanho não ajuda aqui.',
      'abriu:assinado',
    ],
    [
      'Copiar',
      'Arquivos',
      'Escolha Contrato assinado e toque em Copiar.',
      'Copiar deixa o original na Nuvem, onde a equipe precisa dele.',
      'abriu:assinado + pegou:assinado',
    ],
    [
      'Colar em Este PC',
      'Arquivos',
      'Abra Este PC e toque em Colar.',
      'O contrato está na mão. Falta escolher o lugar.',
      'em:assinado:pc',
    ],
    [
      'Conferir a cópia',
      '',
      'A cópia está em Este PC. Responda embaixo.',
      'Volte à Nuvem e veja se o original continua lá.',
      'respondeu',
    ],
  ],
  faz: ['abrir assinado', 'copiar assinado', 'colar pc'],
  confere: [
    ['abriu:assinado', 'sim', 'Falta abrir o Contrato assinado para conferir o que ele diz.'],
    [
      'em:rascunho:pc',
      'nao',
      'O rascunho não tem assinatura nem prazo. Ele não vale como contrato.',
    ],
    ['em:assinado:pc', 'sim', 'A cópia do Contrato assinado ainda não está em Este PC.'],
    [
      'em:assinado:nuvem',
      'sim',
      'O original saiu da Nuvem, e a equipe precisa dele. Use Copiar, e não Recortar.',
    ],
  ],
  perguntas: [
    {
      texto: 'Por que o rascunho não serve para a cliente?',
      opcoes: ['Ninguém assinou', 'Ele tem menos páginas', 'Ele é mais novo'],
      certa: 0,
      dica: 'Compare a coluna Situação dos dois contratos.',
      enganos: {
        'Ele tem menos páginas': 'Os dois têm 4 páginas. O que muda está na situação.',
        'Ele é mais novo': 'O rascunho é do dia 2, antes do assinado.',
      },
    },
  ],
  fim: 'A cópia do contrato assinado está em Este PC, e o original segue na Nuvem. Data e tamanho ajudam, mas quem decide é a assinatura.',
}

const osRecibosDeNovembro: Missao = {
  nome: 'Os recibos de novembro',
  fala: 'O scanner deu nomes estranhos aos recibos. Descubra o que é cada um, dê o nome certo e guarde em Novembro.',
  dica: 'Quem abrir a pasta daqui a um ano só vai ter o nome para se guiar.',
  apps: 'Arquivos, Texto, Lixeira',
  nomes: ['Novembro, aluguel', 'Novembro, luz'],
  arquivos: [
    pasta('novembro', 'Novembro', { info: { when: 'dia 1º' } }),
    arquivo('texto', 'scan-a', 'Scan 0412', 'Recibo do aluguel de novembro: R$ 900.', {
      ...info('1 página', 'hoje, 8:10'),
    }),
    arquivo('texto', 'scan-b', 'Scan 0413', 'Conta de luz de novembro: R$ 260.', {
      ...info('1 página', 'hoje, 8:11'),
    }),
    arquivo('texto', 'scan-c', 'Scan 0414', 'Cardápio do almoço de sexta.', {
      ...info('1 página', 'hoje, 8:12'),
    }),
  ],
  passos: [
    [
      'Abrir os três',
      'Arquivos',
      'Abra cada Scan e veja o que há dentro.',
      'O número do scanner só diz a ordem. O conteúdo está dentro.',
      'abriu:scan-a + abriu:scan-b + abriu:scan-c',
    ],
    [
      'Dar nome aos recibos',
      'Arquivos',
      'Mude o nome dos dois recibos: Novembro, aluguel e Novembro, luz.',
      'Escolha um arquivo e toque em Renomear.',
      'nome:scan-a=novembro-aluguel + nome:scan-b=novembro-luz',
    ],
    [
      'Guardar na pasta',
      'Arquivos',
      'Recorte os dois recibos e cole na pasta Novembro.',
      'O terceiro papel não é um recibo.',
      'moveu:scan-a + moveu:scan-b + em:scan-a:novembro + em:scan-b:novembro',
    ],
    [
      'Responder',
      '',
      'Os recibos estão no lugar. Responda embaixo.',
      'Pense em alguém que nunca viu esses papéis.',
      'respondeu',
    ],
  ],
  faz: [
    'abrir scan-a',
    'abrir scan-b',
    'abrir scan-c',
    'renomear:scan-a Novembro, aluguel',
    'renomear:scan-b Novembro, luz',
    'recortar scan-a,scan-b',
    'colar novembro',
  ],
  confere: [
    ['nome:scan-a', 'novembro-aluguel', 'O Scan 0412 é do aluguel. O nome ainda não diz isso.'],
    ['nome:scan-b', 'novembro-luz', 'O Scan 0413 é a conta de luz. O nome ainda não diz isso.'],
    ['em:scan-c:novembro', 'nao', 'O cardápio não é um recibo. Tire da pasta Novembro.'],
    ['em:scan-a:novembro', 'sim', 'Falta o recibo do aluguel na pasta Novembro.'],
    ['em:scan-b:novembro', 'sim', 'Falta a conta de luz na pasta Novembro.'],
  ],
  perguntas: [
    {
      texto: 'Por que pôr o mês e o assunto no nome?',
      opcoes: [
        'Para achar sem abrir cada um',
        'Para o arquivo ficar menor',
        'Porque o scanner exige',
      ],
      certa: 0,
      dica: 'Quantos arquivos você teve de abrir para descobrir o que eram?',
      enganos: {
        'Para o arquivo ficar menor': 'O nome não muda o tamanho. Ele muda o tempo da busca.',
        'Porque o scanner exige': 'O scanner aceita qualquer nome. Ele só pôs um número.',
      },
    },
  ],
  fim: 'Aluguel e luz estão na pasta Novembro, com nome que explica. O cardápio ficou de fora. Hoje foram três papéis; em um ano, são centenas.',
}

const oAnexoDaContadora = mandar({
  nome: 'O anexo da contadora',
  fala: 'A contadora pediu o caixa fechado de novembro. Mande o arquivo que já foi conferido.',
  dica: 'Leia o mês e a situação. Um arquivo parecido pode estar pela metade.',
  para: 'Contadora',
  apps: 'Mensagens, Arquivos, Planilha',
  arquivos: [
    arquivo('tabela', 'aberto', 'Caixa de novembro, parcial', 'Entradas até o dia 20.', {
      ...info('20 linhas', 'dia 20', 'Em aberto'),
    }),
    arquivo('tabela', 'fechado', 'Caixa de novembro', 'Entradas e saídas do dia 1º ao dia 30.', {
      ...info('46 linhas', 'dia 2', 'Conferido'),
    }),
    arquivo('tabela', 'outubro', 'Caixa de outubro', 'Entradas e saídas do dia 1º ao dia 31.', {
      ...info('51 linhas', 'dia 3 do mês passado', 'Conferido'),
    }),
  ],
  certo: 'fechado',
  escolher: [
    'Em Mensagens, anexe o caixa de novembro que está completo e conferido.',
    'São dois de novembro. Veja até que dia vai cada um.',
  ],
  recado: 'Segue o caixa de novembro, já conferido.',
  escrever: [
    'Escreva um recado que diga o mês e a situação do arquivo. Depois, envie.',
    'Uma frase basta. Ela evita que a contadora pergunte de volta.',
  ],
  ficam: {
    aberto: 'Esse para no dia 20. Faltam dez dias de novembro.',
    outubro: 'Esse está conferido, mas é de outubro.',
  },
  perguntas: [
    {
      texto: 'Um dia depois, você acha um recibo que faltou. O que fazer?',
      opcoes: [
        'Corrigir, reenviar e dizer o que mudou',
        'Reenviar sem avisar',
        'Deixar para o ano que vem',
      ],
      certa: 0,
      dica: 'A contadora vai ter dois arquivos com o mesmo nome. Como saber qual vale?',
      enganos: {
        'Reenviar sem avisar': 'Com dois arquivos iguais no nome, a contadora pode usar o velho.',
        'Deixar para o ano que vem': 'O imposto de novembro sairia errado.',
      },
    },
  ],
  fim: 'A contadora recebeu o caixa completo, do dia 1º ao 30. Mês, situação e uma frase clara poupam uma semana de mensagens.',
})

const cadaDocumentoUmAcesso: Missao = {
  nome: 'Cada documento, um acesso',
  fala: 'Dois arquivos da Nuvem estão com o acesso trocado. Acerte quem pode ver e quem pode mudar cada um.',
  dica: 'Pergunte de cada arquivo: quem precisa ler? Quem precisa mudar?',
  apps: 'Arquivos, Planilha',
  arquivos: [
    arquivo('tabela', 'folha', 'Folha de pagamento', 'Nome, salário e conta de cada pessoa.', {
      folder: 'nuvem',
      ...info('9 linhas', 'dia 5', 'A equipe só lê'),
    }),
    arquivo('tabela', 'escala', 'Escala da semana', 'Cada pessoa marca o próprio turno.', {
      folder: 'nuvem',
      ...info('7 linhas', 'hoje, 9:00', 'Só você abre'),
    }),
  ],
  passos: [
    [
      'Fechar a folha',
      'Arquivos',
      'Na Nuvem, escolha Folha de pagamento, toque em Compartilhar e deixe só para você.',
      'Ela tem o salário e a conta de cada pessoa.',
      'acesso:folha=Só eu',
    ],
    [
      'Abrir a escala',
      'Arquivos',
      'Agora escolha Escala da semana e deixe a equipe mudar.',
      'Leia o texto dela: quem marca os turnos?',
      'acesso:folha=Só eu + acesso:escala=Edição',
    ],
    [
      'Responder',
      '',
      'Os dois acessos estão certos. Responda embaixo.',
      'Pense no que acontece quando alguém sai da equipe.',
      'respondeu',
    ],
  ],
  faz: ['acesso:folha Só eu', 'acesso:escala Edição'],
  confere: [
    [
      'acesso:folha',
      'Só eu',
      'A Folha de pagamento ainda está aberta para a equipe.',
      {
        Leitura: 'Ler já mostra o salário de todos. Deixe só para você.',
        Edição: 'Assim qualquer pessoa vê e muda os salários.',
      },
    ],
    [
      'acesso:escala',
      'Edição',
      'A equipe ainda não consegue marcar os turnos na Escala da semana.',
      { Leitura: 'Lendo, ninguém marca o próprio turno. A equipe precisa mudar.' },
    ],
  ],
  perguntas: [
    {
      texto: 'Uma pessoa saiu da cooperativa. O que fazer com o acesso dela?',
      opcoes: ['Tirar no mesmo dia', 'Deixar, ela não vai abrir', 'Trocar o nome dos arquivos'],
      certa: 0,
      dica: 'O acesso continua valendo até alguém tirar.',
      enganos: {
        'Deixar, ela não vai abrir': 'Pode ser que não. Mas a senha dela também pode vazar.',
        'Trocar o nome dos arquivos': 'O acesso segue o arquivo, mesmo com outro nome.',
      },
    },
  ],
  fim: 'A folha ficou só com você e a escala, com a equipe. O acesso certo é o menor que ainda deixa a pessoa trabalhar.',
}

const oOrcamentoAprovado: Missao = {
  nome: 'O orçamento aprovado',
  fala: 'A cliente respondeu que aprova o orçamento. Descubra qual versão ela aprovou e deixe essa como a atual.',
  dica: 'A resposta dela tem dois detalhes. Os dois precisam bater com a versão.',
  apps: 'Arquivos, Texto, Planilha',
  arquivos: [
    arquivo(
      'texto',
      'resposta',
      'Resposta da cliente',
      'Aprovado o orçamento de R$ 2.400, com o telhado e a calha.',
      { ...info('1 página', 'ontem, 18:20', 'Recebida') },
    ),
    arquivo('tabela', 'orcamento', 'Orçamento da casa', 'Telhado, calha e pintura: R$ 2.900.', {
      ...info('6 linhas', 'hoje, 8:30'),
      versions: [
        {
          id: 'tres',
          when: 'hoje, 8:30',
          size: '6 linhas',
          who: 'André',
          body: 'Telhado, calha e pintura: R$ 2.900.',
        },
        {
          id: 'dois',
          when: 'ontem, 10:00',
          size: '5 linhas',
          who: 'Débora',
          body: 'Telhado e calha: R$ 2.400.',
        },
        {
          id: 'um',
          when: 'segunda, 16:00',
          size: '4 linhas',
          who: 'Débora',
          body: 'Só o telhado: R$ 2.100.',
        },
      ],
    }),
  ],
  passos: [
    [
      'Ler a resposta',
      'Arquivos',
      'Abra Resposta da cliente. Guarde o valor e o que entra no serviço.',
      'A data da resposta também é uma pista.',
      'abriu:resposta',
    ],
    [
      'Voltar à versão aprovada',
      'Arquivos',
      'Em Orçamento da casa, abra Versões e restaure a que a cliente aprovou.',
      'Leia o texto de cada versão, e não só a hora.',
      'abriu:resposta + versao:orcamento=dois',
    ],
    [
      'Responder',
      '',
      'O orçamento atual é o aprovado. Responda embaixo.',
      'A cliente ainda não viu a versão com a pintura.',
      'respondeu',
    ],
  ],
  faz: ['abrir resposta', 'versao:orcamento dois'],
  confere: [
    ['abriu:resposta', 'sim', 'Falta abrir a Resposta da cliente.'],
    [
      'versao:orcamento',
      'dois',
      'O orçamento atual ainda tem a pintura, que a cliente não aprovou.',
      { um: 'Essa só tem o telhado. A cliente aprovou o telhado e a calha.' },
    ],
  ],
  perguntas: [
    {
      texto: 'André ainda quer oferecer a pintura. Qual é o caminho?',
      opcoes: [
        'Mandar um orçamento novo e esperar o aceite',
        'Pôr a pintura e cobrar no fim',
        'Fazer a pintura de graça',
      ],
      certa: 0,
      dica: 'O que a cliente aprovou por escrito?',
      enganos: {
        'Pôr a pintura e cobrar no fim':
          'A cliente não aprovou. Serviço sem aceite não pode ser cobrado.',
        'Fazer a pintura de graça': 'A cooperativa teria o custo sem ninguém ter pedido.',
      },
    },
  ],
  fim: 'Vale o que a cliente aprovou: R$ 2.400, telhado e calha. O que muda depois do aceite precisa de outro aceite, por escrito.',
}

const aAssinaturaQueVale = mandar({
  nome: 'A assinatura que vale',
  fala: 'O banco quer o contrato com assinatura digital. Há três parecidos. Mande o que o banco vai aceitar.',
  dica: 'Assinatura digital não é o desenho do nome. Ela prova quem assinou e que nada mudou depois.',
  para: 'Gerência do banco',
  apps: 'Mensagens, Arquivos, Texto',
  arquivos: [
    arquivo('imagem', 'colada', 'Contrato com o nome colado', '', {
      art: 'caderno',
      ...info('900 KB', 'dia 4', 'Só uma figura'),
    }),
    arquivo('texto', 'valido', 'Contrato assinado', 'Assinado no dia 5. Nada mudou desde então.', {
      ...info('4 páginas', 'dia 5', 'Assinatura válida'),
    }),
    arquivo('texto', 'mudado', 'Contrato assinado, editado', 'O prazo foi trocado no dia 9.', {
      ...info('4 páginas', 'dia 9', 'Assinatura inválida'),
    }),
  ],
  certo: 'valido',
  escolher: [
    'Leia a situação de cada contrato. Em Mensagens, anexe o que tem assinatura válida.',
    'Um deles foi assinado e depois mudado. O que isso faz com a assinatura?',
  ],
  recado: 'Segue o contrato com assinatura digital válida.',
  escrever: [
    'Escreva um recado que diga o que está indo e envie.',
    'Conte que a assinatura é digital e está válida.',
  ],
  ficam: {
    colada: 'É uma foto com o nome por cima. Qualquer pessoa poderia ter colado.',
    mudado: 'O prazo mudou depois da assinatura. Por isso ela deixou de valer.',
  },
  perguntas: [
    {
      texto: 'O prazo precisa mesmo mudar. O que fazer com o contrato?',
      opcoes: [
        'Escrever a mudança e assinar de novo',
        'Editar e mandar assim',
        'Colar a assinatura antiga',
      ],
      certa: 0,
      dica: 'A assinatura só vale para o texto que existia na hora.',
      enganos: {
        'Editar e mandar assim': 'Foi isso que invalidou a do dia 9.',
        'Colar a assinatura antiga': 'Colada, ela vira só uma figura.',
      },
    },
  ],
  fim: 'O banco recebeu o do dia 5. A assinatura digital fica presa ao texto: mudou uma vírgula, ela deixa de valer.',
})

const umPedidoParaApagar: Missao = {
  nome: 'Um pedido para apagar',
  fala: 'Uma cliente pediu que a cooperativa apague os dados dela. Apague o que pode sair e guarde o que a lei manda.',
  dica: 'A pessoa pode pedir para apagar. Alguns documentos têm prazo para ser guardados.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo(
      'texto',
      'pedido',
      'Pedido da cliente',
      'Peço que apaguem meus dados e as fotos da casa.',
      {
        ...info('1 página', 'hoje, 9:10', 'Recebido'),
      },
    ),
    arquivo('tabela', 'ficha', 'Ficha da cliente', 'Telefone, aniversário e nome dos filhos.', {
      ...info('5 linhas', 'em março', 'Uso da equipe'),
    }),
    arquivo('imagem', 'casa', 'Foto da casa', '', {
      art: 'casa',
      ...info('3 MB', 'em março', 'Uso da equipe'),
    }),
    arquivo('texto', 'nota', 'Nota fiscal do serviço', 'Serviço de março: R$ 850.', {
      ...info('1 página', 'em março', 'Guardar 5 anos'),
    }),
  ],
  passos: [
    [
      'Ler o pedido',
      'Arquivos',
      'Abra Pedido da cliente. Depois, leia a situação de cada arquivo.',
      'Um deles tem um prazo escrito na situação.',
      'abriu:pedido',
    ],
    [
      'Apagar o que pode sair',
      'Arquivos',
      'Exclua os dois arquivos que a cooperativa não tem motivo para guardar.',
      'O serviço acabou em março. O que ainda precisa ficar?',
      'abriu:pedido + em:ficha:lixo + em:casa:lixo',
    ],
    [
      'Responder',
      '',
      'A ficha e a foto saíram. Responda embaixo.',
      'A cliente vai querer saber por que um documento ficou.',
      'respondeu',
    ],
  ],
  faz: ['abrir pedido', 'excluir ficha,casa'],
  confere: [
    ['abriu:pedido', 'sim', 'Falta abrir o Pedido da cliente.'],
    ['em:nota:lixo', 'nao', 'A nota fiscal tem prazo para ser guardada. Traga da Lixeira.'],
    ['em:pedido:lixo', 'nao', 'O pedido é a prova do que a cliente quis. Traga da Lixeira.'],
    ['em:ficha:lixo', 'sim', 'A ficha com telefone e nome dos filhos ainda está aqui.'],
    ['em:casa:lixo', 'sim', 'A foto da casa ainda está aqui.'],
  ],
  perguntas: [
    {
      texto: 'O que responder à cliente?',
      opcoes: [
        'O que foi apagado, o que ficou e por quê',
        'Que apagamos tudo',
        'Que não dá para apagar nada',
      ],
      certa: 0,
      dica: 'A resposta precisa ser verdadeira até o último arquivo.',
      enganos: {
        'Que apagamos tudo': 'A nota fiscal ficou. Dizer que saiu seria mentira.',
        'Que não dá para apagar nada': 'A ficha e a foto podiam sair, e saíram.',
      },
    },
  ],
  fim: 'Ficha e foto saíram. A nota fiscal fica pelo prazo da lei. Quem responde com clareza cuida do dado e da confiança.',
}

const osArquivosTrancados: Missao = {
  nome: 'Os arquivos trancados',
  fala: 'O computador do balcão amanheceu com um aviso: pague para abrir os arquivos. Recupere o trabalho sem pagar.',
  dica: 'A cooperativa faz uma cópia todo domingo. Ela não estava ligada ao computador.',
  apps: 'Arquivos, Texto, Planilha, Lixeira',
  arquivos: [
    arquivo(
      'texto',
      'aviso',
      'LEIA AGORA',
      'Seus arquivos foram trancados. Pague em 24 horas para abrir.',
      {
        ...info('1 página', 'hoje, 3:12', 'Autor desconhecido'),
      },
    ),
    arquivo('tabela', 'clientes-x', 'Clientes, trancado', 'Não abre.', {
      ...info('0 linhas', 'hoje, 3:12', 'Não abre'),
    }),
    arquivo('tabela', 'caixa-x', 'Caixa, trancado', 'Não abre.', {
      ...info('0 linhas', 'hoje, 3:12', 'Não abre'),
    }),
    pasta('copia', 'Cópia de domingo', { info: { when: 'domingo, 20:00' } }),
    arquivo('tabela', 'clientes', 'Clientes', 'Lista com 140 nomes.', {
      folder: 'copia',
      ...info('140 linhas', 'domingo, 20:00', 'Conferido'),
    }),
    arquivo('tabela', 'caixa', 'Caixa', 'Entradas e saídas até domingo.', {
      folder: 'copia',
      ...info('38 linhas', 'domingo, 20:00', 'Conferido'),
    }),
  ],
  passos: [
    [
      'Ler o aviso',
      'Arquivos',
      'Abra LEIA AGORA. Veja quem escreveu e o que pede.',
      'Pressa e autor desconhecido aparecem juntos em muitos golpes.',
      'abriu:aviso',
    ],
    [
      'Recuperar da cópia',
      'Arquivos',
      'Abra a pasta Cópia de domingo. Copie Clientes e Caixa e cole em Este PC.',
      'Copie, e não recorte: a pasta precisa continuar completa.',
      'abriu:aviso + em:clientes:pc + em:caixa:pc',
    ],
    [
      'Responder',
      '',
      'Clientes e Caixa voltaram. Responda embaixo.',
      'Pense em quem está pedindo o dinheiro.',
      'respondeu',
    ],
  ],
  faz: ['abrir aviso', 'copiar clientes,caixa', 'colar pc'],
  confere: [
    ['abriu:aviso', 'sim', 'Falta abrir o aviso para entender o que aconteceu.'],
    ['em:clientes:pc', 'sim', 'Clientes ainda não voltou para Este PC.'],
    ['em:caixa:pc', 'sim', 'Caixa ainda não voltou para Este PC.'],
    ['em:clientes:copia', 'sim', 'A Cópia de domingo ficou sem Clientes. Use Copiar.'],
    ['em:caixa:copia', 'sim', 'A Cópia de domingo ficou sem Caixa. Use Copiar.'],
  ],
  perguntas: [
    {
      texto: 'Por que não pagar?',
      opcoes: [
        'Pagar não garante que os arquivos abram',
        'O valor é baixo demais',
        'O prazo já passou',
      ],
      certa: 0,
      dica: 'Quem tranca arquivos dos outros cumpre o que promete?',
      enganos: {
        'O valor é baixo demais': 'O aviso nem diz o valor. O problema é confiar em quem invadiu.',
        'O prazo já passou': 'O prazo é uma forma de apressar. Ele não muda a resposta.',
      },
    },
  ],
  fim: 'Com a cópia de domingo, a cooperativa perdeu um dia, e não o ano. Depois, chame alguém para limpar o computador e registre a ocorrência.',
}

const asProvasDaReclamacao: Missao = {
  nome: 'As provas da reclamação',
  fala: 'O freezer novo parou e a loja não responde. Crie a pasta Reclamação e junte uma cópia do que prova a compra e o defeito.',
  dica: 'Prova é o que outra pessoa pode conferir. O resto é a sua opinião.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'nota', 'Nota fiscal do freezer', 'Compra no dia 20 de novembro: R$ 1.850.', {
      ...info('1 página', '20 de novembro', 'Com garantia'),
    }),
    arquivo('imagem', 'defeito', 'Foto do visor apagado', '', {
      art: 'camera',
      ...info('3 MB', '10 de dezembro'),
    }),
    arquivo(
      'texto',
      'conversa',
      'Conversa com a loja',
      'Dia 11: a loja promete responder em 5 dias.',
      {
        ...info('2 páginas', '11 de dezembro'),
      },
    ),
    arquivo('texto', 'desabafo', 'O que eu penso da loja', 'Nunca mais compro lá!', {
      ...info('1 página', '18 de dezembro'),
    }),
  ],
  passos: [
    [
      'Criar a pasta',
      'Arquivos',
      'Em Este PC, crie uma pasta com o nome Reclamação.',
      'Com nenhum arquivo escolhido, aparece o botão Nova pasta.',
      'tem:reclamacao:pc',
    ],
    [
      'Juntar as provas',
      'Arquivos',
      'Copie os três arquivos que provam a compra, o defeito e a promessa. Cole em Reclamação.',
      'Leia cada um: tem data? Outra pessoa consegue conferir?',
      'em:nota:reclamacao + em:defeito:reclamacao + em:conversa:reclamacao',
    ],
    [
      'Responder',
      '',
      'As provas estão juntas. Responda embaixo.',
      'Quem recebe a reclamação não conhece a história.',
      'respondeu',
    ],
  ],
  faz: ['nova:pc Reclamação', 'copiar nota,defeito,conversa', 'colar novo-1'],
  confere: [
    ['tem:reclamacao:pc', 'sim', 'A pasta Reclamação ainda não existe em Este PC.'],
    ['em:desabafo:reclamacao', 'nao', 'O desabafo é opinião. Ele enfraquece as provas.'],
    ['em:nota:reclamacao', 'sim', 'Falta a nota fiscal, que prova a compra.'],
    ['em:defeito:reclamacao', 'sim', 'Falta a foto, que mostra o defeito.'],
    ['em:conversa:reclamacao', 'sim', 'Falta a conversa, que mostra a promessa da loja.'],
  ],
  perguntas: [
    {
      texto: 'Como contar o caso para quem vai decidir?',
      opcoes: ['Na ordem das datas', 'Do pior para o melhor', 'Só com o que deu raiva'],
      certa: 0,
      dica: '20 de novembro, 10 de dezembro, 11 de dezembro. O que essa ordem mostra?',
      enganos: {
        'Do pior para o melhor': 'Fora da ordem, fica difícil ver o que causou o quê.',
        'Só com o que deu raiva': 'A raiva é justa, mas quem decide precisa de fatos.',
      },
    },
  ],
  fim: 'Compra, defeito e promessa, cada um com data. Com as provas em ordem, a reclamação anda na loja ou no órgão de defesa do consumidor.',
}

/* ══ 2. Antes de repassar ══ */

const antesDeRepassar = pesquisar({
  nome: 'Antes de repassar',
  fala: 'Uma mensagem diz que a taxa de lixo vence hoje. Confira antes de pagar ou repassar.',
  dica: 'Procure quem cobra a taxa. Quem cobra é quem sabe o prazo.',
  busca: 'prazo da taxa de lixo',
  paginas: [
    fonte({
      id: 'prefeitura',
      titulo: 'Taxa de lixo vence em 20 de dezembro',
      quem: 'Prefeitura',
      quando: '10 de dezembro',
      texto: 'O pagamento pode ser feito até 20 de dezembro, no site ou no banco.',
      origem: 'prefeitura',
      busca: 'prazo taxa lixo vence',
      sabe: 'É quem cobra a taxa',
      resto: { kind: 'noticia' },
    }),
    fonte({
      id: 'urgente',
      titulo: 'Urgente: taxa vence hoje',
      quem: 'Mensagem encaminhada',
      quando: 'Sem data',
      texto: 'Pague hoje ou vem multa! Repasse para os vizinhos.',
      origem: 'mensagem',
      busca: 'prazo taxa lixo vence urgente',
      sabe: 'Não conta',
      resto: { kind: 'encaminhada' },
    }),
    fonte({
      id: 'jornal',
      titulo: 'Prazo da taxa vai até o dia 20',
      quem: 'Jornal da região',
      quando: '11 de dezembro',
      texto: 'O jornal falou com a prefeitura, que confirmou o prazo de 20 de dezembro.',
      origem: 'jornal',
      busca: 'prazo taxa lixo dia',
      sabe: 'Perguntou à prefeitura',
      resto: { kind: 'noticia' },
    }),
    fonte({
      id: 'despachante',
      titulo: 'Pagamos suas contas',
      quem: 'Despachante Já',
      quando: '15 de dezembro',
      texto: 'Não perca o prazo da taxa de lixo. Pague com a gente.',
      origem: 'despachante',
      busca: 'prazo taxa lixo pagar contas',
      sabe: 'Quer vender o serviço',
      resto: { ad: true },
    }),
  ],
  separar: {
    passo: [
      'Conferir quem publicou',
      'Leia as páginas e veja quem escreveu cada uma. Quem cobra a taxa? Responda embaixo.',
      'O nome de quem publicou fica logo abaixo do título.',
    ],
    pergunta: {
      texto: 'Quem cobra a taxa de lixo?',
      opcoes: ['A prefeitura', 'O despachante', 'Quem mandou a mensagem'],
      certa: 0,
      dica: 'Uma das páginas é do próprio órgão que recebe o pagamento.',
      enganos: {
        'O despachante': 'O despachante paga por você e cobra por isso. A taxa não é dele.',
        'Quem mandou a mensagem': 'A mensagem não tem nome nem data.',
      },
    },
  },
  certas: ['prefeitura', 'jornal'],
  citar: 'Cite a página de quem cobra a taxa e a do jornal que foi perguntar.',
  ondeOlhar: 'Veja a data e a linha Como sabe? de cada página.',
  falta: 'Cite as duas páginas que têm autor, data e uma forma de conferir.',
  porque: {
    urgente: 'A mensagem não tem autor nem data. “Hoje” pode ser de meses atrás.',
    despachante: 'O anúncio quer vender o serviço. Ele nem diz o prazo.',
  },
  perguntas: [
    {
      texto: 'Qual é o prazo?',
      opcoes: ['Hoje', '20 de dezembro', '15 de dezembro'],
      certa: 1,
      dica: 'As duas fontes que você citou dizem o mesmo dia.',
      enganos: {
        Hoje: 'Quem disse “hoje” não tem nome nem data.',
        '15 de dezembro': 'Esse é o dia do anúncio do despachante.',
      },
    },
  ],
  fim: 'Prefeitura e jornal dizem 20 de dezembro. A mensagem não dizia quem falava nem quando. Repassar também é publicar.',
})

const oNumeroNovo = pesquisar({
  nome: 'O número novo',
  fala: 'Chegou uma mensagem: “Oi, é André, troquei de número. Preciso de R$ 600 no Pix agora”. Descubra o que fazer.',
  dica: 'A foto e o nome de um perfil são fáceis de copiar.',
  busca: 'número novo pedindo Pix',
  paginas: [
    fonte({
      id: 'delegacia',
      titulo: 'Troquei de número: como é o golpe',
      quem: 'Delegacia de crimes digitais',
      quando: 'Este mês',
      texto: 'O golpista copia a foto e pede dinheiro com pressa. Ligue para o número antigo.',
      origem: 'delegacia',
      busca: 'numero novo pedindo pix golpe',
      sabe: 'Investiga esses casos',
    }),
    fonte({
      id: 'banco',
      titulo: 'Pediram Pix por mensagem? Pare e ligue',
      quem: 'Central de segurança do banco',
      quando: 'Este mês',
      texto: 'Confirme por voz antes de pagar. Se já pagou, avise o banco na mesma hora.',
      origem: 'banco',
      busca: 'numero novo pedindo pix mensagem',
      sabe: 'Atende quem caiu no golpe',
    }),
    fonte({
      id: 'mensagem',
      titulo: 'Oi, é André, troquei de número',
      quem: 'Número desconhecido',
      quando: 'Hoje, 14:02',
      texto: 'Preciso de R$ 600 agora, estou sem o aplicativo do banco. Não consigo falar por voz.',
      origem: 'desconhecido',
      busca: 'numero novo pedindo pix andre',
      sabe: 'Não prova quem é',
      resto: { kind: 'encaminhada' },
    }),
    fonte({
      id: 'recupera',
      titulo: 'Recupere o seu Pix em minutos',
      quem: 'Recupera Já',
      quando: 'Hoje',
      texto: 'Caiu em golpe? Pague R$ 50 e recuperamos tudo.',
      origem: 'recupera',
      busca: 'numero novo pedindo pix golpe recuperar',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['delegacia', 'banco'],
  citar: 'Cite as duas páginas que explicam esse golpe e dizem o que fazer.',
  ondeOlhar: 'Procure quem investiga e quem atende as vítimas.',
  falta: 'Cite quem investiga o golpe e quem atende as vítimas.',
  porque: {
    mensagem: 'Essa é a mensagem que você está conferindo. Ela não prova a si mesma.',
    recupera: 'Cobrar para recuperar o Pix costuma ser um segundo golpe.',
  },
  perguntas: [
    {
      texto: 'O que fazer agora?',
      opcoes: [
        'Ligar para o número antigo de André',
        'Pedir uma foto pelo número novo',
        'Mandar metade para ajudar',
      ],
      certa: 0,
      dica: 'Fale com André por um caminho que você já conhecia.',
      enganos: {
        'Pedir uma foto pelo número novo': 'Foto se copia. Use um caminho que já era seu.',
        'Mandar metade para ajudar': 'Metade também não volta. Confirme primeiro.',
      },
    },
  ],
  fim: 'Pressa, número novo e recusa de falar por voz são os três sinais. Uma ligação para o número antigo resolve em um minuto.',
})

const oLoteRecolhido = pesquisar({
  nome: 'O lote recolhido',
  fala: 'Dizem no grupo que um leite foi proibido. Na sua cozinha há uma caixa do lote 52. Descubra se dá para usar.',
  dica: 'Produto recolhido tem marca, lote e data. Compare com a sua caixa.',
  busca: 'leite recolhido lote',
  paginas: [
    fonte({
      id: 'vigilancia',
      titulo: 'Leite Serra: lote 47 é recolhido',
      quem: 'Vigilância sanitária',
      quando: 'Ontem',
      texto: 'Só o lote 47 teve falha na embalagem. Os outros lotes estão liberados.',
      origem: 'vigilancia',
      busca: 'leite recolhido lote proibido',
      sabe: 'Testou as caixas',
      fatos: { Lote: '47' },
    }),
    fonte({
      id: 'fabrica',
      titulo: 'Como trocar o lote 47',
      quem: 'Leite Serra',
      quando: 'Ontem',
      texto: 'Quem comprou o lote 47 pode trocar a caixa no mercado, sem pagar.',
      origem: 'fabrica',
      busca: 'leite recolhido lote trocar',
      sabe: 'Fabrica o leite',
      fatos: { Lote: '47' },
    }),
    fonte({
      id: 'grupo',
      titulo: 'TODOS os leites foram proibidos',
      quem: 'Mensagem encaminhada',
      quando: 'Sem data',
      texto: 'Joguem tudo fora! Nenhum leite presta. Avisem as escolas.',
      origem: 'mensagem',
      busca: 'leite recolhido lote proibido todos',
      sabe: 'Não conta',
      resto: { kind: 'encaminhada' },
    }),
    fonte({
      id: 'vegetal',
      titulo: 'Troque o leite pela nossa bebida',
      quem: 'Bebida Campo Bom',
      quando: 'Hoje',
      texto: 'Com o leite recolhido, experimente a nossa bebida de aveia.',
      origem: 'campo',
      busca: 'leite recolhido lote trocar bebida',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['vigilancia', 'fabrica'],
  citar: 'Leia a linha Lote. Cite as duas páginas que dizem qual lote foi recolhido.',
  ondeOlhar: 'Uma testou as caixas. A outra fabrica o leite.',
  falta: 'Cite as duas páginas que dizem o número do lote.',
  porque: {
    grupo: 'A mensagem não diz marca nem lote. “Todos” não ajuda a conferir a sua caixa.',
    vegetal: 'O anúncio aproveita o susto para vender outra bebida.',
  },
  perguntas: [
    {
      texto: 'E a sua caixa, do lote 52?',
      opcoes: ['Pode usar', 'Precisa jogar fora', 'Precisa trocar no mercado'],
      certa: 0,
      dica: 'Compare o número da sua caixa com o da notícia.',
      enganos: {
        'Precisa jogar fora': 'O recolhido é o 47. Jogar o 52 seria desperdício.',
        'Precisa trocar no mercado': 'A troca é para o lote 47.',
      },
    },
  ],
  fim: 'Só o lote 47 saiu do mercado. A sua caixa é do 52 e está liberada. Um alerta útil diz qual produto, qual lote e o que fazer.',
})

const aVagaQueCobra = pesquisar({
  nome: 'A vaga que cobra',
  fala: 'Débora achou uma vaga que paga muito bem e pede R$ 80 de inscrição. Investigue antes de responder ao anúncio.',
  dica: 'Empresa que contrata paga a pessoa. O dinheiro não anda no sentido contrário.',
  busca: 'vaga auxiliar taxa de inscrição',
  paginas: [
    fonte({
      id: 'empresa',
      titulo: 'Trabalhe conosco: vaga de auxiliar',
      quem: 'Transportes Horizonte',
      quando: 'Dia 3',
      texto: 'A inscrição é grátis e só pelo nosso site. Não cobramos taxa de ninguém.',
      origem: 'horizonte',
      busca: 'vaga auxiliar taxa inscricao',
      sabe: 'É quem contrata',
    }),
    fonte({
      id: 'agencia',
      titulo: 'Cobrou para se candidatar? Desconfie',
      quem: 'Agência do trabalho',
      quando: 'Este mês',
      texto: 'Vaga séria não cobra inscrição, curso nem uniforme antes da contratação.',
      origem: 'agencia',
      busca: 'vaga taxa inscricao golpe emprego',
      sabe: 'Atende quem procura trabalho',
    }),
    fonte({
      id: 'anuncio',
      titulo: 'Auxiliar: salário alto, comece amanhã',
      quem: 'Vagas Rápidas',
      quando: 'Hoje',
      texto: 'Vaga na Transportes Horizonte. Pague R$ 80 e garanta a sua. Últimas 2 vagas!',
      origem: 'vagas',
      busca: 'vaga auxiliar taxa inscricao salario',
      sabe: 'Não prova o que diz',
      resto: { ad: true },
    }),
    fonte({
      id: 'depoimento',
      titulo: 'Paguei e já estou trabalhando',
      quem: 'Perfil sem foto',
      quando: 'Hoje',
      texto: 'Pode confiar, paguei a taxa e deu certo. Corram!',
      origem: 'perfil',
      busca: 'vaga auxiliar taxa inscricao deu certo',
      sabe: 'Não prova quem é',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['empresa', 'agencia'],
  citar: 'Cite a página de quem contrata e a de quem orienta trabalhadores.',
  ondeOlhar: 'O anúncio fala em nome de uma empresa. Veja se ela tem página própria.',
  falta: 'Cite a empresa que contrata e a agência do trabalho.',
  porque: {
    anuncio:
      'O anúncio usa o nome da empresa, e ela diz que não cobra. Ele é o que está em dúvida.',
    depoimento: 'O perfil não tem foto nem nome. Pode ter sido criado por quem fez o anúncio.',
  },
  perguntas: [
    {
      texto: 'Se a vaga interessa, qual é o caminho?',
      opcoes: [
        'Se inscrever no site da empresa',
        'Pagar e pedir recibo',
        'Mandar os documentos ao anúncio',
      ],
      certa: 0,
      dica: 'A vaga pode existir. Quem falsificou foi o anúncio.',
      enganos: {
        'Pagar e pedir recibo': 'O recibo de quem engana não serve para nada.',
        'Mandar os documentos ao anúncio':
          'Com os seus documentos, dá para abrir conta no seu nome.',
      },
    },
  ],
  fim: 'A vaga existe e a inscrição é grátis, no site da empresa. O anúncio copiou o nome dela para cobrar R$ 80. Confira sempre na origem.',
})

const oChaQueCura = pesquisar({
  nome: 'O chá que cura',
  fala: 'Um vizinho quer trocar o remédio da pressão por um chá que viu na internet. Procure fontes que ajudem a conversa.',
  dica: 'Em saúde, pergunte quem estudou, com quantas pessoas e se outros repetiram.',
  busca: 'chá para pressão alta',
  paginas: [
    fonte({
      id: 'posto',
      titulo: 'Pressão alta: não pare o remédio sozinho',
      quem: 'Posto de saúde',
      quando: 'Este ano',
      texto: 'Parar o remédio pode causar um derrame. Fale antes com quem receitou.',
      origem: 'posto',
      busca: 'cha pressao alta remedio',
      sabe: 'Acompanha pacientes',
    }),
    fonte({
      id: 'universidade',
      titulo: 'O que se sabe sobre chás e pressão',
      quem: 'Universidade da região',
      quando: 'Este ano',
      texto: 'Reunimos 14 estudos. O efeito dos chás é pequeno e não substitui o tratamento.',
      origem: 'universidade',
      busca: 'cha pressao alta estudo',
      sabe: 'Comparou 14 estudos',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'video',
      titulo: 'Joguei o remédio fora!',
      quem: 'Canal Vida Leve',
      quando: 'Este mês',
      texto: 'Tomei o chá por três dias e me sinto ótimo. Os médicos escondem isso.',
      origem: 'canal',
      busca: 'cha pressao alta remedio cura',
      sabe: 'Conta o que sentiu',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'loja',
      titulo: 'Chá Pressão Zero, só R$ 69',
      quem: 'Loja Vida Leve',
      quando: 'Este mês',
      texto: 'Controle a pressão sem remédio. Compre três e leve quatro.',
      origem: 'loja',
      busca: 'cha pressao alta comprar',
      sabe: 'Quer vender o chá',
      resto: { ad: true },
    }),
  ],
  certas: ['posto', 'universidade'],
  citar: 'Cite quem acompanha pacientes e quem comparou vários estudos.',
  ondeOlhar: 'O canal e a loja têm quase o mesmo nome. O que isso sugere?',
  falta: 'Cite o posto de saúde e a universidade.',
  porque: {
    video: 'É a história de uma pessoa, por três dias. Pressão alta nem sempre dá sintoma.',
    loja: 'A loja ganha a cada caixa vendida. Repare no nome: é o mesmo do canal.',
  },
  perguntas: [
    {
      texto: 'O que dizer ao vizinho?',
      opcoes: [
        'Converse no posto antes de mudar',
        'Pare o remédio e veja no que dá',
        'O chá é um veneno',
      ],
      certa: 0,
      dica: 'O que as duas fontes recomendam de verdade?',
      enganos: {
        'Pare o remédio e veja no que dá': 'O posto avisa: parar pode causar um derrame.',
        'O chá é um veneno': 'Nenhuma fonte diz isso. O problema é parar o remédio.',
      },
    },
  ],
  fim: 'Catorze estudos valem mais que um depoimento. O chá pode ficar na mesa, junto do remédio, se o posto concordar.',
})

const aLeiQueAindaNaoVale = pesquisar({
  nome: 'A lei que ainda não vale',
  fala: 'Dizem que a partir de amanhã sacola de plástico dá multa. Descubra o que está valendo hoje na cidade.',
  dica: 'Projeto é uma proposta. Só vira lei depois de votado, assinado e publicado.',
  busca: 'multa sacola plástica lei',
  paginas: [
    fonte({
      id: 'camara',
      titulo: 'Projeto das sacolas ainda será votado',
      quem: 'Câmara da cidade',
      quando: 'Dia 12',
      texto: 'O projeto propõe multa para lojas. A votação está marcada para março.',
      origem: 'camara',
      busca: 'multa sacola plastica lei projeto',
      sabe: 'É quem vota',
    }),
    fonte({
      id: 'diario',
      titulo: 'Leis publicadas em dezembro',
      quem: 'Diário oficial da cidade',
      quando: 'Dia 15',
      texto: 'Nenhuma lei sobre sacolas foi publicada neste ano.',
      origem: 'diario',
      busca: 'multa sacola plastica lei publicada',
      sabe: 'Publica todas as leis',
    }),
    fonte({
      id: 'audio',
      titulo: 'Sacola dá multa a partir de amanhã!',
      quem: 'Mensagem encaminhada',
      quando: 'Sem data',
      texto: 'Já virou lei, vão multar quem sair do mercado com sacola. Avisem!',
      origem: 'mensagem',
      busca: 'multa sacola plastica lei amanha',
      sabe: 'Não conta',
      resto: { kind: 'encaminhada' },
    }),
    fonte({
      id: 'coluna',
      titulo: 'Essa lei é um absurdo',
      quem: 'Coluna de opinião',
      quando: 'Dia 14',
      texto: 'Acho errado multar. O consumidor é que vai pagar a conta.',
      origem: 'coluna',
      busca: 'multa sacola plastica lei opiniao',
      sabe: 'Diz o que pensa',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['camara', 'diario'],
  citar: 'Cite quem vota as leis da cidade e quem as publica.',
  ondeOlhar: 'Uma página fala do projeto. A outra lista o que já virou lei.',
  falta: 'Cite a Câmara, que vota, e o Diário oficial, que publica.',
  porque: {
    audio: 'A mensagem não diz o número da lei nem a data. Lei publicada tem os dois.',
    coluna: 'A coluna opina sobre a lei. Ela não informa se já vale.',
  },
  perguntas: [
    {
      texto: 'O que vale hoje?',
      opcoes: [
        'A regra de antes, sem multa',
        'A multa para quem sai do mercado',
        'A multa para as lojas',
      ],
      certa: 0,
      dica: 'O projeto ainda vai ser votado. O que o Diário oficial diz?',
      enganos: {
        'A multa para quem sai do mercado': 'Isso só está na mensagem. Nem o projeto diz isso.',
        'A multa para as lojas': 'Essa é a proposta. A votação é em março.',
      },
    },
  ],
  fim: 'Existe um projeto, com votação em março, e nenhuma lei publicada. Quem quer opinar ainda tem tempo de falar com a Câmara.',
})

const oArtigoInventado = pesquisar({
  nome: 'O artigo que não existe',
  fala: 'Um assistente automático escreveu uma carta citando o “artigo 58” da lei do condomínio da cidade. Confira antes de assinar.',
  dica: 'O assistente escreve o que parece provável. Citação precisa ser conferida na fonte.',
  busca: 'lei do condomínio artigo 58',
  paginas: [
    fonte({
      id: 'lei',
      titulo: 'Lei do condomínio, texto completo',
      quem: 'Portal das leis da cidade',
      quando: 'Atualizado este ano',
      texto: 'A lei tem 40 artigos. O barulho está no artigo 12: silêncio das 22 às 7 horas.',
      origem: 'leis',
      busca: 'lei condominio artigo texto',
      sabe: 'Guarda o texto oficial',
    }),
    fonte({
      id: 'defensoria',
      titulo: 'Barulho no prédio: o que diz a lei',
      quem: 'Defensoria pública',
      quando: 'Este ano',
      texto: 'Use o artigo 12. Mande um aviso por escrito e guarde uma cópia.',
      origem: 'defensoria',
      busca: 'lei condominio artigo barulho',
      sabe: 'Trabalha com essa lei',
    }),
    fonte({
      id: 'assistente',
      titulo: 'Resposta: o artigo 58 garante multa em dobro',
      quem: 'Assistente automático',
      quando: 'Agora',
      texto: 'Conforme o artigo 58, a multa por barulho é em dobro. Posso escrever a carta.',
      origem: 'assistente',
      busca: 'lei condominio artigo 58 multa',
      sabe: 'Não mostra a fonte',
    }),
    fonte({
      id: 'forum',
      titulo: 'Alguém já usou o artigo 58?',
      quem: 'Fórum de moradores',
      quando: 'Este mês',
      texto: 'O assistente me falou dele também. Deve existir, né?',
      origem: 'forum',
      busca: 'lei condominio artigo 58',
      sabe: 'Repete o assistente',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['lei', 'defensoria'],
  citar: 'Cite quem guarda o texto da lei e quem trabalha com ela todos os dias.',
  ondeOlhar: 'Veja quantos artigos a lei tem.',
  falta: 'Cite o texto oficial da lei e a Defensoria.',
  porque: {
    assistente: 'É a resposta em dúvida, e não mostra de onde tirou o artigo.',
    forum: 'O fórum repete o que o assistente disse. É o mesmo erro duas vezes.',
  },
  perguntas: [
    {
      texto: 'Como corrigir a carta?',
      opcoes: ['Citar o artigo 12', 'Manter o artigo 58', 'Pedir outro ao assistente'],
      certa: 0,
      dica: 'Qual artigo fala de barulho, no texto oficial?',
      enganos: {
        'Manter o artigo 58': 'A lei só vai até o artigo 40.',
        'Pedir outro ao assistente': 'Ele pode inventar de novo. O texto da lei está aberto.',
      },
    },
  ],
  fim: 'A lei tem 40 artigos, e o 58 foi inventado. O assistente ajuda a escrever a carta. Conferir a lei e assinar é com você.',
})

const aSegundaViaFalsa = pesquisar({
  nome: 'O primeiro da busca',
  fala: 'Você perdeu a conta de água e buscou a segunda via. O primeiro resultado parece certo. Investigue antes de pagar.',
  dica: 'O topo da busca pode ser um espaço comprado.',
  busca: 'segunda via conta de água',
  paginas: [
    fonte({
      id: 'rapida',
      titulo: 'Segunda via de água, na hora',
      quem: 'Boleto Rápido',
      quando: 'Hoje',
      texto: 'Digite o seu documento e pague. Quem recebe: BR Serviços Ltda.',
      origem: 'boleto',
      busca: 'segunda via conta agua boleto',
      sabe: 'Comprou o lugar no topo',
      resto: { ad: true },
    }),
    fonte({
      id: 'companhia',
      titulo: 'Companhia de Água: segunda via',
      quem: 'Companhia de Água',
      quando: 'Este mês',
      texto: 'Só no nosso site ou no balcão. No boleto, quem recebe é a Companhia de Água.',
      origem: 'companhia',
      busca: 'segunda via conta agua',
      sabe: 'É quem manda a conta',
    }),
    fonte({
      id: 'consumidor',
      titulo: 'Boleto falso de água: como reconhecer',
      quem: 'Defesa do consumidor',
      quando: 'Este mês',
      texto: 'Antes de confirmar, leia o nome de quem recebe. Ele precisa ser o da companhia.',
      origem: 'consumidor',
      busca: 'segunda via conta agua boleto falso',
      sabe: 'Recebe as reclamações',
    }),
    fonte({
      id: 'dica',
      titulo: 'Usei o Boleto Rápido e foi ótimo',
      quem: 'Página de dicas',
      quando: 'Hoje',
      texto: 'É só clicar no primeiro da busca. Super prático!',
      origem: 'dicas',
      busca: 'segunda via conta agua dica',
      sabe: 'Não conta',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['companhia', 'consumidor'],
  citar: 'Cite quem manda a conta e quem recebe as reclamações.',
  ondeOlhar: 'Compare quem recebe o pagamento em cada página.',
  falta: 'Cite a Companhia de Água e a Defesa do consumidor.',
  porque: {
    rapida: 'O boleto vai para BR Serviços, e não para a Companhia de Água.',
    dica: 'A página só repete o anúncio. Ela não mostra quem recebe.',
  },
  perguntas: [
    {
      texto: 'O que conferir no boleto antes de confirmar?',
      opcoes: ['O nome de quem recebe', 'A cor do desenho', 'A posição na busca'],
      certa: 0,
      dica: 'O banco mostra esse dado na última tela.',
      enganos: {
        'A cor do desenho': 'Cor e marca se copiam em um minuto.',
        'A posição na busca': 'O primeiro lugar pode ter sido comprado.',
      },
    },
  ],
  fim: 'O anúncio mandava o dinheiro para outra empresa. O banco mostra quem recebe antes de confirmar: três segundos que valem a conta.',
})

const aReportagemPaga = pesquisar({
  nome: 'A reportagem paga',
  fala: 'Uma “reportagem especial” diz que a energia solar zera a conta de luz. Descubra o que ela deixou de fora.',
  dica: 'Conteúdo pago pode dizer a verdade, mas escolhe quais verdades contar.',
  busca: 'energia solar conta de luz',
  paginas: [
    fonte({
      id: 'especial',
      titulo: 'Reportagem especial: conta de luz zero',
      quem: 'Jornal da região',
      quando: 'Dia 8',
      texto: 'Famílias contam como a conta sumiu. Conteúdo pago por Sol Forte Painéis.',
      origem: 'solforte',
      busca: 'energia solar conta luz zero',
      sabe: 'Pago por quem vende',
      resto: { kind: 'noticia' },
    }),
    fonte({
      id: 'agencia',
      titulo: 'Quanto a energia solar reduz a conta',
      quem: 'Agência de energia',
      quando: 'Este ano',
      texto: 'A conta cai bastante, mas a taxa mínima da rede continua todo mês.',
      origem: 'agencia',
      busca: 'energia solar conta luz reduz',
      sabe: 'Define as regras da rede',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'instituto',
      titulo: 'Painel solar: em quantos anos se paga',
      quem: 'Instituto do consumidor',
      quando: 'Este ano',
      texto: 'Comparamos 60 casas. O gasto voltou entre 4 e 7 anos.',
      origem: 'instituto',
      busca: 'energia solar conta luz painel',
      sabe: 'Comparou 60 casas',
      resto: { kind: 'relatorio' },
    }),
    fonte({
      id: 'oferta',
      titulo: 'Painel sem entrada, só hoje',
      quem: 'Sol Forte Painéis',
      quando: 'Hoje',
      texto: 'Assine agora e diga adeus à conta de luz.',
      origem: 'solforte',
      busca: 'energia solar conta luz painel oferta',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['agencia', 'instituto'],
  citar: 'Cite as duas páginas que não ganham nada se você comprar o painel.',
  ondeOlhar: 'Leia o texto da reportagem até o fim. Quem pagou por ela?',
  falta: 'Cite a Agência de energia e o Instituto do consumidor.',
  porque: {
    especial: 'Está no jornal, mas foi paga por quem vende o painel. Leia a última frase.',
    oferta: 'É a mesma empresa que pagou a reportagem.',
  },
  perguntas: [
    {
      texto: 'O que a reportagem deixou de fora?',
      opcoes: [
        'A taxa mínima e o tempo para se pagar',
        'Que a energia solar não funciona',
        'O nome das famílias',
      ],
      certa: 0,
      dica: 'Veja o que as duas fontes contam e a reportagem não.',
      enganos: {
        'Que a energia solar não funciona': 'Nenhuma fonte diz isso. A conta cai de verdade.',
        'O nome das famílias': 'As famílias aparecem. Falta o que atrapalha a venda.',
      },
    },
  ],
  fim: 'A conta cai, mas não zera, e o painel se paga em 4 a 7 anos. Com o quadro inteiro, dá para decidir se vale para a sua casa.',
})

/* ══ 3. O relatório do mês ══ */

const SELO = folha(
  '00011000',
  '00111100',
  '01111110',
  '11111111',
  '02222220',
  '02200220',
  '02200220',
  '02200220',
)

const oRelatorioDoMes = tabela({
  nome: 'O relatório do mês',
  fala: 'Feche o mês da cooperativa: some, compare as semanas e registre a decisão.',
  dica: 'A semana que mais recebeu nem sempre é a que mais rendeu por entrega.',
  titulo: 'O relatório do mês',
  colunas: ['Semana', 'Entradas', 'Entregas'],
  linhas: [
    ['1ª', 900, 5],
    ['2ª', 1100, 4],
    ['3ª', 1400, 4],
    ['4ª', 800, 6],
  ],
  comandos: ['soma', 'media', 'grafico', 'ordem'],
  usa: ['soma', 'grafico'],
  perguntas: [
    {
      texto: 'Quanto entrou no mês?',
      opcoes: ['R$ 1.050', 'R$ 1.400', 'R$ 4.200'],
      certa: 2,
      dica: 'A soma aparece embaixo da tabela.',
      enganos: {
        'R$ 1.050': 'Essa é a média de cada semana.',
        'R$ 1.400': 'Essa é só a maior semana.',
      },
      conta: (x) => x.soma(),
    },
    {
      texto: 'Que semana rendeu mais por entrega?',
      opcoes: ['2ª', '3ª', '4ª'],
      certa: 1,
      dica: 'Divida as entradas pelas entregas de cada semana.',
      enganos: {
        '2ª': 'Na 2ª foram R$ 275 por entrega. Há uma maior.',
        '4ª': 'A 4ª fez mais entregas, e cada uma rendeu cerca de R$ 133.',
      },
      conta: (x) => {
        const v = [0, 1, 2, 3].map((i) => x.celula(i) / x.celula(i, 1))
        return `${v.indexOf(Math.max(...v)) + 1}ª`
      },
    },
  ],
  fim: 'Entraram R$ 4.200. A 3ª semana rendeu R$ 350 por entrega, e a 4ª, só R$ 133, com 6 saídas. Juntar entregas no mesmo dia pode ajudar.',
})

const oMesEmDoisSlides = apresentar({
  nome: 'O mês em dois slides',
  fala: 'Mostre o mês à cooperativa em dois slides: o resultado e o próximo passo.',
  dica: 'O primeiro diz como foi. O segundo diz o que fazer com isso.',
  arquivo: 'Reunião de dezembro',
  art: 'mercado',
  slides: [
    [
      'O resultado',
      'No primeiro slide, escreva em poucas palavras como o mês terminou.',
      'Entrou mais do que saiu. Diga isso em uma frase.',
      'Dezembro fechou com sobra',
    ],
    [
      'O próximo passo',
      'No segundo, escreva o que a cooperativa vai fazer agora.',
      'Comece por “Próximo passo” e diga uma ação só.',
      'Próximo passo: juntar as entregas da semana num dia só.',
    ],
  ],
  perguntas: [
    {
      texto: 'O que falta dizer na reunião para o passo acontecer?',
      opcoes: ['Quem faz e até quando', 'Mais cinco números', 'Os erros de cada pessoa'],
      certa: 0,
      dica: 'Uma boa ideia sem dono costuma ficar para o mês seguinte.',
      enganos: {
        'Mais cinco números': 'O resultado já está claro. Falta alguém para agir.',
        'Os erros de cada pessoa': 'Isso trava a conversa. O slide aponta para a frente.',
      },
    },
  ],
  fim: 'Dois slides bastam: um diz como foi, o outro, o que vem. Com um nome e uma data, a ideia sai do slide.',
})

const oSeloDaCooperativa = desenhar({
  nome: 'O selo da cooperativa',
  fala: 'Desenhe um selo simples para os documentos da cooperativa. Depois, salve o projeto e exporte a imagem.',
  dica: 'O selo sai pequeno no canto da folha. Poucas formas e poucas cores funcionam melhor.',
  oque: 'o selo',
  arquivo: 'Selo da cooperativa',
  arte: SELO,
  cores: ['verde', 'laranja', 'azul'],
  minimo: 2,
  como: [
    'Desenhe um selo com duas cores ou mais. Uma casa, uma folha ou uma letra servem.',
    'Comece pela forma maior e deixe um espaço vazio em volta.',
  ],
  perguntas: [
    {
      texto: 'Qual arquivo vai para o papel do contrato?',
      opcoes: ['A imagem exportada', 'O projeto', 'Os dois juntos'],
      certa: 0,
      dica: 'Quem monta o contrato não precisa mudar o desenho.',
      enganos: {
        'O projeto': 'O projeto fica com você, para ajustar depois. Ele não entra no texto.',
        'Os dois juntos': 'No contrato entra só uma figura. O projeto fica guardado.',
      },
    },
  ],
  fim: 'O projeto fica guardado para ajustes, e a imagem vai para os documentos. O mesmo selo em tudo mostra de onde vem cada papel.',
})

const oEstoqueQueAcaba = tabela({
  nome: 'O estoque que acaba',
  fala: 'O fornecedor leva 6 dias para entregar. Descubra o que precisa ser pedido hoje para a prateleira não ficar vazia.',
  dica: 'Divida o que há pelo que sai em um dia. O resultado é em dias.',
  titulo: 'O estoque da mercearia',
  colunas: ['Produto', 'No estoque', 'Saem por dia'],
  linhas: [
    ['Arroz', 40, 5],
    ['Feijão', 15, 3],
    ['Óleo', 24, 2],
    ['Café', 8, 2],
  ],
  comandos: ['ordem', 'grafico'],
  usa: ['ordem', 'grafico'],
  perguntas: [
    {
      texto: 'Quantos dias dura o arroz?',
      opcoes: ['5 dias', '8 dias', '35 dias'],
      certa: 1,
      dica: 'São 40 pacotes e saem 5 por dia.',
      enganos: {
        '5 dias': 'Cinco é o que sai em um dia.',
        '35 dias': 'Você tirou 5 uma vez só. Eles saem todos os dias.',
      },
      conta: (x) => `${x.celula(0) / x.celula(0, 1)} dias`,
    },
    {
      texto: 'O que pedir hoje?',
      opcoes: ['Café e feijão', 'Só o café', 'Arroz e óleo'],
      certa: 0,
      dica: 'Procure o que acaba antes de o pedido chegar.',
      enganos: {
        'Só o café': 'O café dura 4 dias. O feijão dura 5, e também acaba antes.',
        'Arroz e óleo': 'O arroz dura 8 dias e o óleo, 12. Eles esperam.',
      },
      conta: (x) => {
        const falta = [3, 1, 0, 2].filter((i) => x.celula(i) / x.celula(i, 1) < 6)
        return falta.join() === '3,1' ? 'Café e feijão' : ''
      },
    },
  ],
  fim: 'Café dura 4 dias e feijão, 5: os dois acabam antes da entrega. O maior monte engana. O que conta é o tempo que ele dura.',
})

const oPedidoAoFornecedor = escrever({
  nome: 'O pedido ao fornecedor',
  fala: 'Escreva um pedido que o fornecedor entenda de primeira: o assunto, o que você quer e para quando.',
  dica: 'Quem recebe lê dezenas de mensagens. Ponha o número e a data na frase.',
  titulo: 'Pedido ao fornecedor',
  arquivo: 'Pedido de café e feijão',
  arquivos: [
    arquivo(
      'tabela',
      'lista',
      'Lista de compras',
      'Café: 20 pacotes. Feijão: 30 pacotes. Para o dia 22.',
      {
        ...info('2 linhas', 'hoje, 10:15'),
      },
    ),
  ],
  antes: {
    passos: [
      [
        'Ler a lista',
        'Arquivos',
        'Abra Lista de compras. Guarde as quantidades e o dia.',
        'São dois produtos, dois números e uma data.',
        'abriu:lista',
      ],
    ],
    faz: ['abrir lista'],
    confere: [['abriu:lista', 'sim', 'Falta abrir a Lista de compras antes de escrever.']],
  },
  linhas: [
    [
      'Assunto: ',
      'Escreva um assunto que diga o que é a mensagem.',
      'Só “Oi” não ajuda quem procura a mensagem depois.',
      'pedido de café e feijão.',
    ],
    [
      'Pedido: ',
      'Escreva cada produto com a quantidade.',
      'Copie os números da lista com calma.',
      '20 pacotes de café e 30 de feijão.',
    ],
    [
      'Prazo: ',
      'Escreva o dia da entrega e peça a confirmação.',
      '“O quanto antes” quer dizer um dia diferente para cada pessoa.',
      'entregar até o dia 22 e confirmar hoje.',
    ],
  ],
  perguntas: [
    {
      texto: 'O fornecedor respondeu “ok”. O que ainda vale confirmar?',
      opcoes: ['O preço e o dia', 'Se ele está bem', 'A cor da caixa'],
      certa: 0,
      dica: '“Ok” não diz quanto custa nem quando chega.',
      enganos: {
        'Se ele está bem': 'É gentil, mas não resolve o pedido.',
        'A cor da caixa': 'A caixa não muda o que você comprou.',
      },
    },
  ],
  fim: 'Assunto, quantidade e data: três linhas que evitam três telefonemas. O pedido por escrito também serve de prova.',
})

const consertarOuTrocar = apresentar({
  nome: 'Consertar ou trocar?',
  fala: 'O freezer parou. O conserto custa R$ 380 e o novo, R$ 1.900. Leve a decisão à reunião em três slides.',
  dica: 'Quem decide precisa do problema, das opções e da sua recomendação.',
  arquivo: 'Decisão do freezer',
  art: 'leite',
  slides: [
    [
      'O problema',
      'No primeiro slide, diga o que aconteceu e o que isso causa.',
      'Sem o freezer, o que a mercearia deixa de vender?',
      'O freezer parou e não vendemos congelados.',
    ],
    [
      'As opções',
      'No segundo, mostre os dois caminhos com o preço.',
      'Use os dois valores do pedido, na mesma frase.',
      'Consertar por R$ 380 ou comprar por R$ 1.900.',
    ],
    [
      'A recomendação',
      'No terceiro, diga o que você faria e o motivo.',
      'Uma escolha e um porquê. A reunião pode discordar.',
      'Consertar agora e guardar para um novo.',
    ],
  ],
  perguntas: [
    {
      texto: 'Que informação mudaria a sua recomendação?',
      opcoes: ['Ele já quebrou três vezes no ano', 'Ele é branco', 'A reunião é de tarde'],
      certa: 0,
      dica: 'Quanto a cooperativa já gastou com o mesmo freezer?',
      enganos: {
        'Ele é branco': 'A cor não muda o custo.',
        'A reunião é de tarde': 'A hora não muda a conta.',
      },
    },
  ],
  fim: 'Problema, opções e recomendação. Com três consertos no ano, seriam R$ 1.140: aí o novo entra na conversa. Decisão boa mostra o que a mudaria.',
})

const previstoEGasto = tabela({
  nome: 'O previsto e o gasto',
  fala: 'O orçamento da festa estourou. Compare o previsto com o gasto e ache o item que mais saiu do plano.',
  dica: 'Cem reais a mais pesam diferente em um item de R$ 250 e em um de R$ 600.',
  titulo: 'O orçamento da festa',
  colunas: ['Item', 'Previsto', 'Gasto'],
  linhas: [
    ['Transporte', 600, 720],
    ['Embalagem', 400, 360],
    ['Som', 250, 320],
  ],
  coluna: 2,
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'O previsto era R$ 1.250. Quanto a festa passou dele?',
      opcoes: ['12%', '15%', '20%'],
      certa: 0,
      dica: 'Ache a diferença e compare com o previsto, e não com o gasto.',
      enganos: {
        '15%': 'Passou R$ 150, mas a base é R$ 1.250.',
        '20%': 'Vinte por cento é só o transporte.',
      },
      conta: (x) => `${(100 * (x.soma(1) - x.soma())) / x.soma()}%`,
    },
    {
      texto: 'Que item mais saiu do plano, em porcentagem?',
      opcoes: ['Transporte', 'Embalagem', 'Som'],
      certa: 2,
      dica: 'Divida o que passou pelo previsto de cada item.',
      enganos: {
        Transporte: 'O transporte passou R$ 120 em R$ 600: 20%.',
        Embalagem: 'A embalagem gastou menos que o previsto.',
      },
      conta: (x) => {
        const v = [0, 1, 2].map((i) => x.celula(i, 1) / x.celula(i))
        return ['Transporte', 'Embalagem', 'Som'][v.indexOf(Math.max(...v))] ?? ''
      },
    },
  ],
  fim: 'A festa passou 12%. Em reais, o transporte pesou mais; em porcentagem, o som, com 28%. Um mostra o tamanho do gasto, o outro, a falha do plano.',
})

const aAtaDaReuniao = escrever({
  nome: 'A ata da reunião',
  fala: 'A reunião durou uma hora e rendeu uma decisão. Ache a decisão nas anotações e escreva a ata em três linhas.',
  dica: 'Ata não conta a conversa. Ela diz o que foi decidido, quem faz e quando.',
  titulo: 'Ata da reunião de 14 de dezembro',
  arquivo: 'Ata de 14 de dezembro',
  arquivos: [
    arquivo(
      'texto',
      'anotacoes',
      'Anotações da reunião',
      'Falamos do calor. André acha caro. Débora mostrou três preços. Votamos: consertar o freezer. Débora chama o técnico até sexta. O bolo estava bom.',
      { ...info('1 página', '14 de dezembro') },
    ),
  ],
  antes: {
    passos: [
      [
        'Ler as anotações',
        'Arquivos',
        'Abra Anotações da reunião e separe a decisão do resto da conversa.',
        'Procure a frase que começa com “Votamos”.',
        'abriu:anotacoes',
      ],
    ],
    faz: ['abrir anotacoes'],
    confere: [['abriu:anotacoes', 'sim', 'Falta abrir as Anotações da reunião.']],
  },
  linhas: [
    [
      'Decisão: ',
      'Escreva o que foi votado.',
      'Uma frase, sem as opiniões de cada pessoa.',
      'consertar o freezer da mercearia.',
    ],
    [
      'Responsável: ',
      'Escreva quem vai fazer e o quê.',
      'As anotações dizem quem chama o técnico.',
      'Débora chama o técnico.',
    ],
    [
      'Prazo: ',
      'Escreva até quando.',
      'O dia está na mesma frase do técnico.',
      'até sexta, 18 de dezembro.',
    ],
  ],
  perguntas: [
    {
      texto: 'Por que mandar a ata a todos no mesmo dia?',
      opcoes: [
        'Quem discordar corrige enquanto lembra',
        'Para encher a caixa de mensagens',
        'Porque a ata vence',
      ],
      certa: 0,
      dica: 'Daqui a um mês, cada pessoa vai lembrar de um jeito.',
      enganos: {
        'Para encher a caixa de mensagens': 'Uma ata de três linhas poupa mensagens.',
        'Porque a ata vence': 'Ela não vence. A memória é que falha.',
      },
    },
  ],
  fim: 'Uma hora virou três linhas: decisão, responsável e prazo. O calor e o bolo ficaram na conversa, onde é o lugar deles.',
})

/** Planilha e Texto na mesma missão: o número sai de uma e vira decisão escrita no outro. */
const contaDoTrimestre = tabela({
  nome: 'Do caixa ao recado',
  fala: 'Feche os três meses, ache a média da sobra e escreva o recado para os cooperados: o resultado e a decisão.',
  dica: 'O recado só pode dizer o que a planilha mostra.',
  titulo: 'A sobra de cada mês',
  colunas: ['Mês', 'Sobra'],
  linhas: [
    ['Outubro', 520],
    ['Novembro', 310],
    ['Dezembro', 670],
  ],
  comandos: ['media', 'soma', 'grafico'],
  usa: ['media'],
  perguntas: [
    {
      texto: 'Alguém propõe gastar R$ 600 por mês. Os números deixam?',
      opcoes: ['Não, a média é R$ 500', 'Sim, dezembro deu R$ 670', 'Sim, a soma passa de R$ 600'],
      certa: 0,
      dica: 'Compare o gasto de todo mês com a sobra de um mês comum.',
      enganos: {
        'Sim, dezembro deu R$ 670': 'Dezembro foi o melhor mês. Em novembro faltariam R$ 290.',
        'Sim, a soma passa de R$ 600': 'A soma é de três meses. O gasto é de cada um.',
      },
      conta: (x) => `Não, a média é R$ ${x.soma() / 3}`,
    },
  ],
  fim: 'A média é R$ 500, com um mês fraco de R$ 310. O recado saiu com o número e a decisão. Quem não estava na reunião entende tudo.',
})
const recadoDoTrimestre = escrever({
  nome: 'Do caixa ao recado',
  fala: '',
  titulo: 'Aos cooperados',
  arquivo: 'Recado aos cooperados',
  linhas: [
    [
      'Resultado: ',
      'Em Texto, escreva a média que a planilha mostrou.',
      'Diga o número e de quantos meses ele é.',
      'sobra média de R$ 500 por mês, em três meses.',
    ],
    [
      'Decisão: ',
      'Agora escreva o que a cooperativa faz com essa sobra.',
      'Uma ação que caiba no valor, com data.',
      'guardar R$ 300 por mês a partir de janeiro.',
    ],
  ],
  perguntas: [],
  fim: '',
})
const doCaixaAoRecado: Missao = {
  ...recadoDoTrimestre,
  ...contaDoTrimestre,
  apps: 'Planilha, Texto, Arquivos, Calculadora',
  passos: [
    ...(contaDoTrimestre.passos ?? []).slice(0, -1),
    ...(recadoDoTrimestre.passos ?? []).slice(0, -1),
    ...(contaDoTrimestre.passos ?? []).slice(-1),
  ],
  faz: [...contaDoTrimestre.faz, ...recadoDoTrimestre.faz],
  confere: [...(contaDoTrimestre.confere ?? []), ...(recadoDoTrimestre.confere ?? [])],
}

export const COMPUTACAO: [Parada, Parada, Parada] = [
  {
    nome: 'Documentos do balcão',
    sobre: 'Contratos, recibos, acessos, assinatura digital e dados de clientes.',
    aprende: 'Achar, guardar, proteger e enviar o documento certo, com prova do que foi combinado.',
    casa: 'Escolha um documento importante seu. Em quantos lugares ele está guardado?',
    bncc: ['EM13CO09', 'EM13CO08', 'EM13CO26'],
    niveis: [
      [aSegundaVia, osRecibosDeNovembro, oAnexoDaContadora],
      [cadaDocumentoUmAcesso, oOrcamentoAprovado, aAssinaturaQueVale],
      [umPedidoParaApagar, osArquivosTrancados, asProvasDaReclamacao],
    ],
  },
  {
    nome: 'Antes de repassar',
    sobre: 'Avisos falsos, golpes, saúde, leis, assistentes automáticos e conteúdo pago.',
    aprende: 'Conferir na origem antes de pagar, assinar ou passar adiante.',
    casa: 'Pegue a última mensagem que você encaminhou. Quem escreveu e em que dia?',
    bncc: ['EM13CO14', 'EM13CO20', 'EM13CO10'],
    niveis: [
      [antesDeRepassar, oNumeroNovo, oLoteRecolhido],
      [aVagaQueCobra, oChaQueCura, aLeiQueAindaNaoVale],
      [oArtigoInventado, aSegundaViaFalsa, aReportagemPaga],
    ],
  },
  {
    nome: 'O relatório do mês',
    sobre: 'Planilha, slides, desenho e texto para fechar o mês e decidir em grupo.',
    aprende: 'Transformar os números do trabalho em uma decisão clara, com responsável e data.',
    casa: 'Escreva a última decisão da sua casa em três linhas: o quê, quem e até quando.',
    bncc: ['EM13CO12', 'EM13CO21', 'EM13CO22'],
    niveis: [
      [oRelatorioDoMes, oMesEmDoisSlides, oSeloDaCooperativa],
      [oEstoqueQueAcaba, oPedidoAoFornecedor, consertarOuTrocar],
      [previstoEGasto, aAtaDaReuniao, doCaixaAoRecado],
    ],
  },
]
