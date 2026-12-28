/** Computação do Inventor (11 a 12 anos), no Rali Lunar: versões, fontes, segurança e criação. */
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

/* ══ 1. A rota da missão ══ */

/** Os detalhes de um arquivo: tamanho, quando mudou e quem mudou. */
const info = (size: string, when: string, who: string) => ({ info: { size, when, who } })

const aRotaMaisNova: Missao = {
  nome: 'A rota mais nova',
  fala: 'O rover vai ficar sem internet. Guarde no computador a rota mais nova da missão e abra para conferir.',
  dica: 'O número do nome ajuda, mas olhe também a data de quando mudou.',
  apps: 'Arquivos, Ajustes, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'v1', 'Rota v1', 'Base, cratera, lado sul, base.', {
      folder: 'nuvem',
      ...info('2 páginas', 'dia 13, 17:40', 'Equipe do rali'),
    }),
    arquivo('texto', 'v2', 'Rota v2', 'Base, cratera, lado norte, base.', {
      folder: 'nuvem',
      ...info('2 páginas', 'dia 14, 8:10', 'Equipe do rali'),
    }),
    arquivo('imagem', 'cratera', 'Cratera', '', {
      folder: 'nuvem',
      art: 'cratera',
      ...info('3 MB', 'dia 12, 9:00', 'Equipe de solo'),
    }),
    arquivo('tabela', 'dados', 'Dados do rover', 'Bateria 80%. Distância 12 km.', {
      folder: 'nuvem',
      ...info('1 página', 'dia 13, 10:20', 'Equipe do rali'),
    }),
  ],
  passos: [
    [
      'Copiar a mais nova',
      'Arquivos',
      'Na Nuvem há duas rotas. Compare a data de cada uma e copie a mais nova.',
      'Toque em um arquivo para ver os detalhes: tamanho, quando mudou e quem fez.',
      'pegou:v2',
    ],
    [
      'Colar em Este PC',
      'Arquivos',
      'A cópia está na mão. Vá para Este PC e cole.',
      'O que está só na Nuvem não abre sem internet.',
      'em:v2:pc',
    ],
    [
      'Abrir sem internet',
      'Ajustes',
      'Em Ajustes, desligue a internet. Depois, abra a rota que está em Este PC.',
      'É assim que vai ser na Lua. Se a rota abrir agora, abre lá também.',
      'net=off + semRede:v2',
    ],
    [
      'Responder',
      '',
      'A rota abriu sem internet. Pense em como você escolheu e responda embaixo.',
      'O que mostrou que uma rota era mais nova que a outra?',
      'respondeu',
    ],
  ],
  faz: ['copiar v2', 'colar pc', 'net off', 'abrir novo-1'],
  confere: [
    [
      'em:v2:pc',
      'sim',
      'Rota v2 ainda não está em Este PC. Compare as datas: Rota v1 é do dia 13.',
    ],
    ['em:v2:nuvem', 'sim', 'Rota v2 saiu da Nuvem. Volte uma ação e use Copiar.'],
    ['semRede:v2', 'sim', 'Falta abrir a rota de Este PC com a internet desligada.'],
  ],
  perguntas: [
    {
      texto: 'O que garante que Rota v2 é a mais nova?',
      opcoes: ['A data de quando mudou', 'O tamanho do arquivo', 'O lugar dela na lista'],
      certa: 0,
      dica: 'Veja de novo os detalhes das duas rotas. O que é diferente entre elas?',
      enganos: {
        'O tamanho do arquivo': 'As duas têm 2 páginas. O tamanho não diz qual veio depois.',
        'O lugar dela na lista':
          'A lista pode mudar de ordem. O que não muda é quando ela foi feita.',
      },
    },
  ],
  fim: 'Rota v2 mudou no dia 14 e Rota v1, no dia 13. A data mostra a versão certa, e a cópia em Este PC abre sem internet.',
}

const oNomeEngana: Missao = {
  nome: 'O nome engana',
  fala: 'A equipe precisa do mapa mais novo, mas os nomes confundem. Descubra qual é e mude o nome dele para Mapa do dia 14.',
  dica: 'Qualquer pessoa pode escrever “final” em um nome. A data, o computador é que marca.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'final', 'Mapa final', 'Passar pela borda sul da cratera.', {
      ...info('1 página', 'dia 10, 14:00', 'Equipe do rali'),
    }),
    arquivo('texto', 'rascunho', 'Mapa rascunho', 'Borda sul fechada. Passar pela borda norte.', {
      ...info('1 página', 'dia 14, 7:30', 'Equipe de solo'),
    }),
    arquivo('texto', 'final2', 'Mapa final 2', 'Passar pela borda sul e parar na base.', {
      ...info('1 página', 'dia 11, 16:15', 'Equipe do rali'),
    }),
  ],
  passos: [
    [
      'Comparar as datas',
      'Arquivos',
      'Toque em cada mapa e veja quando mudou. Depois, abra o mais novo.',
      'Os detalhes mostram o dia e a hora. Passe pelos três.',
      'abriu:rascunho',
    ],
    [
      'Dar um nome claro',
      'Arquivos',
      'Mude o nome do mapa mais novo para Mapa do dia 14.',
      'Escolha o arquivo e toque em Renomear.',
      'nome:rascunho=Mapa do dia 14',
    ],
    [
      'Responder',
      '',
      'O nome agora combina com o que há dentro. Responda embaixo.',
      'Leia o mapa mais novo outra vez. Ele fala de uma das bordas.',
      'respondeu',
    ],
  ],
  faz: ['abrir rascunho', 'renomear:rascunho Mapa do dia 14'],
  confere: [
    [
      'nome:rascunho',
      'Mapa do dia 14',
      'O mapa mais novo ainda não se chama Mapa do dia 14. Compare as datas dos três.',
    ],
    ['nome:final', 'Mapa final', 'Mapa final é do dia 10. Volte a ação e procure o mais novo.'],
    [
      'nome:final2',
      'Mapa final 2',
      'Mapa final 2 é do dia 11. Volte a ação e procure o mais novo.',
    ],
    ['abriu:rascunho', 'sim', 'Falta abrir o mapa mais novo para ler o caminho.'],
  ],
  perguntas: [
    {
      texto: 'Por qual borda o rover passa?',
      opcoes: ['Pela sul', 'Pela norte', 'Tanto faz'],
      certa: 1,
      dica: 'Abra o Mapa do dia 14 e leia o que mudou.',
      enganos: {
        'Pela sul': 'A sul está nos mapas dos dias 10 e 11. O que diz o do dia 14?',
        'Tanto faz': 'Uma das bordas fechou. Leia o mapa mais novo.',
      },
    },
  ],
  fim: 'O arquivo chamado rascunho era o mais novo. Quem seguisse Mapa final iria para uma borda fechada.',
}

const deVoltaDaLixeira: Missao = {
  nome: 'De volta da Lixeira',
  fala: 'Rota v1 foi para a Lixeira, mas ainda serve para comparar. Restaure o arquivo e confira para onde ele voltou.',
  dica: 'Embaixo do nome está escrito de onde o arquivo saiu e quando.',
  apps: 'Arquivos, Lixeira, Texto',
  arquivos: [
    pasta('rotas', 'Rotas', { note: '1 arquivo' }),
    arquivo('texto', 'v2', 'Rota v2', 'Base, cratera, lado norte, base.', {
      folder: 'rotas',
      ...info('2 páginas', 'dia 14, 8:10', 'Equipe do rali'),
    }),
    arquivo('texto', 'v1', 'Rota v1', 'Base, cratera, lado sul, base.', {
      folder: 'lixo',
      from: 'rotas',
      deleted: 'dia 14, 8:30',
      ...info('2 páginas', 'dia 13, 17:40', 'Equipe do rali'),
    }),
    arquivo('texto', 'teste', 'Rota de teste', 'Uma volta na garagem.', {
      folder: 'lixo',
      from: 'pc',
      deleted: 'dia 9, 11:00',
      ...info('1 página', 'dia 9, 10:50', 'Equipe do rali'),
    }),
  ],
  passos: [
    [
      'Restaurar Rota v1',
      'Lixeira',
      'Abra a Lixeira, escolha Rota v1 e restaure.',
      'Há duas rotas na Lixeira. Leia o nome antes de escolher.',
      'voltou:v1',
    ],
    [
      'Abrir as duas rotas',
      'Arquivos',
      'Entre na pasta Rotas. Abra Rota v1 e Rota v2 e compare o caminho.',
      'O arquivo restaurado voltou para o lugar de onde saiu.',
      'em:v1:rotas + abriu:v1 + abriu:v2',
    ],
    [
      'Responder',
      '',
      'Você leu os dois caminhos. Responda embaixo.',
      'O começo e o fim são iguais. Olhe o meio de cada rota.',
      'respondeu',
    ],
  ],
  faz: ['restaurar v1', 'abrir v1', 'abrir v2'],
  confere: [
    ['em:v1:rotas', 'sim', 'Rota v1 ainda não voltou para a pasta Rotas. Procure na Lixeira.'],
    ['em:teste:lixo', 'sim', 'Rota de teste era para ficar na Lixeira. Volte uma ação.'],
    ['abriu:v1', 'sim', 'Falta abrir Rota v1 para comparar.'],
    ['abriu:v2', 'sim', 'Falta abrir Rota v2 para comparar.'],
  ],
  perguntas: [
    {
      texto: 'O que mudou de Rota v1 para Rota v2?',
      opcoes: ['O lado da cratera', 'O ponto de partida', 'Nada mudou'],
      certa: 0,
      dica: 'Leia as duas rotas parada por parada.',
      enganos: {
        'O ponto de partida': 'As duas saem da base. Compare o que vem depois da cratera.',
        'Nada mudou': 'Uma palavra mudou. Compare o que vem depois da cratera.',
      },
    },
  ],
  fim: 'Restaurar devolve o arquivo ao lugar de onde saiu. Com as duas rotas, dá para ver o que mudou: do lado sul para o norte.',
}

const ficarComOsDois: Missao = {
  nome: 'Ficar com os dois',
  fala: 'Este PC já tem um Diário de ontem. O de hoje está na Nuvem, com o mesmo nome. Traga o de hoje sem perder o de ontem.',
  dica: 'Quando dois nomes são iguais, o computador pergunta. Leia cada resposta antes de tocar.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'ontem', 'Diário', 'Dia 13: andamos 4 km e achamos gelo.', {
      ...info('1 página', 'dia 13, 18:00', 'Equipe do rali'),
    }),
    arquivo('texto', 'hoje', 'Diário', 'Dia 14: andamos 7 km e a bateria caiu.', {
      folder: 'nuvem',
      ...info('1 página', 'dia 14, 18:00', 'Equipe do rali'),
    }),
  ],
  passos: [
    [
      'Copiar o de hoje',
      'Arquivos',
      'Na Nuvem, copie o Diário de hoje.',
      'Veja nos detalhes o dia de cada Diário.',
      'pegou:hoje',
    ],
    [
      'Colar e ficar com os dois',
      'Arquivos',
      'Cole em Este PC. Quando o computador perguntar, escolha a resposta que guarda os dois.',
      'Uma das respostas manda o Diário antigo para a Lixeira. Não é o que a equipe quer.',
      'em:hoje:pc + em:ontem:pc',
    ],
    [
      'Dar nomes diferentes',
      'Arquivos',
      'Mude o nome do antigo para Diário do dia 13.',
      'Os detalhes mostram qual dos dois é o do dia 13.',
      'em:hoje:pc + nome:ontem=Diário do dia 13',
    ],
    [
      'Responder',
      '',
      'Os dois estão guardados. Abra os diários, compare e responda embaixo.',
      'Leia quantos quilômetros está em cada um.',
      'respondeu',
    ],
  ],
  faz: ['copiar hoje', 'colar pc', 'renomear:ontem Diário do dia 13', 'abrir novo-1'],
  confere: [
    ['em:hoje:pc', 'sim', 'O Diário de hoje ainda não está em Este PC.'],
    [
      'em:ontem:pc',
      'sim',
      'O Diário de ontem saiu do lugar. Volte a ação e escolha ficar com os dois.',
    ],
    ['nome:ontem', 'Diário do dia 13', 'O antigo ainda precisa do nome Diário do dia 13.'],
  ],
  perguntas: [
    {
      texto: 'Quantos quilômetros a equipe andou a mais hoje?',
      opcoes: ['3', '7', '11'],
      certa: 0,
      dica: 'Um diário diz 4 km e o outro, 7 km. A pergunta quer a diferença.',
      enganos: {
        '7': 'Sete é tudo o que a equipe andou hoje. Quanto passou do dia 13?',
        '11': 'Onze é a soma dos dois dias. A pergunta quer quanto a mais.',
      },
    },
  ],
  fim: 'Trocar o antigo apagaria o dia 13. Com os dois guardados e a data no nome, a equipe compara os dias.',
}

const cabeNoRover: Missao = {
  nome: 'Cabe no rover?',
  fala: 'A memória do rover só tem 12 MB livres. Leve para a pasta Rover o maior número de arquivos que couber.',
  dica: 'Olhe o tamanho de cada arquivo antes de escolher. Os maiores ocupam o lugar de vários pequenos.',
  apps: 'Arquivos, Calculadora, Lixeira',
  arquivos: [
    pasta('rover', 'Rover', { note: '12 MB livres' }),
    arquivo('texto', 'rota', 'Rota', 'Base, cratera, lado norte, base.', {
      ...info('2 MB', 'dia 14, 8:10', 'Equipe do rali'),
    }),
    arquivo('som', 'sinais', 'Sinais de rádio', 'Um bipe longo e dois curtos.', {
      ...info('5 MB', 'dia 13, 9:00', 'Equipe do rali'),
    }),
    arquivo('imagem', 'fotos', 'Fotos da cratera', '', {
      art: 'cratera',
      ...info('9 MB', 'dia 12, 9:00', 'Equipe de solo'),
    }),
    arquivo('texto', 'lista', 'Lista de peças', 'Quatro rodas, uma antena e duas baterias.', {
      ...info('1 MB', 'dia 13, 11:00', 'Equipe do rali'),
    }),
    arquivo('tabela', 'medidas', 'Medidas do solo', 'Norte 85 g. Sul 30 g.', {
      ...info('3 MB', 'dia 14, 7:00', 'Equipe de solo'),
    }),
  ],
  passos: [
    [
      'Levar o que cabe',
      'Arquivos',
      'Veja o tamanho de cada um e copie para a pasta Rover os que cabem juntos em 12 MB.',
      'Use Escolher vários para levar todos de uma vez. Some os tamanhos antes.',
      'em:rota:rover + em:sinais:rover + em:lista:rover + em:medidas:rover',
    ],
    [
      'Responder',
      '',
      'Some o que ficou na pasta. As fotos ficaram de fora: responda embaixo.',
      'Na pasta há arquivos de 2, 5, 1 e 3 MB.',
      'respondeu',
    ],
  ],
  faz: ['copiar rota,sinais,lista,medidas', 'colar rover'],
  confere: [
    [
      'em:fotos:rover',
      'nao',
      'Com as fotos, só sobram 3 MB. Tire as fotos e veja quantos arquivos cabem no lugar.',
    ],
    ['em:rota:rover', 'sim', 'Ainda cabe mais um arquivo. Rota tem só 2 MB.'],
    ['em:sinais:rover', 'sim', 'Ainda cabe mais um arquivo. Some os tamanhos da pasta.'],
    ['em:lista:rover', 'sim', 'Ainda cabe mais um arquivo. Lista de peças tem só 1 MB.'],
    ['em:medidas:rover', 'sim', 'Ainda cabe mais um arquivo. Some os tamanhos da pasta.'],
  ],
  perguntas: [
    {
      texto: 'Compactadas, as fotos passam de 9 MB para 3 MB. Agora elas cabem também?',
      opcoes: ['Não, só sobra 1 MB', 'Sim, sobram 3 MB', 'Sim, compactar apaga as outras'],
      certa: 0,
      dica: 'Some 2, 5, 1 e 3. Quanto falta para 12?',
      enganos: {
        'Sim, sobram 3 MB': 'Some de novo os quatro que já estão na pasta: 2, 5, 1 e 3.',
        'Sim, compactar apaga as outras':
          'Compactar só diminui o arquivo escolhido. Os outros continuam do mesmo tamanho.',
      },
    },
  ],
  fim: 'Quatro arquivos somam 11 MB e sobra 1 MB. Compactar diminui o tamanho, mas é preciso fazer a conta antes de levar.',
}

const quemPodeMudar: Missao = {
  nome: 'Quem pode mudar a rota',
  fala: 'A equipe inteira precisa ler Rota v2, mas ninguém deve mudar o caminho sem querer. Compartilhe só para leitura.',
  dica: 'Ler e mudar são coisas diferentes. Dê só a permissão de que a pessoa precisa.',
  apps: 'Arquivos, Texto',
  arquivos: [
    arquivo('texto', 'v2', 'Rota v2', 'Base, cratera, lado norte, base.', {
      folder: 'nuvem',
      ...info('2 páginas', 'dia 14, 8:10', 'Você'),
    }),
    arquivo('texto', 'ideias', 'Ideias para amanhã', 'Voltar ao lado norte com mais bateria.', {
      folder: 'nuvem',
      ...info('1 página', 'dia 14, 9:00', 'Você'),
    }),
  ],
  passos: [
    [
      'Compartilhar a rota',
      'Arquivos',
      'Na Nuvem, escolha Rota v2 e toque em Compartilhar. A equipe só lê.',
      'O computador pergunta quem pode abrir. Leia as três respostas.',
      'acesso:v2=Leitura',
    ],
    [
      'Responder',
      '',
      'A equipe já consegue abrir a rota. Pense no que aconteceria com outra permissão.',
      'Imagine alguém apagando uma parada sem perceber.',
      'respondeu',
    ],
  ],
  faz: ['acesso:v2 Leitura'],
  confere: [
    [
      'acesso:v2',
      'Leitura',
      'Rota v2 ainda não está compartilhada só para leitura.',
      {
        Edição: 'Assim qualquer pessoa da equipe muda a rota. O pedido é que ela só leia.',
        'Só eu': 'Assim ninguém da equipe abre a rota. Ela precisa ler.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'E se a equipe pudesse mudar o arquivo?',
      opcoes: [
        'Uma mudança sem querer valeria para todos',
        'A rota sairia da Nuvem',
        'O arquivo ficaria maior',
      ],
      certa: 0,
      dica: 'O arquivo da Nuvem é um só, e todos abrem o mesmo.',
      enganos: {
        'A rota sairia da Nuvem':
          'Compartilhar não muda o lugar do arquivo. Muda o que cada um pode fazer.',
      },
    },
  ],
  fim: 'Todos leem a mesma rota e ninguém muda sem querer. Dar só a permissão necessária protege o trabalho.',
}

const aNotaSemSinal: Missao = {
  nome: 'A nota sem sinal',
  fala: 'Do outro lado da Lua não há sinal. Escreva “Gelo no norte” e salve como Notas. Quando o sinal voltar, leve para a Nuvem sem perder as Notas de lá.',
  dica: 'Primeiro em Este PC. Na Nuvem já existe um arquivo com esse nome.',
  apps: 'Ajustes, Texto, Arquivos, Lixeira',
  escrever: { title: 'Notas do rover', name: 'Notas' },
  semInternet: true,
  arquivos: [
    arquivo('texto', 'antigas', 'Notas', 'Dia 13: poeira nas rodas.', {
      folder: 'nuvem',
      ...info('1 página', 'dia 13, 15:00', 'Equipe do rali'),
    }),
  ],
  passos: [
    [
      'Escrever sem sinal',
      'Texto',
      'Em Texto, escreva “Gelo no norte” e salve em Este PC com o nome Notas.',
      'Sem internet, só dá para guardar em Este PC.',
      'escreveuOffline=Gelo no norte + tem:notas:pc',
    ],
    [
      'Ligar a internet',
      'Ajustes',
      'O sinal voltou. Em Ajustes, ligue a internet.',
      'A Nuvem só abre com a internet ligada.',
      'net=on',
    ],
    [
      'Levar para a Nuvem',
      'Arquivos',
      'Copie Notas de Este PC para a Nuvem. Escolha ficar com os dois.',
      'Trocar o antigo jogaria fora a nota do dia 13.',
      'copiou:novo-1 + em:antigas:nuvem',
    ],
    [
      'Responder',
      '',
      'As duas notas estão na Nuvem. Responda embaixo.',
      'Conte o que há na Nuvem e em Este PC.',
      'respondeu',
    ],
  ],
  faz: ['salvar:pc texto|Notas|Gelo no norte', 'net on', 'copiar novo-1', 'colar nuvem'],
  confere: [
    [
      'escreveuOffline',
      'Gelo no norte',
      'Escreva “Gelo no norte” com a internet desligada e salve em Este PC.',
    ],
    ['em:novo-1:nuvem', 'sim', 'Falta a cópia da nota nova na Nuvem.'],
    [
      'em:antigas:nuvem',
      'sim',
      'A nota do dia 13 foi para a Lixeira. Volte a ação e fique com as duas.',
    ],
  ],
  perguntas: [
    {
      texto: 'Quantas notas sobre o rover existem na Nuvem agora?',
      opcoes: ['1', '2', '3'],
      certa: 1,
      dica: 'Uma já estava lá. Você levou outra.',
      enganos: {
        '1': 'Se fosse uma só, a do dia 13 teria sumido. Abra a Nuvem e conte.',
        '3': 'Três conta também a que ficou em Este PC. Conte só as da Nuvem.',
      },
    },
  ],
  fim: 'Sem sinal, o trabalho fica no computador. Com sinal, a cópia vai para a Nuvem ao lado da antiga, e nada se perde.',
}

const asVersoesAntigas: Missao = {
  nome: 'As versões antigas',
  fala: 'Este PC tem três mapas do solo. Deixe do lado de fora só o mais novo e mova os outros dois para a pasta Antigos.',
  dica: 'Compare as datas primeiro. Quem mudou por último nem sempre está no fim da lista.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    pasta('antigos', 'Antigos', { note: 'vazia' }),
    arquivo('imagem', 'a', 'Solo A', '', {
      art: 'cratera',
      ...info('3 MB', 'dia 14, 11:20', 'Equipe de solo'),
    }),
    arquivo('imagem', 'b', 'Solo B', '', {
      art: 'cratera',
      ...info('4 MB', 'dia 14, 6:50', 'Equipe de solo'),
    }),
    arquivo('imagem', 'c', 'Solo C', '', {
      art: 'cratera',
      ...info('6 MB', 'dia 12, 19:40', 'Equipe de solo'),
    }),
  ],
  passos: [
    [
      'Mover os antigos',
      'Arquivos',
      'Ache o mapa mais novo. Recorte os outros dois e cole na pasta Antigos.',
      'Dois mapas são do mesmo dia. Compare também a hora.',
      'moveu:b + moveu:c',
    ],
    [
      'Responder',
      '',
      'Este PC ficou com um mapa só. Responda embaixo.',
      'Veja nos detalhes o que Solo A tem de diferente.',
      'respondeu',
    ],
  ],
  faz: ['recortar b,c', 'colar antigos'],
  confere: [
    ['em:a:pc', 'sim', 'Solo A é o mais novo: dia 14, 11:20. Ele fica do lado de fora.'],
    ['em:a:antigos', 'nao', 'Solo A não é antigo. Tire a cópia dele da pasta.'],
    ['em:b:antigos', 'sim', 'Solo B é das 6:50 do dia 14. Há um mapa mais novo que ele.'],
    ['em:c:antigos', 'sim', 'Solo C é do dia 12 e ainda não está na pasta Antigos.'],
    ['em:b:pc', 'nao', 'Ficou um Solo B do lado de fora. Use Recortar para não ter dois.'],
    ['em:c:pc', 'nao', 'Ficou um Solo C do lado de fora. Use Recortar para não ter dois.'],
  ],
  perguntas: [
    {
      texto: 'Solo A e Solo B são do mesmo dia. O que decidiu?',
      opcoes: ['A hora da mudança', 'O tamanho', 'A letra do nome'],
      certa: 0,
      dica: 'Um é das 6:50 e o outro, das 11:20.',
      enganos: {
        'O tamanho': 'O maior é Solo C, e ele é o mais antigo dos três.',
        'A letra do nome': 'A letra não diz quando o arquivo mudou. Veja os detalhes.',
      },
    },
  ],
  fim: 'Guardar os antigos em uma pasta deixa claro qual vale hoje, e ainda dá para voltar a eles.',
}

const aCopiaDeSeguranca: Missao = {
  nome: 'A cópia de segurança',
  fala: 'O computador do rover vai ser apagado hoje. Deixe Diário e Medidas também na Nuvem. Senhas não vai para lá.',
  dica: 'Cópia de segurança é ter o mesmo arquivo em dois lugares. Se um falhar, o outro continua.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'diario', 'Diário', 'Dia 14: andamos 7 km e a bateria caiu.', {
      ...info('1 página', 'dia 14, 18:00', 'Equipe do rali'),
    }),
    arquivo('tabela', 'medidas', 'Medidas', 'Norte 85 g. Sul 30 g.', {
      ...info('1 página', 'dia 14, 7:00', 'Equipe de solo'),
    }),
    arquivo('texto', 'senhas', 'Senhas', 'As senhas das três equipes.', {
      ...info('1 página', 'dia 2, 8:00', 'Equipe do rali'),
    }),
    arquivo('texto', 'velho', 'Diário', 'Dia 12: preparamos a saída.', {
      folder: 'nuvem',
      ...info('1 página', 'dia 12, 18:00', 'Equipe do rali'),
    }),
  ],
  passos: [
    [
      'Copiar os dois',
      'Arquivos',
      'Copie Diário e Medidas para a Nuvem. O Diário de lá é antigo: escolha trocar.',
      'Compare a data do Diário da Nuvem com a do Diário de Este PC.',
      'em:diario:nuvem + em:medidas:nuvem',
    ],
    [
      'Responder',
      '',
      'O trabalho está em dois lugares. Pense no arquivo que ficou e responda embaixo.',
      'O que alguém conseguiria fazer com o que está escrito nele?',
      'respondeu',
    ],
  ],
  faz: ['copiar diario,medidas', 'trocar nuvem'],
  confere: [
    ['em:diario:nuvem', 'sim', 'O Diário do dia 14 ainda não está na Nuvem.'],
    ['em:medidas:nuvem', 'sim', 'Medidas ainda não está na Nuvem.'],
    [
      'em:senhas:nuvem',
      'nao',
      'Senhas foi junto para a Nuvem, e a equipe inteira abre a Nuvem. Volte a ação.',
    ],
    ['em:velho:nuvem', 'nao', 'O Diário do dia 12 continua na Nuvem. O novo entra no lugar dele.'],
    ['em:diario:pc', 'sim', 'O Diário saiu de Este PC. Use Copiar para ter nos dois lugares.'],
  ],
  perguntas: [
    {
      texto: 'Por que Senhas não vai para uma pasta que todos abrem?',
      opcoes: [
        'Quem lê entra nas contas das equipes',
        'O arquivo é grande demais',
        'Ele já é antigo',
      ],
      certa: 0,
      dica: 'Pense no que a pessoa faria com uma senha que não é dela.',
      enganos: {
        'O arquivo é grande demais': 'Ele tem uma página só. O problema é o que está escrito.',
        'Ele já é antigo': 'A data não é o problema: uma senha antiga ainda pode abrir a conta.',
      },
    },
  ],
  fim: 'Com o Diário e as Medidas em dois lugares, apagar o rover não apaga o trabalho. Senha não se guarda em lugar aberto.',
}

/* ══ 2. Notícias da cratera ══ */

const queLado = pesquisar({
  nome: 'Que lado é seguro?',
  fala: 'Hoje é dia 14. Descubra que lado da cratera é seguro para o rover, com duas medidas feitas hoje.',
  dica: 'Uma medida diz como foi feita. Um passeio conta o que a pessoa viu naquele dia.',
  busca: 'cratera lado seguro',
  procurar: 'Hoje é dia 14. No Navegador, pesquise o lado seguro da cratera.',
  paginas: [
    fonte({
      id: 'central',
      titulo: 'Cratera segura para pouso',
      quem: 'Central do rali',
      quando: 'Dia 14',
      texto: 'O radar mediu o chão hoje cedo. O lado norte está firme.',
      origem: 'central',
      busca: 'cratera lado seguro norte pouso rover',
      sabe: 'Radar da base',
    }),
    fonte({
      id: 'passeio',
      titulo: 'Meu passeio pela cratera',
      quem: 'Blog do visitante',
      quando: 'Dia 9',
      texto: 'Andei pelo lado sul e achei bem firme.',
      origem: 'blog',
      busca: 'cratera lado seguro sul passeio rover',
      sabe: 'Uma visita',
    }),
    fonte({
      id: 'solo',
      titulo: 'A cratera hoje',
      quem: 'Equipe de solo',
      quando: 'Dia 14',
      texto: 'Medimos seis pontos do chão. No sul, o chão afundou. No norte, não.',
      origem: 'solo',
      busca: 'cratera lado seguro norte sul rover',
      sabe: 'Seis pontos medidos',
    }),
    fonte({
      id: 'loja',
      titulo: 'Capacetes para a cratera',
      quem: 'Loja lunar',
      quando: 'Dia 14',
      texto: 'Vá com segurança para qualquer lado. Compre hoje.',
      origem: 'loja',
      busca: 'cratera lado seguro capacete rover',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['central', 'solo'],
  citar: 'Abra as páginas e cite as duas que mediram o chão hoje.',
  ondeOlhar: 'Veja em cada página o dia e a linha “Como sabe?”.',
  falta: 'Cite duas fontes de hoje que mediram o chão, cada uma do seu jeito.',
  porque: {
    passeio: 'O passeio foi no dia 9 e não mediu nada. O chão pode ter mudado até hoje.',
    loja: 'Isso é um anúncio. A loja quer vender capacete e não conta como está o chão.',
  },
  perguntas: [
    {
      texto: 'Que lado é seguro, e como você sabe?',
      opcoes: [
        'Norte, por duas medidas de hoje',
        'Sul, por uma visita ao lugar',
        'Os dois, por um anúncio',
      ],
      certa: 0,
      dica: 'Releia o que as duas equipes mediram hoje.',
      enganos: {
        'Sul, por uma visita ao lugar':
          'A visita foi no dia 9. Hoje a equipe viu o chão do sul afundar.',
        'Os dois, por um anúncio': 'O anúncio quer vender. Procure quem mediu o chão.',
      },
    },
  ],
  fim: 'O radar e a equipe de solo mediram hoje, de jeitos diferentes, e deram a mesma resposta: o lado norte.',
})

const oRelatorioCerto = mandar({
  nome: 'O relatório e os crachás',
  fala: 'A Central pediu o relatório do dia. Mande Relatório do dia 14. Os outros arquivos ficam com a equipe.',
  para: 'Central do rali',
  arquivos: [
    arquivo('texto', 'relatorio', 'Relatório do dia 14', 'Andamos 7 km. O lado norte está firme.', {
      ...info('1 página', 'dia 14, 18:30', 'Equipe do rali'),
    }),
    arquivo(
      'texto',
      'crachas',
      'Crachás da equipe',
      'Nome completo, telefone e senha de cada um.',
      {
        ...info('2 páginas', 'dia 2, 8:00', 'Equipe do rali'),
      },
    ),
    arquivo('texto', 'ontem', 'Relatório do dia 13', 'Andamos 4 km e achamos gelo.', {
      ...info('1 página', 'dia 13, 18:30', 'Equipe do rali'),
    }),
  ],
  certo: 'relatorio',
  escolher: [
    'Em Mensagens, escolha como anexo o relatório de hoje.',
    'Há dois relatórios. Compare o dia de cada um.',
  ],
  recado: 'Segue o relatório do dia 14.',
  ficam: {
    crachas: 'Crachás da equipe tem telefone e senha das pessoas. Troque o anexo e envie de novo.',
    ontem: 'Esse é o relatório do dia 13. A Central pediu o de hoje, dia 14.',
  },
  perguntas: [
    {
      texto: 'O que faz de Crachás da equipe um arquivo que não se envia?',
      opcoes: ['Os dados pessoais e as senhas', 'As duas páginas', 'A data antiga'],
      certa: 0,
      dica: 'Abra o arquivo em Arquivos e leia o que há nele.',
      enganos: {
        'As duas páginas': 'O tamanho não protege ninguém. Leia o que está escrito nele.',
        'A data antiga': 'Mesmo antiga, a senha pode funcionar. Leia o que está escrito nele.',
      },
    },
  ],
  fim: 'A Central recebeu o que pediu. Nome, telefone e senha identificam pessoas e não saem da equipe.',
})

const anuncioDisfarcado = pesquisar({
  nome: 'Anúncio com cara de notícia',
  fala: 'Que roda anda melhor na poeira da Lua? Pesquise e cite duas páginas que testaram as rodas, sem cair em anúncio.',
  dica: 'Quem ganha dinheiro com a sua resposta? Isso muda o que a página conta.',
  busca: 'roda na poeira da lua',
  paginas: [
    fonte({
      id: 'loja',
      titulo: 'Descoberta: a roda perfeita para a poeira',
      quem: 'Loja lunar',
      quando: 'Dia 14',
      texto: 'Nada anda melhor que a nossa roda lisa. Peça a sua.',
      origem: 'loja',
      busca: 'roda poeira lua lisa teste melhor',
      sabe: 'Não conta',
      resto: { ad: true },
    }),
    fonte({
      id: 'oficina',
      titulo: 'Teste de rodas na areia',
      quem: 'Oficina do rali',
      quando: 'Dia 11',
      texto: 'Andamos 20 vezes com cada roda. A roda com sulcos não atolou.',
      origem: 'oficina',
      busca: 'roda poeira lua sulcos areia teste',
      sabe: '20 voltas com cada',
    }),
    fonte({
      id: 'comentario',
      titulo: 'Acho que roda lisa é mais bonita',
      quem: 'Comentário de visitante',
      quando: 'Dia 13',
      texto: 'Nunca testei, mas a lisa combina mais com o rover.',
      origem: 'comentario',
      busca: 'roda poeira lua lisa bonita',
      sabe: 'Não testou',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'escola',
      titulo: 'Clube de rovers testa rodas',
      quem: 'Clube de rovers',
      quando: 'Dia 12',
      texto: 'Em poeira fina, a roda lisa atolou 3 vezes. A de sulcos, nenhuma.',
      origem: 'clube',
      busca: 'roda poeira lua sulcos lisa teste clube',
      sabe: 'Teste em poeira fina',
    }),
  ],
  certas: ['escola', 'oficina'],
  citar: 'Abra as páginas e cite as duas que testaram as rodas e contaram o resultado.',
  ondeOlhar: 'A linha “Como sabe?” mostra quem testou de verdade.',
  falta: 'Cite as duas páginas que testaram as rodas e disseram como foi.',
  porque: {
    loja: 'Parece notícia, mas é um anúncio: a loja vende a roda e não conta teste nenhum.',
    comentario: 'É uma opinião. A própria pessoa escreveu que nunca testou.',
  },
  perguntas: [
    {
      texto: 'O que entrega que a primeira página é um anúncio?',
      opcoes: [
        'Quem escreveu vende a roda e não mostra teste',
        'O título fala de descoberta',
        'Ela é do dia 14',
      ],
      certa: 0,
      dica: 'Veja quem escreveu e a linha “Como sabe?”.',
      enganos: {
        'O título fala de descoberta':
          'Uma notícia também pode usar essa palavra. Veja quem escreveu e o que ganha com isso.',
        'Ela é do dia 14': 'A data é boa. O problema está em quem escreveu e no que falta contar.',
      },
    },
  ],
  fim: 'Dois testes separados mostraram que a roda com sulcos não atola. O anúncio dizia o contrário porque vende a lisa.',
})

const quantoGelo = pesquisar({
  nome: 'Quanto gelo há?',
  fala: 'A equipe precisa da espessura do gelo no lado norte. Pesquise e cite as duas medidas feitas com instrumento.',
  busca: 'gelo lado norte espessura',
  paginas: [
    fonte({
      id: 'mural',
      titulo: 'Dizem que há 2 metros de gelo',
      quem: 'Mural do acampamento',
      quando: 'Dia 14',
      texto: 'Ouvi de uma pessoa que ouviu de outra.',
      origem: 'mural',
      busca: 'gelo norte espessura metros',
      sabe: 'Ouviu dizer',
    }),
    fonte({
      id: 'broca',
      titulo: 'Furo no gelo do norte',
      quem: 'Equipe de solo',
      quando: 'Dia 14',
      texto: 'A broca passou por 30 cm de gelo e chegou à rocha.',
      origem: 'solo',
      busca: 'gelo norte espessura broca furo',
      sabe: 'Broca, 4 furos',
    }),
    fonte({
      id: 'sonda',
      titulo: 'Sonda mede o gelo por cima',
      quem: 'Central do rali',
      quando: 'Dia 14',
      texto: 'O eco da sonda mostra 30 cm de gelo no lado norte.',
      origem: 'central',
      busca: 'gelo norte espessura sonda eco',
      sabe: 'Eco da sonda',
    }),
    fonte({
      id: 'sul',
      titulo: 'Gelo no lado sul',
      quem: 'Equipe do sul',
      quando: 'Dia 14',
      texto: 'A broca passou por 12 cm de gelo no lado sul.',
      origem: 'sul',
      busca: 'gelo sul lado norte espessura broca',
      sabe: 'Broca, 4 furos',
    }),
  ],
  certas: ['broca', 'sonda'],
  citar: 'Abra as páginas e cite duas medidas do lado norte, feitas com instrumento.',
  ondeOlhar: 'Confira duas coisas: o lugar da medida e a linha “Como sabe?”.',
  falta: 'Cite as duas medidas do lado norte: uma da broca e uma da sonda.',
  porque: {
    mural: 'O mural repete o que alguém ouviu. Ninguém mediu nada.',
    sul: 'A medida é boa, mas é do lado sul. O pedido é sobre o norte.',
  },
  perguntas: [
    {
      texto: 'Por que duas medidas valem mais que uma?',
      opcoes: [
        'Instrumentos diferentes deram o mesmo resultado',
        'Duas páginas ocupam mais espaço',
        'A segunda copiou a primeira',
      ],
      certa: 0,
      dica: 'Uma equipe furou o gelo. A outra usou o eco.',
      enganos: {
        'A segunda copiou a primeira': 'Se fosse cópia, não ajudaria. Veja como cada uma mediu.',
      },
    },
  ],
  fim: 'A broca e a sonda mediram 30 cm, cada uma do seu jeito. Quando caminhos diferentes chegam ao mesmo lugar, a confiança aumenta.',
})

const aMensagemEstranha = pesquisar({
  nome: 'A mensagem estranha',
  fala: 'Chegou um aviso pedindo a senha de quem quer continuar no rali. Descubra se é verdade com duas páginas da organização.',
  dica: 'Quem tem pressa e pede senha quer que você não pense. Pare e confira em outro lugar.',
  busca: 'aviso senha do rali',
  paginas: [
    fonte({
      id: 'golpe',
      titulo: 'Urgente: envie a sua senha para continuar no rali',
      quem: 'Suporte do rali premiado',
      quando: 'Dia 14',
      texto: 'Você tem 10 minutos. Escreva a senha aqui ou perde a vaga.',
      origem: 'premio',
      busca: 'aviso senha rali vaga urgente',
      sabe: 'Não assina',
      fatos: { Endereço: 'rali-premio' },
      resto: { kind: 'encaminhada' },
    }),
    fonte({
      id: 'central',
      titulo: 'Aviso: mensagens falsas sobre o rali',
      quem: 'Central do rali',
      quando: 'Dia 14',
      texto: 'Recebemos relatos de mensagens que pedem senha. Não fomos nós.',
      origem: 'central',
      busca: 'aviso senha rali falsas mensagens',
      sabe: 'Relatos das equipes',
      fatos: { Endereço: 'central-do-rali' },
    }),
    fonte({
      id: 'regras',
      titulo: 'Regras de segurança do rali',
      quem: 'Equipe de segurança',
      quando: 'Dia 1',
      texto: 'Nenhuma equipe pede a sua senha, por nenhum motivo.',
      origem: 'regras',
      busca: 'aviso senha rali seguranca regras',
      sabe: 'Regra oficial',
      fatos: { Endereço: 'central-do-rali' },
    }),
    fonte({
      id: 'forum',
      titulo: 'Eu mandei a senha e agora?',
      quem: 'Pergunta de visitante',
      quando: 'Dia 14',
      texto: 'Achei que era a Central. O que eu faço?',
      origem: 'forum',
      busca: 'aviso senha rali mandei',
      sabe: 'Aconteceu com a pessoa',
      fatos: { Endereço: 'forum-lunar' },
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['central', 'regras'],
  citar: 'Abra as páginas e cite as duas da organização do rali.',
  ondeOlhar: 'Compare a linha “Endereço” de cada página.',
  falta: 'Cite as duas páginas do endereço central-do-rali.',
  porque: {
    golpe: 'Essa é a própria mensagem suspeita. O endereço dela é outro, e ela pede a senha.',
    forum: 'É a história de quem caiu no golpe. Procure o que a organização diz.',
  },
  concluir: 'Junte o que as duas páginas dizem e decida o que fazer.',
  perguntas: [
    {
      texto: 'O que fazer com a mensagem?',
      opcoes: [
        'Não responder e avisar a Central',
        'Mandar a senha antes dos 10 minutos',
        'Mandar uma senha errada para testar',
      ],
      certa: 0,
      dica: 'O que a regra diz sobre pedidos de senha?',
      enganos: {
        'Mandar a senha antes dos 10 minutos':
          'A pressa é a armadilha. A regra diz que ninguém pede a sua senha.',
        'Mandar uma senha errada para testar':
          'Responder mostra que a sua conta existe. O caminho é não responder e avisar.',
      },
    },
  ],
  fim: 'Pressa, prêmio e pedido de senha são sinais de golpe. Confira no endereço oficial, não responda e avise.',
})

const guardarAFonte: Missao = {
  nome: 'Guardar a fonte',
  fala: 'Lá na cratera não há internet. Ache o dia do nascer do Sol, baixe a página para Este PC e guarde na pasta Fontes.',
  dica: 'Página aberta no Navegador some sem internet. A que você baixou, não.',
  apps: 'Navegador, Arquivos, Ajustes, Texto',
  arquivos: [pasta('fontes', 'Fontes', { note: 'vazia' })],
  paginas: [
    fonte({
      id: 'sol',
      titulo: 'Nascer do Sol na cratera',
      quem: 'Observatório da base',
      quando: 'Dia 14',
      texto: 'O Sol volta ao lado norte no dia 18, às 6 horas.',
      origem: 'observatorio',
      busca: 'nascer do sol cratera norte horario tabela',
      sabe: 'Cálculo da órbita',
    }),
    fonte({
      id: 'poesia',
      titulo: 'Poema ao nascer do Sol',
      quem: 'Clube de leitura',
      quando: 'Dia 3',
      texto: 'O Sol chega devagar e pinta a cratera de ouro.',
      origem: 'leitura',
      busca: 'nascer do sol cratera poema',
      sabe: 'Imaginou',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'oculos',
      titulo: 'Óculos para o nascer do Sol',
      quem: 'Loja lunar',
      quando: 'Dia 14',
      texto: 'Proteja os olhos na cratera. Leve dois.',
      origem: 'loja',
      busca: 'nascer do sol cratera oculos',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  passos: [
    [
      'Achar a página',
      'Navegador',
      'Pesquise o nascer do Sol na cratera e abra a página que traz o dia e a hora.',
      'Três páginas usam as mesmas palavras. Só uma responde quando.',
      'busca + viu:sol',
    ],
    [
      'Baixar para Este PC',
      'Navegador',
      'Com a página aberta, toque em Baixar para Este PC.',
      'O botão fica ao lado do texto da página.',
      'baixou:sol',
    ],
    [
      'Guardar na pasta',
      'Arquivos',
      'Em Arquivos, leve a página baixada para a pasta Fontes.',
      'Ela está em Este PC, com o título da página. Use Recortar e colar.',
      'tem:nascer-do-sol-na-cratera:fontes',
    ],
    [
      'Abrir sem internet',
      'Ajustes',
      'Desligue a internet em Ajustes e abra a página guardada.',
      'Se ela abrir agora, abre na cratera também.',
      'net=off + semRede:novo-1',
    ],
    [
      'Responder',
      '',
      'A fonte está com você, mesmo sem sinal. Responda embaixo.',
      'Leia o dia que está escrito na página baixada.',
      'respondeu',
    ],
  ],
  faz: [
    'busca nascer do sol cratera',
    'pagina sol',
    'baixar sol',
    'recortar novo-1',
    'colar fontes',
    'net off',
    'abrir novo-1',
  ],
  confere: [
    ['baixou:sol', 'sim', 'A página com o dia e a hora ainda não foi baixada para Este PC.'],
    [
      'tem:nascer-do-sol-na-cratera:fontes',
      'sim',
      'A página baixada ainda não está na pasta Fontes.',
    ],
    ['semRede:novo-1', 'sim', 'Falta abrir a página guardada com a internet desligada.'],
  ],
  perguntas: [
    {
      texto: 'Hoje é dia 14. Daqui a quantos dias o Sol volta ao lado norte?',
      opcoes: ['4', '6', '18'],
      certa: 0,
      dica: 'A página diz o dia em que ele volta. Conte a partir de hoje.',
      enganos: {
        '6': 'Seis é a hora em que ele nasce. Procure o dia.',
        '18': 'Dezoito é o dia do mês. Quantos dias faltam do 14 até ele?',
      },
    },
  ],
  fim: 'Do dia 14 ao dia 18 são 4 dias. Baixar a página, com o título e a data, deixa a fonte à mão mesmo sem internet.',
}

const asDuasEstaoCertas = pesquisar({
  nome: 'As duas estão certas?',
  fala: 'Duas equipes mediram a temperatura da cratera e deram números bem diferentes. Cite as duas e descubra por quê.',
  dica: 'Números diferentes nem sempre brigam. Veja onde e quando cada um foi medido.',
  busca: 'temperatura da cratera',
  paginas: [
    fonte({
      id: 'dia',
      titulo: 'Temperatura da cratera: 90 graus',
      quem: 'Equipe do dia',
      quando: 'Dia 14, 12h',
      texto: 'O termômetro ficou no chão, com o Sol alto.',
      origem: 'dia',
      busca: 'temperatura cratera graus sol',
      sabe: 'Termômetro no chão',
    }),
    fonte({
      id: 'noite',
      titulo: 'Temperatura da cratera: 120 graus abaixo de zero',
      quem: 'Equipe da noite',
      quando: 'Dia 14, 23h',
      texto: 'O termômetro ficou no mesmo ponto, já sem Sol.',
      origem: 'noite',
      busca: 'temperatura cratera graus abaixo zero sombra',
      sabe: 'Termômetro no chão',
    }),
    fonte({
      id: 'chute',
      titulo: 'Na cratera faz uns 20 graus',
      quem: 'Comentário de visitante',
      quando: 'Dia 14, 15h',
      texto: 'De dentro da roupa espacial, achei agradável.',
      origem: 'comentario',
      busca: 'temperatura cratera graus',
      sabe: 'Sentiu na roupa',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'resumo',
      titulo: 'Resumo do dia na cratera',
      quem: 'Mural da base',
      quando: 'Dia 14, 20h',
      texto: 'Segundo a equipe do dia, a temperatura foi de 90 graus.',
      origem: 'mural',
      busca: 'temperatura cratera graus resumo',
      sabe: 'Copiou da equipe do dia',
    }),
  ],
  certas: ['dia', 'noite'],
  citar: 'Abra as páginas e cite as duas que usaram um termômetro no chão.',
  ondeOlhar: 'Compare a hora de cada medida, e não só o número.',
  falta: 'Cite as duas equipes que mediram com termômetro.',
  porque: {
    chute: 'A roupa espacial protege do frio e do calor. O que a pessoa sentiu não mede a cratera.',
    resumo: 'O mural repete a equipe do dia. É a mesma medida contada de novo.',
  },
  perguntas: [
    {
      texto: 'Por que os números são tão diferentes?',
      opcoes: [
        'Foram medidos em horas diferentes',
        'Uma das equipes errou',
        'Os lugares são diferentes',
      ],
      certa: 0,
      dica: 'O ponto e o instrumento são iguais. O que mudou entre 12h e 23h?',
      enganos: {
        'Uma das equipes errou': 'As duas usaram termômetro no mesmo ponto. Compare as horas.',
        'Os lugares são diferentes':
          'A equipe da noite escreveu que foi no mesmo ponto. Compare as horas.',
      },
    },
  ],
  fim: 'Ao meio-dia bate Sol e às 23 horas, não. As duas medidas estão certas: na Lua, a hora muda tudo.',
})

const umaMedidaSo = pesquisar({
  nome: 'Quantas medidas são?',
  fala: 'Quatro páginas dizem que o rover andou 7 km. Cite só as que mediram por conta própria, sem copiar de outra.',
  dica: 'Dez páginas que copiam uma só valem como uma. Procure de onde veio cada número.',
  busca: 'rover andou 7 km',
  paginas: [
    fonte({
      id: 'jornal',
      titulo: 'Rover anda 7 km e bate recorde',
      quem: 'Jornal da base',
      quando: 'Dia 14',
      texto: 'Segundo o painel do rover, foram 7 km.',
      origem: 'jornal',
      busca: 'rover andou km recorde',
      sabe: 'Leu o painel do rover',
    }),
    fonte({
      id: 'painel',
      titulo: 'Painel do rover: 7 km',
      quem: 'Equipe do rali',
      quando: 'Dia 14',
      texto: 'O contador das rodas marcou 7 km no fim do dia.',
      origem: 'equipe',
      busca: 'rover andou km painel',
      sabe: 'Contador das rodas',
    }),
    fonte({
      id: 'mural',
      titulo: 'Parabéns ao rover pelos 7 km',
      quem: 'Mural da base',
      quando: 'Dia 14',
      texto: 'Lemos no jornal que foram 7 km. Que dia!',
      origem: 'mural',
      busca: 'rover andou km parabens',
      sabe: 'Leu no jornal',
    }),
    fonte({
      id: 'satelite',
      titulo: 'Satélite segue o rover',
      quem: 'Observatório da base',
      quando: 'Dia 14',
      texto: 'As fotos de cima mostram um caminho de 7 km.',
      origem: 'observatorio',
      busca: 'rover andou km satelite caminho',
      sabe: 'Fotos do satélite',
    }),
  ],
  certas: ['painel', 'satelite'],
  citar: 'Abra as páginas e cite as duas que mediram a distância.',
  ondeOlhar: 'A linha “Como sabe?” mostra quem mediu e quem leu em outro lugar.',
  falta: 'Cite as duas páginas que mediram: uma com as rodas e outra com o satélite.',
  porque: {
    jornal: 'O jornal leu o painel do rover. A medida é a mesma, contada outra vez.',
    mural: 'O mural leu no jornal, que leu no painel. É a cópia da cópia.',
  },
  perguntas: [
    {
      texto: 'Quantas medidas diferentes existem, afinal?',
      opcoes: ['1', '2', '4'],
      certa: 1,
      dica: 'Conte só quem mediu a distância por conta própria.',
      enganos: {
        '1': 'As rodas contaram uma vez, mas há outra medida, feita de cima.',
        '4': 'Quatro é o número de páginas. Duas delas só repetem o que leram.',
      },
    },
  ],
  fim: 'São quatro páginas e duas medidas. O que dá confiança é medir de outro jeito, e não repetir mais vezes.',
})

const semNomes = mandar({
  nome: 'Os dados sem os nomes',
  fala: 'Uma turma de fora quer estudar o cansaço no rali. Mande os dados que ajudam a pesquisa sem dizer de quem são.',
  para: 'Turma de pesquisa',
  arquivos: [
    arquivo(
      'tabela',
      'completa',
      'Batimentos com nomes',
      'Nome completo, idade e batimentos de cada pessoa.',
      {
        ...info('2 páginas', 'dia 14, 17:00', 'Equipe de saúde'),
      },
    ),
    arquivo(
      'tabela',
      'publica',
      'Batimentos por hora',
      'Média do grupo: 8h, 92. 12h, 110. 16h, 121.',
      {
        ...info('1 página', 'dia 14, 17:30', 'Equipe de saúde'),
      },
    ),
    arquivo('texto', 'rascunho', 'Batimentos rascunho', '8h, 92. Falta medir o resto.', {
      ...info('1 página', 'dia 14, 8:20', 'Equipe de saúde'),
    }),
  ],
  certo: 'publica',
  escolher: [
    'Abra os três arquivos. Em Mensagens, escolha o que serve à pesquisa e protege as pessoas.',
    'Um tem dados demais e outro tem dados de menos.',
  ],
  recado: 'Seguem as médias do grupo no dia 14.',
  escrever: [
    'Escreva um recado que diga o que os números mostram e envie.',
    'Diga que são médias do grupo e de que dia são.',
  ],
  ficam: {
    completa:
      'Esse diz o nome e os batimentos de cada pessoa. Saúde é um dado que não se passa adiante.',
    rascunho: 'O rascunho só tem a medida das 8 horas. A pesquisa precisa do dia inteiro.',
  },
  perguntas: [
    {
      texto: 'O que a turma de fora consegue descobrir com o arquivo enviado?',
      opcoes: [
        'Como o grupo cansou ao longo do dia',
        'Quem do grupo cansou mais',
        'A idade de cada pessoa',
      ],
      certa: 0,
      dica: 'Releia o arquivo que você anexou. O que ele mostra?',
      enganos: {
        'Quem do grupo cansou mais':
          'Isso só aparece no arquivo com nomes, que ficou com a equipe.',
        'A idade de cada pessoa': 'Idade está no arquivo com nomes, que ficou com a equipe.',
      },
    },
  ],
  fim: 'A média do grupo responde à pesquisa sem apontar ninguém. Dados de saúde com nome ficam protegidos.',
})

/* ══ 3. O diário do rali ══ */

const ROVER = folha(
  '00000000',
  '00033000',
  '00222200',
  '02222220',
  '02222220',
  '01100110',
  '01100110',
  '00000000',
)
const BANDEIRA = folha(
  '01000000',
  '01444400',
  '01444400',
  '01333300',
  '01333300',
  '01000000',
  '01000000',
  '11100000',
)

const oDesenhoDoRover = desenhar({
  nome: 'O desenho do rover',
  fala: 'O diário precisa de um desenho do rover. Faça o seu, salve o projeto e exporte a imagem para a capa.',
  oque: 'um rover',
  arquivo: 'Rover',
  arte: ROVER,
  cores: ['escuro', 'claro', 'azul', 'laranja'],
  como: [
    'Escolha uma cor e toque nos quadradinhos. Faça o corpo, as rodas e a antena do seu rover.',
    'Comece pela parte maior, o corpo. As rodas vão embaixo e a antena, em cima.',
  ],
  perguntas: [
    {
      texto: 'Amanhã o rover ganha outra antena. Que arquivo você abre?',
      opcoes: ['O projeto', 'A imagem', 'Qualquer um dos dois'],
      certa: 0,
      dica: 'Qual deles abre no Desenho com os quadradinhos?',
      enganos: {
        'A imagem': 'A imagem é a figura pronta. Quem guarda os quadradinhos é o projeto.',
        'Qualquer um dos dois': 'Só um deles abre com os quadradinhos para mudar.',
      },
    },
  ],
  fim: 'O projeto guarda o desenho para as próximas mudanças. A imagem vai para a capa do diário.',
})

const oDiarioDoDia = escrever({
  nome: 'O diário do dia 14',
  fala: 'Hoje o lado norte ficou firme nas duas medidas. Escreva no diário o que a equipe viu e como sabe.',
  dica: 'O que viu e como sabe são coisas diferentes. Quem lê precisa das duas.',
  titulo: 'Diário do rali, dia 14',
  arquivo: 'Diário do dia 14',
  linhas: [
    [
      'O que vimos: ',
      'Em Texto, conte em uma frase o que a equipe viu no lado norte.',
      'Diga o lugar e o que aconteceu. Exemplo: “o chão do sul afundou”.',
      'o lado norte está firme para o rover.',
    ],
    [
      'Como sabemos: ',
      'Agora escreva como a equipe descobriu isso.',
      'Pense no que foi medido e quantas vezes.',
      'o radar e a equipe de solo mediram hoje.',
    ],
  ],
  perguntas: [
    {
      texto: 'Para que serve escrever como sabemos?',
      opcoes: [
        'Para outra pessoa poder conferir',
        'Para o texto ficar mais comprido',
        'Para esconder uma dúvida',
      ],
      certa: 0,
      dica: 'Imagine alguém que não acredita no que você viu. Do que essa pessoa precisa?',
      enganos: {
        'Para esconder uma dúvida':
          'É o contrário: quem conta como sabe deixa a dúvida à vista e fácil de conferir.',
      },
    },
  ],
  fim: 'O diário diz o que a equipe viu e como descobriu. Assim, quem ler pode confiar ou conferir de novo.',
})

const oAchadoDoDia = apresentar({
  nome: 'O achado do dia',
  fala: 'A Central quer saber onde o rover pode pousar. Conte em dois slides: a pergunta e a resposta da equipe.',
  arquivo: 'Achado do dia 14',
  art: 'rover',
  slides: [
    [
      'A pergunta',
      'No slide 1, escreva a pergunta que a equipe respondeu.',
      'Uma pergunta curta chama a atenção. Ela fala do pouso.',
      'Onde pousar?',
    ],
    [
      'A resposta',
      'No slide 2, escreva a resposta e o motivo.',
      'Diga o lado e por que ele é o melhor.',
      'No lado norte, que está firme.',
    ],
  ],
  perguntas: [
    {
      texto: 'Por que a pergunta e a resposta ficam em slides separados?',
      opcoes: [
        'Quem assiste pensa antes de ver a resposta',
        'Cada slide só aceita uma palavra',
        'A resposta não cabe na tela',
      ],
      certa: 0,
      dica: 'Lembre do que você sentiu ao tocar em Apresentar.',
      enganos: {
        'Cada slide só aceita uma palavra': 'Cabem frases. Pense em quem assiste.',
        'A resposta não cabe na tela': 'Cabe, sim. Pense em quem assiste.',
      },
    },
  ],
  fim: 'Um slide faz a pergunta e o outro responde. Quem assiste acompanha uma ideia de cada vez.',
})

const gramasPorLugar = tabela({
  nome: 'Gramas por lugar',
  fala: 'A equipe recolheu amostras em quatro lugares. Passe as fichas para a planilha, ordene e compare o Norte com o Sul.',
  dica: 'As fichas mostram os números. A tabela põe cada um na sua linha.',
  titulo: 'Gramas por lugar',
  colunas: ['Lugar', 'Gramas'],
  linhas: [
    ['Leste', 45],
    ['Norte', 85],
    ['Sul', 30],
    ['Cratera', 60],
  ],
  preencher: true,
  comandos: ['ordem', 'grafico', 'soma'],
  usa: ['ordem', 'grafico'],
  perguntas: [
    {
      texto: 'Norte rendeu quantos gramas a mais que Sul?',
      opcoes: ['45', '55', '115'],
      certa: 1,
      dica: 'Ache as duas linhas na tabela. A pergunta quer a diferença.',
      enganos: {
        '45': 'Quarenta e cinco é o que o Leste rendeu. Compare Norte e Sul.',
        '115': 'Cento e quinze é a soma dos dois. A pergunta quer quanto a mais.',
      },
      conta: (x) => x.celula(1) - x.celula(2),
    },
  ],
  fim: 'Norte rendeu 85 gramas e Sul, 30: 55 a mais. Em ordem, o maior e o menor aparecem na hora.',
})

const problemaTesteResultado = apresentar({
  nome: 'Problema, teste e resultado',
  fala: 'A roda lisa atolava na poeira. A equipe testou uma com sulcos, e deu certo. Conte essa história em três slides.',
  arquivo: 'A roda do rover',
  art: 'rover',
  slides: [
    [
      'O problema',
      'No slide 1, conte o que acontecia com a roda lisa.',
      'Diga o que dava errado e onde.',
      'A roda lisa atolava na poeira.',
    ],
    [
      'O teste',
      'No slide 2, conte o que a equipe mudou e testou.',
      'Mude uma coisa só de cada vez: aqui, foi a roda.',
      'Trocamos por uma roda com sulcos e demos 20 voltas.',
    ],
    [
      'O resultado',
      'No slide 3, conte o que aconteceu depois da mudança.',
      'Compare com o problema do slide 1.',
      'O rover não atolou nenhuma vez.',
    ],
  ],
  perguntas: [
    {
      texto: 'E se a equipe trocasse a roda e o motor de uma vez?',
      opcoes: [
        'Não daria para saber o que resolveu',
        'O teste seria mais rápido e melhor',
        'O resultado seria sempre igual',
      ],
      certa: 0,
      dica: 'Se o rover andasse bem, de quem seria o mérito?',
      enganos: {
        'O teste seria mais rápido e melhor':
          'Mais rápido, sim. Mas quem resolveu: a roda ou o motor?',
      },
    },
  ],
  fim: 'Problema, teste e resultado, nessa ordem. Quem mudou uma coisa só sabe dizer o que funcionou.',
})

const ROVER_VELHO = folha(
  '00000000',
  '00000000',
  '00222200',
  '02222220',
  '02222220',
  '01100110',
  '01100110',
  '00000000',
)
const aAntenaNova: Missao = {
  nome: 'A antena nova',
  fala: 'O rover ganhou uma antena, e a imagem do diário ficou velha. Abra o projeto, desenhe a antena com outra cor e exporte de novo.',
  dica: 'Quem aceita mudança é o projeto. A imagem antiga continua como estava.',
  apps: 'Arquivos, Desenho, Lixeira',
  desenho: { colors: ['escuro', 'claro', 'azul', 'laranja'], size: 8 },
  arquivos: [
    arquivo('projeto', 'projeto', 'Rover', ROVER_VELHO, {
      ...info('1 página', 'dia 14, 9:00', 'Você'),
    }),
    arquivo('imagem', 'imagem', 'Rover.png', ROVER_VELHO, {
      ...info('1 página', 'dia 14, 9:05', 'Você'),
    }),
  ],
  passos: [
    [
      'Abrir o projeto',
      'Arquivos',
      'Em Arquivos, abra o projeto Rover.',
      'Há dois arquivos do rover. Um deles abre no Desenho.',
      'abriu:projeto',
    ],
    [
      'Desenhar a antena',
      'Desenho',
      'Desenhe a antena em cima do corpo. Use azul ou laranja.',
      'O corpo é claro e as rodas são escuras. A cor nova faz a antena aparecer.',
      'abriu:projeto + cores=3',
    ],
    [
      'Salvar e exportar',
      'Desenho',
      'Salve o projeto e depois exporte a imagem nova.',
      'Primeiro Salvar o projeto. Depois, Exportar imagem.',
      'cores=3 + exportou',
    ],
    [
      'Responder',
      '',
      'Este PC tem duas imagens agora. Pense na antiga e responda embaixo.',
      'Abra as duas imagens e compare.',
      'respondeu',
    ],
  ],
  faz: [
    'abrir projeto',
    `rascunho:Desenho ${ROVER}`,
    `salvar:pc projeto|Rover|${ROVER}`,
    `salvar:pc imagem|Rover.png|${ROVER}`,
  ],
  confere: [
    ['abriu:projeto', 'sim', 'Abra o projeto Rover. É ele que aceita mudança.'],
    [
      'cores',
      ['3', '4'],
      'A antena ainda não aparece. Desenhe com uma cor que o rover não tem: azul ou laranja.',
    ],
    ['exportou', 'sim', 'Salve o projeto com a antena e exporte a imagem de novo.'],
  ],
  perguntas: [
    {
      texto: 'O que aconteceu com a imagem antiga quando o projeto mudou?',
      opcoes: ['Nada, ela é uma cópia parada', 'Ganhou a antena sozinha', 'Foi para a Lixeira'],
      certa: 0,
      dica: 'A imagem mostra o desenho de quando foi exportada.',
      enganos: {
        'Ganhou a antena sozinha': 'Se fosse assim, não seria preciso exportar de novo.',
        'Foi para a Lixeira': 'Procure em Este PC: ela só sai de lá se alguém excluir.',
      },
    },
  ],
  fim: 'O projeto mudou, e a imagem antiga não. Toda vez que o desenho muda, é preciso exportar outra vez.',
}

const aMediaDaSemana = tabela({
  nome: 'A média da semana',
  fala: 'O rover andou distâncias diferentes em cada dia. Passe as fichas para a planilha e ache a média.',
  dica: 'A média é quanto o rover andaria por dia se todos os dias fossem iguais.',
  titulo: 'Quilômetros por dia',
  colunas: ['Dia', 'Quilômetros'],
  linhas: [
    ['Dia 11', 6],
    ['Dia 12', 3],
    ['Dia 13', 4],
    ['Dia 14', 7],
  ],
  preencher: true,
  comandos: ['soma', 'media', 'grafico'],
  usa: ['soma', 'media'],
  perguntas: [
    {
      texto: 'Em quantos dias o rover andou mais que a média?',
      opcoes: ['1', '2', '4'],
      certa: 1,
      dica: 'Ache a média e compare com o número de cada dia.',
      enganos: {
        '1': 'O dia 14 passou da média, mas outro dia também. Compare os quatro.',
        '4': 'Se os quatro passassem, a média seria maior. Compare um por um.',
      },
      conta: (x) => {
        const dias = x.coluna()
        return dias.filter((km) => km > x.soma() / dias.length).length
      },
    },
  ],
  fim: 'São 20 km em 4 dias: média de 5. Os dias 11 e 14 passaram dela, e os outros dois ficaram abaixo.',
})

const oRelatorioDoErro = escrever({
  nome: 'Aprender com o erro',
  fala: 'O rover parou no dia 13. Leia o registro e escreva o que aconteceu, por que e o que a equipe vai mudar.',
  dica: 'O registro traz os fatos. O texto explica o que eles mostram.',
  titulo: 'O rover parou',
  arquivo: 'O rover parou',
  apps: 'Arquivos, Texto',
  arquivos: [
    arquivo(
      'texto',
      'registro',
      'Registro do dia 13',
      '15h: bateria em 9%. 15h20: painel coberto de poeira. 15h40: o rover parou.',
      info('1 página', 'dia 13, 16:00', 'Equipe do rali'),
    ),
  ],
  antes: {
    passos: [
      [
        'Ler o registro',
        'Arquivos',
        'Em Arquivos, abra Registro do dia 13 e leia as três linhas.',
        'As horas mostram o que veio antes e o que veio depois.',
        'abriu:registro',
      ],
    ],
    faz: ['abrir registro'],
    confere: [['abriu:registro', 'sim', 'Falta ler Registro do dia 13 em Arquivos.']],
  },
  linhas: [
    [
      'O que aconteceu: ',
      'Em Texto, conte o que aconteceu com o rover.',
      'Só o fato, com a hora. O motivo vem na próxima linha.',
      'o rover parou às 15h40.',
    ],
    [
      'Por que: ',
      'Agora escreva o motivo que o registro mostra.',
      'O painel é que enche a bateria. O que havia em cima dele?',
      'a poeira cobriu o painel e a bateria acabou.',
    ],
    [
      'O que vamos mudar: ',
      'Escreva uma ideia para isso não acontecer de novo.',
      'A ideia precisa resolver o motivo que você escreveu.',
      'limpar o painel a cada duas horas.',
    ],
  ],
  perguntas: [
    {
      texto: 'Que mudança resolve o motivo da parada?',
      opcoes: ['Limpar o painel no caminho', 'Trocar a cor do rover', 'Andar mais depressa'],
      certa: 0,
      dica: 'O painel coberto deixou de encher a bateria.',
      enganos: {
        'Trocar a cor do rover': 'A cor não tira a poeira do painel. Volte ao motivo.',
        'Andar mais depressa': 'Assim a bateria acaba antes. Volte ao motivo.',
      },
    },
  ],
  fim: 'O fato, o motivo e a mudança, nessa ordem. Escrever o erro sem culpar ninguém ajuda a equipe a melhorar.',
})

const aEntregaDoRali: Missao = {
  nome: 'A entrega do rali',
  fala: 'Monte a pasta Entrega com a versão pronta de cada coisa: o diário do dia 14, a imagem da bandeira e os slides.',
  dica: 'Quem recebe quer abrir e ver. O que ainda dá para mudar fica com você.',
  apps: 'Arquivos, Texto, Desenho, Slides, Lixeira',
  desenho: { colors: ['escuro', 'claro', 'azul', 'laranja'], size: 8 },
  arquivos: [
    arquivo('texto', 'diario', 'Diário do dia 14', 'O lado norte está firme. O radar mediu hoje.', {
      ...info('1 página', 'dia 14, 18:00', 'Você'),
    }),
    arquivo('texto', 'diariorascunho', 'Diário rascunho', 'O lado norte está...', {
      ...info('1 página', 'dia 14, 10:00', 'Você'),
    }),
    arquivo('projeto', 'projeto', 'Bandeira', BANDEIRA, {
      ...info('1 página', 'dia 14, 11:00', 'Você'),
    }),
    arquivo('imagem', 'imagem', 'Bandeira.png', BANDEIRA, {
      ...info('1 página', 'dia 14, 11:10', 'Você'),
    }),
    arquivo('slides', 'slides', 'Achado do dia 14', 'Onde pousar?~No lado norte, que está firme.', {
      ...info('2 slides', 'dia 14, 17:00', 'Você'),
    }),
  ],
  passos: [
    [
      'Criar a pasta',
      'Arquivos',
      'Em Este PC, crie a pasta Entrega.',
      'Com nada escolhido, o botão Nova pasta aparece no alto da janela.',
      'tem:entrega:pc',
    ],
    [
      'Copiar o que está pronto',
      'Arquivos',
      'Copie para a pasta o diário pronto, a imagem da bandeira e os slides.',
      'Abra os que parecem iguais e compare. Um diário está pela metade.',
      'em:diario:entrega + em:imagem:entrega + em:slides:entrega',
    ],
    [
      'Responder',
      '',
      'A entrega está montada. Pense no projeto que ficou de fora e responda embaixo.',
      'Quem recebe só vai olhar. Quem vai mudar a bandeira?',
      'respondeu',
    ],
  ],
  faz: ['nova:pc Entrega', 'copiar diario,imagem,slides', 'colar novo-1'],
  confere: [
    ['tem:entrega:pc', 'sim', 'Crie em Este PC uma pasta com o nome Entrega.'],
    ['em:diario:entrega', 'sim', 'Falta Diário do dia 14 na pasta Entrega.'],
    ['em:imagem:entrega', 'sim', 'Falta a imagem Bandeira.png na pasta Entrega.'],
    ['em:slides:entrega', 'sim', 'Faltam os slides Achado do dia 14 na pasta Entrega.'],
    ['em:diariorascunho:entrega', 'nao', 'O rascunho está pela metade. Tire da pasta Entrega.'],
    [
      'em:projeto:entrega',
      'nao',
      'O projeto da bandeira fica com você, para mudar depois. Entregue só a imagem.',
    ],
    ['em:diario:pc', 'sim', 'O diário saiu de Este PC. Use Copiar para continuar com o seu.'],
  ],
  perguntas: [
    {
      texto: 'Por que a imagem vai e o projeto fica?',
      opcoes: [
        'A imagem abre em qualquer lugar, e o projeto é para mudar',
        'O projeto é feio e a imagem é bonita',
        'O projeto já está velho',
      ],
      certa: 0,
      dica: 'Pense no que cada um dos dois deixa fazer.',
      enganos: {
        'O projeto é feio e a imagem é bonita':
          'Os dois mostram a mesma bandeira. O que muda é o uso.',
        'O projeto já está velho':
          'Os dois são do mesmo dia. O que muda é o que dá para fazer com cada um.',
      },
    },
  ],
  fim: 'A pasta leva só o que está pronto para ser visto. Rascunhos e projetos continuam com você.',
}

export const COMPUTACAO: [Parada, Parada, Parada] = [
  {
    nome: 'A rota da missão',
    sobre:
      'Cuidar das versões de um trabalho: comparar datas e autoria, guardar sem perder, compartilhar e trabalhar sem internet.',
    aprende:
      'Escolher a versão certa pelos detalhes do arquivo e manter uma cópia segura do trabalho.',
    casa: 'Peça que mostre um arquivo com mais de uma versão e explique como sabe qual é a que vale.',
    bncc: 'EF06CO08',
    niveis: [
      [aRotaMaisNova, oNomeEngana, deVoltaDaLixeira],
      [ficarComOsDois, cabeNoRover, quemPodeMudar],
      [aNotaSemSinal, asVersoesAntigas, aCopiaDeSeguranca],
    ],
  },
  {
    nome: 'Notícias da cratera',
    sobre:
      'Pesquisar e comparar fontes, reconhecer anúncio e golpe, e enviar só o que pode ser enviado.',
    aprende:
      'Conferir quem escreveu, quando e como sabe, e proteger senhas e dados de outras pessoas.',
    casa: 'Diante de uma mensagem com pressa, pergunte: quem mandou, o que ela pede e onde dá para conferir?',
    bncc: ['EF07CO07', 'EF07CO07', 'EF06CO09'],
    niveis: [
      [queLado, oRelatorioCerto, anuncioDisfarcado],
      [quantoGelo, aMensagemEstranha, guardarAFonte],
      [asDuasEstaoCertas, umaMedidaSo, semNomes],
    ],
  },
  {
    nome: 'O diário do rali',
    sobre:
      'Documentar um trabalho: desenhar, escrever, organizar dados, apresentar e entregar a versão pronta.',
    aprende:
      'Contar o que foi feito e como se sabe, com a ferramenta certa para cada parte do trabalho.',
    casa: 'Escolham algo que deu errado em um projeto e contem em três partes: o que houve, por que e o que mudar.',
    bncc: 'EF07CO11',
    niveis: [
      [oDesenhoDoRover, oDiarioDoDia, oAchadoDoDia],
      [gramasPorLugar, problemaTesteResultado, aAntenaNova],
      [aMediaDaSemana, oRelatorioDoErro, aEntregaDoRali],
    ],
  },
]
