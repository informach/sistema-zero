/** Computação do Arquiteto (13 a 14 anos), no Festival da Praça: arquivos, fontes e apresentação. */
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

/* ══ 1. O cartaz em versões ══ */

const aEntregaDaGrafica: Missao = {
  nome: 'A entrega para a gráfica',
  fala: 'A gráfica precisa do cartaz pronto. Separe a imagem final do projeto que ainda pode mudar.',
  dica: 'O projeto abre no Desenho e muda. A imagem mostra o resultado e serve para imprimir.',
  apps: 'Arquivos, Desenho, Lixeira',
  arquivos: [
    pasta('bandas', 'Bandas', { info: { when: 'segunda, 14:20' } }),
    arquivo('projeto', 'projeto', 'Cartaz do festival', '', {
      art: 'cartaz',
      ...info('8 MB', 'hoje, 9:40', 'Equipe de arte', 'Dá para editar'),
    }),
    arquivo('imagem', 'imagem', 'Cartaz final', '', {
      art: 'cartaz',
      ...info('3 MB', 'hoje, 9:52', 'Equipe de arte', 'Para imprimir'),
    }),
    pasta('grafica', 'Para a gráfica', { info: { when: 'ontem, 17:10' } }),
  ],
  passos: [
    [
      'Achar o projeto',
      'Arquivos',
      'Em Arquivos, escolha cada cartaz e leia os detalhes. Abra o que é o projeto.',
      'Os detalhes dizem o tipo do arquivo e a situação dele.',
      'abriu:projeto',
    ],
    [
      'Copiar a imagem',
      'Arquivos',
      'Agora copie a imagem final. O projeto fica com a equipe.',
      'A imagem é a que está pronta para imprimir.',
      'pegou:imagem',
    ],
    [
      'Colar em Para a gráfica',
      'Arquivos',
      'Abra a pasta Para a gráfica e cole.',
      'Se você copiou, a imagem também continua em Este PC.',
      'em:imagem:grafica',
    ],
    [
      'Conferir a pasta',
      '',
      'A entrega está separada. Responda embaixo.',
      'Qual dos dois arquivos ainda dá para editar?',
      'respondeu',
    ],
  ],
  faz: ['abrir projeto', 'copiar imagem', 'colar grafica'],
  confere: [
    ['abriu:projeto', 'sim', 'Falta abrir o projeto. É o cartaz que dá para editar.'],
    ['em:imagem:grafica', 'sim', 'A pasta Para a gráfica ainda não tem a imagem final.'],
    [
      'em:projeto:grafica',
      'nao',
      'O projeto foi junto. A gráfica só precisa do que está pronto. Volte a ação.',
    ],
    ['em:imagem:pc', 'sim', 'A imagem saiu de Este PC. Use Copiar para a equipe ter a dela.'],
  ],
  perguntas: [
    {
      texto: 'Se a data do show mudar, qual arquivo a equipe abre para corrigir?',
      opcoes: ['O projeto', 'A imagem final', 'Qualquer um dos dois'],
      certa: 0,
      dica: 'Um dos dois guarda cada parte do desenho separada.',
      enganos: {
        'A imagem final': 'Na imagem, tudo já virou uma figura só. O texto não muda mais.',
        'Qualquer um dos dois': 'A imagem é só o retrato do projeto. Ela não abre para editar.',
      },
    },
  ],
  fim: 'O projeto serve para continuar mudando. A imagem serve para entregar.',
}

const oProgramaCerto: Missao = {
  nome: 'O programa certo na pasta',
  fala: 'O horário mudou, e a pasta Para a gráfica está com o programa antigo. Troque pelo novo, que está na Nuvem.',
  dica: 'Os dois arquivos têm o mesmo nome. Só abrindo dá para saber qual é qual.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    pasta('grafica', 'Para a gráfica'),
    arquivo('texto', 'antigo', 'Programa', 'Sábado: Banda Maré às 18 horas.', {
      folder: 'grafica',
      ...info('1 página', 'ontem, 16:20', 'Produção'),
    }),
    arquivo('texto', 'atual', 'Programa', 'Sábado: Banda Maré às 19 horas.', {
      folder: 'nuvem',
      ...info('1 página', 'hoje, 10:05', 'Produção'),
    }),
  ],
  passos: [
    [
      'Ler os dois',
      'Arquivos',
      'Abra o Programa da Nuvem e o da pasta Para a gráfica. Compare o horário.',
      'Os detalhes também mostram quando cada um mudou.',
      'abriu:atual + abriu:antigo',
    ],
    [
      'Trocar o antigo',
      'Arquivos',
      'Copie o da Nuvem, cole na pasta e escolha trocar o antigo.',
      'Aqui não vale ficar com os dois: a gráfica não saberia qual imprimir.',
      'em:atual:grafica + em:antigo:lixo',
    ],
    [
      'Responder',
      '',
      'A pasta tem um programa só. Responda embaixo.',
      'Trocar tira o antigo da pasta, mas ele ainda existe em um lugar.',
      'respondeu',
    ],
  ],
  faz: ['abrir atual', 'abrir antigo', 'copiar atual', 'trocar grafica'],
  confere: [
    ['abriu:atual', 'sim', 'Falta abrir o Programa que está na Nuvem.'],
    ['abriu:antigo', 'sim', 'Falta abrir o Programa que está na pasta Para a gráfica.'],
    ['em:atual:grafica', 'sim', 'O Programa das 19 horas ainda não está na pasta.'],
    [
      'em:antigo:grafica',
      'nao',
      'O Programa das 18 horas continua na pasta. A gráfica poderia imprimir o errado.',
    ],
  ],
  perguntas: [
    {
      texto: 'E se a equipe precisar rever o programa das 18 horas?',
      opcoes: ['Ele está na Lixeira', 'Ele sumiu para sempre', 'Ele voltou para a Nuvem'],
      certa: 0,
      dica: 'Olhe na área de trabalho onde ficam as coisas tiradas.',
      enganos: {
        'Ele sumiu para sempre': 'Só some quando alguém esvazia a Lixeira. Abra e veja.',
        'Ele voltou para a Nuvem': 'Na Nuvem está o das 19 horas. O antigo foi para outro lugar.',
      },
    },
  ],
  fim: 'Quem recebe a pasta precisa achar uma versão só. O programa das 18 horas ainda está na Lixeira, por garantia.',
}

const aPastaDaImprensa: Missao = {
  nome: 'A pasta da imprensa',
  fala: 'O jornal pediu material do festival. Crie a pasta Imprensa e leve para ela só o que pode ser publicado.',
  dica: 'Antes de levar um arquivo, pense: quem está nele aceitaria ver isso no jornal?',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('imagem', 'foto', 'Foto do palco', '', {
      art: 'palco',
      ...info('4 MB', 'hoje, 8:15', 'Equipe de arte'),
    }),
    arquivo('texto', 'nota', 'Nota para o jornal', 'O festival tem 3 noites e 12 bandas.', {
      ...info('1 página', 'hoje, 9:00', 'Produção'),
    }),
    arquivo('tabela', 'contatos', 'Contatos das bandas', 'Nome, telefone e endereço de cada um.', {
      ...info('2 páginas', 'segunda, 14:30', 'Produção'),
    }),
    arquivo('texto', 'rascunho', 'Rascunho da nota', 'O festival tem 2 noites. Confirmar.', {
      ...info('1 página', 'segunda, 11:10', 'Produção'),
    }),
  ],
  passos: [
    [
      'Criar a pasta',
      'Arquivos',
      'Em Este PC, crie uma pasta com o nome Imprensa.',
      'Com nenhum arquivo escolhido, aparece o botão Nova pasta.',
      'tem:imprensa:pc',
    ],
    [
      'Mover o que pode sair',
      'Arquivos',
      'Leia os arquivos. Recorte os dois que o jornal pode publicar e cole em Imprensa.',
      'Um dos textos ainda tem uma dúvida escrita. Outro arquivo tem dados das pessoas.',
      'em:foto:imprensa + em:nota:imprensa',
    ],
    [
      'Responder',
      '',
      'A pasta está pronta para o jornal. Responda embaixo.',
      'Pense em quem atende o telefone que está em Contatos das bandas.',
      'respondeu',
    ],
  ],
  faz: ['nova:pc Imprensa', 'recortar foto,nota', 'colar novo-1'],
  confere: [
    ['tem:imprensa:pc', 'sim', 'A pasta Imprensa ainda não existe em Este PC.'],
    [
      'em:contatos:imprensa',
      'nao',
      'Contatos das bandas tem telefone e endereço. Isso não vai para o jornal. Volte a ação.',
    ],
    [
      'em:rascunho:imprensa',
      'nao',
      'O rascunho ainda tem uma dúvida e um número errado. Leve só a nota pronta.',
    ],
    ['em:foto:imprensa', 'sim', 'Falta a foto do palco na pasta Imprensa.'],
    ['em:nota:imprensa', 'sim', 'Falta a nota pronta na pasta Imprensa.'],
  ],
  perguntas: [
    {
      texto: 'O jornal quer falar com uma banda. O que a produção faz?',
      opcoes: [
        'Pergunta à banda e passa o contato só se ela aceitar',
        'Manda a tabela inteira de contatos',
        'Publica o telefone na nota',
      ],
      certa: 0,
      dica: 'O telefone é da banda. Quem decide se ele pode ser passado?',
      enganos: {
        'Manda a tabela inteira de contatos':
          'Assim o jornal recebe os dados de todas as bandas, e não só da que ele procura.',
        'Publica o telefone na nota': 'Na nota, qualquer pessoa da cidade teria o telefone.',
      },
    },
  ],
  fim: 'Foto e nota saem na pasta Imprensa. Telefone e endereço são dados pessoais: só saem com o aceite de quem é dono deles.',
}

const quemVeOQue: Missao = {
  nome: 'Quem vê o quê',
  fala: 'Na Nuvem, tudo está aberto para a equipe mudar. O Programa é só para ler, e Contatos das bandas é só seu.',
  dica: 'Cada arquivo tem a sua permissão. Dê a menor que ainda deixa a pessoa trabalhar.',
  apps: 'Arquivos, Texto',
  arquivos: [
    arquivo('texto', 'programa', 'Programa', 'Sexta, sábado e domingo, das 17 às 23 horas.', {
      folder: 'nuvem',
      ...info('1 página', 'hoje, 10:05', 'Você', 'A equipe pode mudar'),
    }),
    arquivo('tabela', 'contatos', 'Contatos das bandas', 'Nome, telefone e endereço de cada um.', {
      folder: 'nuvem',
      ...info('2 páginas', 'segunda, 14:30', 'Você', 'A equipe pode mudar'),
    }),
    arquivo('texto', 'ideias', 'Ideias de cartaz', 'Escreva aqui a sua ideia.', {
      folder: 'nuvem',
      ...info('1 página', 'ontem, 15:00', 'Você', 'A equipe pode mudar'),
    }),
  ],
  passos: [
    [
      'Programa: só leitura',
      'Arquivos',
      'Na Nuvem, escolha Programa, toque em Compartilhar e deixe a equipe só ler.',
      'Leia as três respostas que o computador oferece.',
      'acesso:programa=Leitura',
    ],
    [
      'Contatos: só você',
      'Arquivos',
      'Faça o mesmo com Contatos das bandas, mas deixe só para você.',
      'Telefone e endereço não são assunto da equipe inteira.',
      'acesso:programa=Leitura + acesso:contatos=Só eu',
    ],
    [
      'Responder',
      '',
      'Dois arquivos mudaram de permissão. Pense no terceiro e responda embaixo.',
      'Abra Ideias de cartaz e leia o que ele pede.',
      'respondeu',
    ],
  ],
  faz: ['acesso:programa Leitura', 'acesso:contatos Só eu'],
  confere: [
    [
      'acesso:programa',
      'Leitura',
      'O Programa ainda não está só para leitura.',
      {
        Edição: 'Assim qualquer pessoa muda o horário sem querer. A equipe só precisa ler.',
        'Só eu': 'Assim a equipe não abre o Programa. Ela precisa ler.',
      },
    ],
    [
      'acesso:contatos',
      'Só eu',
      'Contatos das bandas ainda está aberto para a equipe.',
      {
        Leitura: 'Quem lê já vê telefone e endereço de todos. Deixe só para você.',
        Edição: 'Assim a equipe lê e ainda muda os contatos. Deixe só para você.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'E Ideias de cartaz, com que permissão fica?',
      opcoes: ['A equipe pode mudar', 'A equipe só lê', 'Só eu'],
      certa: 0,
      dica: 'O arquivo pede que cada pessoa escreva nele.',
      enganos: {
        'A equipe só lê': 'Lendo, ninguém consegue deixar a própria ideia.',
        'Só eu': 'Assim ninguém nem veria o convite para escrever.',
      },
    },
  ],
  fim: 'Programa para ler, contatos só para você, ideias abertas para todos. A permissão depende do que há no arquivo.',
}

const oAnexoQueCabe = mandar({
  nome: 'O anexo que cabe',
  fala: 'A rádio aceita anexos de até 10 MB e quer tocar o anúncio do festival. Mande o áudio que cabe e está completo.',
  dica: 'Veja o tamanho e leia o que há em cada um. Mil KB dão cerca de 1 MB.',
  para: 'Rádio da cidade',
  arquivos: [
    arquivo('som', 'estudio', 'Anúncio de estúdio', 'Anúncio inteiro, 30 segundos, sem redução.', {
      ...info('24 MB', 'hoje, 8:00', 'Equipe de som'),
    }),
    arquivo('som', 'reduzido', 'Anúncio reduzido', 'Anúncio inteiro, 30 segundos.', {
      ...info('3 MB', 'hoje, 8:20', 'Equipe de som'),
    }),
    arquivo('som', 'teste', 'Anúncio de teste', 'Só os 4 primeiros segundos.', {
      ...info('80 KB', 'ontem, 17:00', 'Equipe de som'),
    }),
  ],
  certo: 'reduzido',
  apps: 'Mensagens, Arquivos',
  escolher: [
    'Compare o tamanho e o conteúdo dos três áudios. Em Mensagens, anexe o que serve.',
    'Um não passa no limite. Outro passa, mas está incompleto.',
  ],
  recado: 'Segue o anúncio do festival, com 30 segundos.',
  escrever: [
    'Escreva um recado que diga o que vai no anexo e quanto ele dura. Depois, envie.',
    'Quem recebe precisa saber o que é antes de abrir.',
  ],
  ficam: {
    estudio: 'Esse tem 24 MB. A rádio só recebe até 10.',
    teste: 'Esse é leve, mas só tem 4 segundos. O anúncio inteiro tem 30.',
  },
  perguntas: [
    {
      texto: 'O reduzido tem 3 MB e o de estúdio, 24. Quantas vezes ele é menor?',
      opcoes: ['8 vezes', '21 vezes', '72 vezes'],
      certa: 0,
      dica: 'Quantos arquivos de 3 MB ocupam o lugar de um de 24?',
      enganos: {
        '21 vezes': 'Vinte e um é a diferença em MB. A pergunta quer quantas vezes.',
        '72 vezes': 'Setenta e dois multiplica os dois tamanhos.',
      },
    },
  ],
  fim: 'O reduzido ocupa 3 MB, oito vezes menos, e toca os mesmos 30 segundos. Reduzir facilita o envio e guarda o original.',
})

const duasPessoasNoMesmo = escrever({
  nome: 'Duas pessoas no mesmo texto',
  fala: 'Duas pessoas mudaram o Aviso ao mesmo tempo, e cada uma arrumou uma parte. Junte as duas mudanças em um aviso novo.',
  dica: 'Escolher um dos dois joga fora o trabalho do outro. Procure o que cada um arrumou.',
  titulo: 'O aviso com as duas mudanças',
  arquivo: 'Aviso final',
  arquivos: [
    arquivo('texto', 'som', 'Aviso da equipe de som', 'Show às 19 horas, na praça.', {
      ...info('1 página', 'hoje, 10:02', 'Equipe de som'),
    }),
    arquivo('texto', 'arte', 'Aviso da equipe de arte', 'Show às 18 horas, na praça do lago.', {
      ...info('1 página', 'hoje, 10:03', 'Equipe de arte'),
    }),
    arquivo('texto', 'base', 'Aviso de ontem', 'Show às 18 horas, na praça.', {
      ...info('1 página', 'ontem, 18:00', 'Produção'),
    }),
  ],
  antes: {
    passos: [
      [
        'Ler os três',
        'Arquivos',
        'Abra o Aviso de ontem e os avisos das duas equipes. Veja o que cada uma mudou.',
        'Compare cada aviso com o de ontem: um mudou a hora e o outro, o lugar.',
        'abriu:base + abriu:som + abriu:arte',
      ],
    ],
    faz: ['abrir base', 'abrir som', 'abrir arte'],
    confere: [
      ['abriu:base', 'sim', 'Falta abrir o Aviso de ontem, que é o ponto de partida.'],
      ['abriu:som', 'sim', 'Falta abrir o aviso da equipe de som.'],
      ['abriu:arte', 'sim', 'Falta abrir o aviso da equipe de arte.'],
    ],
  },
  linhas: [
    [
      'Horário: ',
      'Na primeira linha, escreva o horário que uma das equipes corrigiu.',
      'Ontem era 18 horas. Quem mudou isso?',
      'show às 19 horas',
    ],
    [
      'Lugar: ',
      'Na segunda linha, escreva o lugar que a outra equipe corrigiu.',
      'Ontem era só “na praça”. Quem explicou melhor?',
      'na praça do lago',
    ],
  ],
  perguntas: [
    {
      texto: 'Qual é o aviso certo, com as duas mudanças?',
      opcoes: ['19 horas, na praça do lago', '18 horas, na praça do lago', '19 horas, na praça'],
      certa: 0,
      dica: 'Uma equipe acertou a hora. A outra acertou o lugar.',
      enganos: {
        '18 horas, na praça do lago': 'Esse é o aviso da equipe de arte, que não viu a hora nova.',
        '19 horas, na praça': 'Esse é o aviso da equipe de som, que não viu o lugar novo.',
      },
    },
  ],
  fim: 'O aviso final tem a hora de uma equipe e o lugar da outra. Comparar com a versão de antes mostra o que cada pessoa mudou.',
})

const aNuvemCheia: Missao = {
  nome: 'A Nuvem encheu',
  fala: 'A Nuvem tem 15 GB, e 14,2 estão ocupados. Libere espaço tirando só um arquivo, sem perder nada.',
  dica: 'Procure o que existe em dois lugares. O que só está na Nuvem não pode sair.',
  apps: 'Arquivos, Lixeira, Texto',
  arquivos: [
    arquivo('imagem', 'video-pc', 'Vídeo do ensaio', '', {
      art: 'violao',
      ...info('4 GB', 'segunda, 20:00', 'Equipe de som'),
    }),
    arquivo('imagem', 'video', 'Vídeo do ensaio', '', {
      folder: 'nuvem',
      art: 'violao',
      ...info('4 GB', 'segunda, 20:00', 'Equipe de som'),
    }),
    arquivo('imagem', 'show', 'Vídeo da abertura', '', {
      folder: 'nuvem',
      art: 'palco',
      ...info('9 GB', 'sexta, 23:10', 'Equipe de som'),
    }),
    arquivo('texto', 'contrato', 'Contratos', 'Os contratos das 12 bandas.', {
      folder: 'nuvem',
      ...info('1,2 GB', 'terça, 9:00', 'Produção'),
    }),
  ],
  passos: [
    [
      'Achar o repetido',
      'Arquivos',
      'Compare Este PC com a Nuvem. Exclua da Nuvem o único arquivo que tem cópia no computador.',
      'Nome, tamanho e data iguais mostram que é o mesmo arquivo.',
      'em:video:lixo',
    ],
    [
      'Responder',
      '',
      'A Nuvem ficou mais leve. Faça as contas e responda embaixo.',
      'Comece pelo espaço livre de antes: 15 menos 14,2.',
      'respondeu',
    ],
  ],
  faz: ['excluir video'],
  confere: [
    ['em:show:nuvem', 'sim', 'Vídeo da abertura só existe na Nuvem. Volte a ação.'],
    ['em:contrato:nuvem', 'sim', 'Contratos só existe na Nuvem. Volte a ação.'],
    ['em:video-pc:pc', 'sim', 'Essa era a cópia de Este PC. O espaço que falta é na Nuvem.'],
    ['em:video:nuvem', 'nao', 'A Nuvem continua cheia. Um vídeo de lá também está em Este PC.'],
  ],
  perguntas: [
    {
      texto: 'Quantos GB estão livres na Nuvem agora?',
      opcoes: ['0,8 GB', '4 GB', '4,8 GB'],
      certa: 2,
      dica: 'Some o que já estava livre com o tamanho do vídeo que saiu.',
      enganos: {
        '0,8 GB': 'Esse era o espaço livre antes de tirar o vídeo.',
        '4 GB': 'Quatro é o tamanho do vídeo. Antes já havia um pouco livre.',
      },
    },
    {
      texto: 'Agora o vídeo do ensaio está em um lugar só. Qual é o risco?',
      opcoes: [
        'Se o computador quebrar, ele se perde',
        'Ele fica maior com o tempo',
        'A equipe apaga sem querer pela Nuvem',
      ],
      certa: 0,
      dica: 'Pense no que uma cópia em outro lugar protege.',
      enganos: {
        'Ele fica maior com o tempo': 'O tamanho de um arquivo parado não muda.',
        'A equipe apaga sem querer pela Nuvem': 'Ele não está mais na Nuvem. Está em Este PC.',
      },
    },
  ],
  fim: 'Havia 0,8 GB livre. Com os 4 do vídeo, são 4,8 GB. Quem libera espaço troca uma cópia de segurança por lugar.',
}

const deQuemEAFoto: Missao = {
  nome: 'De quem é a foto?',
  fala: 'O cartaz precisa de uma foto. Leia as autorizações, leve a que pode ser usada e escreva no nome dela quem fotografou.',
  dica: 'Achar uma foto na internet não dá o direito de usar. Quem fez e quem aparece precisam aceitar.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    pasta('cartaz', 'Cartaz'),
    arquivo(
      'texto',
      'autorizacoes',
      'Autorizações',
      'Palco à noite: o Estúdio Luz autorizou, com crédito. Público: falta o aceite de quem aparece. Violão: achada na internet, sem autor.',
      { ...info('1 página', 'hoje, 8:40', 'Produção') },
    ),
    arquivo('imagem', 'palco', 'Palco à noite', '', {
      art: 'palco',
      ...info('5 MB', 'sexta, 21:00', 'Estúdio Luz'),
    }),
    arquivo('imagem', 'publico', 'Público', '', {
      art: 'bandeira',
      ...info('6 MB', 'sexta, 21:30', 'Produção'),
    }),
    arquivo('imagem', 'violao', 'Violão', '', {
      art: 'violao',
      ...info('1 MB', 'ontem, 12:00', 'Sem autor'),
    }),
  ],
  passos: [
    [
      'Ler as autorizações',
      'Arquivos',
      'Abra o arquivo Autorizações e veja o que ele diz de cada foto.',
      'Ele fala das três fotos, uma por uma.',
      'abriu:autorizacoes',
    ],
    [
      'Levar a foto certa',
      'Arquivos',
      'Copie para a pasta Cartaz a foto que o festival pode usar.',
      'Só uma tem o aceite de quem fotografou.',
      'em:palco:cartaz',
    ],
    [
      'Dar o crédito',
      'Arquivos',
      'Na pasta Cartaz, mude o nome da foto para Palco, foto do Estúdio Luz.',
      'Crédito é dizer quem fez. Foi essa a condição do estúdio.',
      'tem:palco-foto-do-estudio-luz:cartaz',
    ],
    [
      'Responder',
      '',
      'A foto está na pasta, com o crédito. Responda embaixo.',
      'Releia o que falta para usar a foto do público.',
      'respondeu',
    ],
  ],
  faz: [
    'abrir autorizacoes',
    'copiar palco',
    'colar cartaz',
    'renomear:novo-1 Palco, foto do Estúdio Luz',
  ],
  confere: [
    ['abriu:autorizacoes', 'sim', 'Falta ler Autorizações antes de escolher a foto.'],
    ['em:publico:cartaz', 'nao', 'Quem aparece na foto do público ainda não aceitou.'],
    ['em:violao:cartaz', 'nao', 'Ninguém sabe quem fez a foto do violão. Ela não pode ser usada.'],
    ['em:palco:cartaz', 'sim', 'A foto autorizada ainda não está na pasta Cartaz.'],
    [
      'tem:palco-foto-do-estudio-luz:cartaz',
      'sim',
      'O nome da foto ainda não diz quem fez. Use Palco, foto do Estúdio Luz.',
    ],
  ],
  perguntas: [
    {
      texto: 'O que falta para usar a foto do público?',
      opcoes: ['O aceite de quem aparece nela', 'Uma imagem maior', 'Nada, foi tirada na praça'],
      certa: 0,
      dica: 'A produção fez a foto. Mas há rostos nela.',
      enganos: {
        'Uma imagem maior': 'O tamanho serve. O problema é quem está na foto.',
        'Nada, foi tirada na praça':
          'Estar na rua não é aceitar aparecer em um cartaz. Leia as autorizações.',
      },
    },
  ],
  fim: 'A foto do palco tem autorização e leva o nome do estúdio. Direito de quem fez e aceite de quem aparece são duas coisas.',
}

const umLinkEmVezDeCopias = mandar({
  nome: 'Um link em vez de cópias',
  fala: 'Cada banda tem uma cópia do Programa, e cada cópia diz um horário. Mande a todas o link do que está na Nuvem.',
  dica: 'Cópia para no tempo. O link abre sempre o mesmo arquivo, do jeito que ele está hoje.',
  para: 'Todas as bandas',
  apps: 'Arquivos, Mensagens, Texto',
  arquivos: [
    arquivo('texto', 'programa', 'Programa', 'Sábado: Banda Maré às 19 horas.', {
      folder: 'nuvem',
      ...info('1 página', 'hoje, 10:05', 'Você', 'Só você abre'),
    }),
    arquivo('link', 'link', 'Link do Programa', 'Endereço do Programa na Nuvem', {
      ...info('1 KB', 'hoje, 10:06', 'Você'),
    }),
    arquivo('texto', 'copia', 'Programa, cópia', 'Sábado: Banda Maré às 19 horas.', {
      ...info('1 página', 'hoje, 10:07', 'Você'),
    }),
  ],
  antes: {
    passos: [
      [
        'Abrir para leitura',
        'Arquivos',
        'Na Nuvem, escolha Programa, toque em Compartilhar e deixe a equipe só ler.',
        'Sem essa permissão, o link abre uma porta trancada.',
        'acesso:programa=Leitura',
      ],
    ],
    faz: ['acesso:programa Leitura'],
    confere: [
      [
        'acesso:programa',
        'Leitura',
        'O Programa ainda está fechado. Quem tocar no link não consegue ler.',
        {
          Edição: 'Assim qualquer banda muda o horário das outras. Elas só precisam ler.',
          'Só eu': 'Assim o link não abre para ninguém. Deixe a equipe ler.',
        },
      ],
    ],
  },
  certo: 'link',
  escolher: [
    'Em Mensagens, anexe o link, e não a cópia.',
    'A cópia está certa hoje. Pense no que acontece se o horário mudar amanhã.',
  ],
  recado: 'O Programa atualizado fica sempre neste link.',
  escrever: [
    'Escreva um recado que explique o que o link abre e envie.',
    'Diga que ele mostra sempre o Programa atualizado.',
  ],
  ficam: {
    copia: 'A cópia está certa hoje, mas não muda junto com o Programa. Mande o link.',
    programa: 'Anexar o Programa também manda uma cópia. O link leva ao arquivo da Nuvem.',
  },
  perguntas: [
    {
      texto: 'O horário muda amanhã. O que vê quem tem o link?',
      opcoes: ['O horário novo', 'O horário de hoje', 'Nada, o link vence'],
      certa: 0,
      dica: 'O link não guarda o texto. Ele leva até o arquivo.',
      enganos: {
        'O horário de hoje': 'Isso aconteceria com a cópia. O link abre o arquivo que você mudou.',
        'Nada, o link vence': 'O link funciona enquanto o arquivo estiver na Nuvem, com permissão.',
      },
    },
  ],
  fim: 'Um arquivo só na Nuvem e um link para todos: quando ele muda, todos veem. Com cópias, cada banda ficaria com um horário.',
})

/* ══ 2. De onde veio a notícia? ══ */

const oShowDeSabado = pesquisar({
  nome: 'O show foi cancelado?',
  fala: 'O fã-clube espalhou que o show acabou. Compare as origens antes de concluir.',
  dica: 'Quem organiza sabe em primeira mão. Os outros precisam dizer com quem falaram.',
  busca: 'show de sábado',
  paginas: [
    fonte({
      id: 'producao',
      titulo: 'Show de sábado muda de horário',
      quem: 'Produção do festival',
      quando: 'Dia 20',
      texto: 'Por causa da chuva, o show de sábado passa para as 19 horas.',
      origem: 'producao',
      busca: 'show sabado horario chuva festival',
      sabe: 'Organiza o show',
      fatos: { Evidência: 'Decisão oficial' },
    }),
    fonte({
      id: 'jornal',
      titulo: 'Festival confirma novo horário',
      quem: 'Jornal da cidade',
      quando: 'Dia 20',
      texto: 'A produção confirmou à reportagem o novo horário do show de sábado: 19 horas.',
      origem: 'jornal',
      busca: 'show sabado festival confirma horario',
      sabe: 'Falou com a produção',
      fatos: { Evidência: 'Confirmação' },
    }),
    fonte({
      id: 'faclube',
      titulo: 'Show cancelado?',
      quem: 'Fã-clube da banda',
      quando: 'Dia 20',
      texto: 'Estão dizendo no grupo que o show de sábado acabou. Alguém sabe?',
      origem: 'faclube',
      busca: 'show sabado cancelado banda',
      sabe: 'Leu em um grupo',
      fatos: { Evidência: 'Nenhuma' },
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'bilheteria',
      titulo: 'Ingressos com desconto para sábado',
      quem: 'Bilheteria rápida',
      quando: 'Dia 20',
      texto: 'Garanta o seu antes que acabe o show de sábado.',
      origem: 'bilheteria',
      busca: 'show sabado ingresso desconto',
      sabe: 'Quer vender',
      fatos: { Evidência: 'Nenhuma' },
      resto: { ad: true },
    }),
  ],
  certas: ['producao', 'jornal'],
  citar: 'Abra cada página, avalie a origem e cite as duas que sabem do que falam.',
  ondeOlhar: 'As linhas “Como sabe?” e “Evidência” mostram de onde veio a informação.',
  falta: 'Cite quem organiza o show e quem confirmou com a organização.',
  porque: {
    faclube: 'O fã-clube faz uma pergunta. Ele não falou com ninguém da produção.',
    bilheteria: 'Isso é anúncio. Ele quer vender ingresso, e não informar o horário.',
  },
  perguntas: [
    {
      texto: 'O que dá para afirmar?',
      opcoes: ['O show foi para as 19 h', 'O show acabou', 'Ainda não se sabe'],
      certa: 0,
      dica: 'Junte o que a produção e o jornal escreveram.',
      enganos: {
        'O show acabou': 'Só o fã-clube fala nisso, e com ponto de interrogação.',
        'Ainda não se sabe': 'Quem organiza já decidiu, e o jornal confirmou.',
      },
    },
  ],
  fim: 'A produção decidiu e o jornal confirmou com ela: 19 horas. Boato cresce no grupo, mas não tem origem.',
})

const fotoDeOutroAno = pesquisar({
  nome: 'A foto de outro ano',
  fala: 'Uma foto da praça alagada está correndo pelos grupos. Descubra de quando ela é e como a praça está hoje.',
  dica: 'A foto pode ser verdadeira e a legenda, não. Procure onde ela apareceu primeiro.',
  busca: 'praça alagada',
  paginas: [
    fonte({
      id: 'grupo',
      titulo: 'Praça alagada HOJE',
      quem: 'Perfil Cidade Agora',
      quando: 'Dia 20',
      texto: 'Olha como está a praça do festival! Passe adiante.',
      origem: 'perfil',
      busca: 'praca alagada festival foto',
      sabe: 'Recebeu em um grupo',
      resto: { art: 'chuva', kind: 'encaminhada' },
    }),
    fonte({
      id: 'arquivo',
      titulo: 'A cheia da praça, seis anos atrás',
      quem: 'Arquivo do jornal',
      quando: 'Há 6 anos',
      texto: 'A mesma foto saiu na primeira página depois da grande chuva.',
      origem: 'jornal',
      busca: 'praca alagada cheia foto arquivo',
      sabe: 'Fez a foto',
      resto: { art: 'chuva' },
    }),
    fonte({
      id: 'camera',
      titulo: 'A praça agora',
      quem: 'Produção do festival',
      quando: 'Dia 20',
      texto: 'A câmera mostra o chão molhado, sem alagamento.',
      origem: 'producao',
      busca: 'praca alagada camera festival agora',
      sabe: 'Câmera da praça',
      resto: { art: 'praca' },
    }),
    fonte({
      id: 'loja',
      titulo: 'Botas para praça alagada',
      quem: 'Loja da esquina',
      quando: 'Dia 20',
      texto: 'Não molhe o pé no festival. Leve duas.',
      origem: 'loja',
      busca: 'praca alagada botas festival',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['arquivo', 'camera'],
  citar: 'Cite duas páginas: a que mostra de quando é a foto e a que mostra a praça hoje.',
  ondeOlhar: 'Duas páginas usam a mesma foto. Compare a linha “Quando” das duas.',
  falta: 'Cite quem fez a foto e quem mostra a praça agora.',
  porque: {
    grupo: 'O perfil recebeu a foto em um grupo e não diz quem fez nem quando.',
    loja: 'A loja quer vender botas. Ela não mostra a praça.',
  },
  perguntas: [
    {
      texto: 'O que está errado no que correu pelos grupos?',
      opcoes: ['A data', 'O lugar', 'A foto foi montada'],
      certa: 0,
      dica: 'A foto é da praça mesmo. O que a legenda diz que não combina com o jornal?',
      enganos: {
        'O lugar': 'É a mesma praça. Compare quando a foto foi feita.',
        'A foto foi montada': 'O jornal fez essa foto. Ela é verdadeira, mas de outro dia.',
      },
    },
  ],
  fim: 'A foto é real, de seis anos atrás. Uma imagem verdadeira com a data errada também engana.',
})

const ingressoBaratoDemais = pesquisar({
  nome: 'Barato demais',
  fala: 'Apareceu ingresso por R$ 5, e o normal é R$ 60. Descubra onde o festival vende antes de alguém pagar.',
  dica: 'Preço muito baixo e pressa andam juntos no golpe. Veja para quem vai o dinheiro.',
  busca: 'ingresso do festival',
  paginas: [
    fonte({
      id: 'relampago',
      titulo: 'Ingresso do festival por R$ 5',
      quem: 'Revenda relâmpago',
      quando: 'Dia 20',
      texto: 'Só hoje! Pague por Pix para a conta de uma pessoa e receba depois.',
      origem: 'relampago',
      busca: 'ingresso festival barato comprar',
      sabe: 'Quer vender',
      fatos: { 'Paga para': 'Uma pessoa' },
      resto: { ad: true },
    }),
    fonte({
      id: 'oficial',
      titulo: 'Ingressos do Festival da Praça',
      quem: 'Bilheteria do festival',
      quando: 'Dia 18',
      texto: 'O ingresso custa R$ 60. A compra gera um código na hora.',
      origem: 'bilheteria',
      busca: 'ingresso festival comprar praca',
      sabe: 'Vende os ingressos',
      fatos: { 'Paga para': 'Festival da Praça' },
    }),
    fonte({
      id: 'onde',
      titulo: 'Onde comprar sem erro',
      quem: 'Produção do festival',
      quando: 'Dia 19',
      texto: 'Só a bilheteria do festival vende ingresso. Não há revenda.',
      origem: 'producao',
      busca: 'ingresso festival comprar onde revenda',
      sabe: 'Organiza o festival',
      fatos: { 'Paga para': 'Festival da Praça' },
    }),
    fonte({
      id: 'relato',
      titulo: 'Paguei R$ 5 e nada chegou',
      quem: 'Relato de visitante',
      quando: 'Dia 20',
      texto: 'Mandei o Pix de manhã. O perfil me bloqueou.',
      origem: 'relato',
      busca: 'ingresso festival paguei',
      sabe: 'Aconteceu com a pessoa',
      fatos: { 'Paga para': 'Uma pessoa' },
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['oficial', 'onde'],
  citar: 'Abra as páginas e cite as duas que mostram onde o festival vende.',
  ondeOlhar: 'Compare quem recebe o dinheiro em cada página.',
  falta: 'Cite a bilheteria do festival e a produção.',
  porque: {
    relampago: 'Esse é o próprio anúncio suspeito. A produção diz que não há revenda.',
    relato: 'O relato avisa do golpe, mas não diz onde o festival vende.',
  },
  perguntas: [
    {
      texto: 'Que sinais mostram que é golpe?',
      opcoes: [
        'Preço baixo demais e Pix para uma pessoa',
        'O ingresso ter um código',
        'A bilheteria cobrar R$ 60',
      ],
      certa: 0,
      dica: 'O que a página de R$ 5 tem que a bilheteria não tem?',
      enganos: {
        'O ingresso ter um código': 'O código é da bilheteria oficial, e chega na hora.',
        'A bilheteria cobrar R$ 60': 'Esse é o preço que a organização confirma.',
      },
    },
  ],
  fim: 'Só a bilheteria vende. Preço doze vezes menor, pressa e Pix para uma pessoa são sinais para parar e conferir.',
})

const aindaHaLugar = pesquisar({
  nome: 'Ainda há lugar?',
  fala: 'O fã-clube diz que os ingressos acabaram. Ache dois números oficiais e faça a conta você mesmo.',
  dica: 'Uma fonte diz quantas pessoas cabem. Outra diz quantos ingressos saíram.',
  busca: 'ingressos esgotados festival',
  paginas: [
    fonte({
      id: 'faclube',
      titulo: 'ESGOTOU!',
      quem: 'Fã-clube da banda',
      quando: 'Dia 20, 9h',
      texto: 'Não tem mais ingresso para o festival. Uma amiga me contou.',
      origem: 'faclube',
      busca: 'ingressos esgotados festival esgotou',
      sabe: 'Ouviu de uma amiga',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'cidade',
      titulo: 'Lotação da praça no festival',
      quem: 'Prefeitura',
      quando: 'Dia 12',
      texto: 'Por segurança, a praça recebe até 4.000 pessoas por noite.',
      origem: 'prefeitura',
      busca: 'ingressos festival lotacao praca pessoas',
      sabe: 'Vistoria dos bombeiros',
    }),
    fonte({
      id: 'vendas',
      titulo: 'Ingressos vendidos até agora',
      quem: 'Bilheteria do festival',
      quando: 'Dia 20, 18h',
      texto: 'Para sábado, saíram 3.850 ingressos.',
      origem: 'bilheteria',
      busca: 'ingressos festival vendidos esgotados sabado',
      sabe: 'Conta cada venda',
    }),
    fonte({
      id: 'antigas',
      titulo: 'Ingressos vendidos na primeira semana',
      quem: 'Bilheteria do festival',
      quando: 'Dia 7',
      texto: 'Para sábado, saíram 1.200 ingressos.',
      origem: 'bilheteria',
      busca: 'ingressos festival vendidos semana',
      sabe: 'Conta cada venda',
    }),
  ],
  certas: ['cidade', 'vendas'],
  citar: 'Cite a página que diz quantas pessoas cabem e a que diz quantos ingressos já saíram.',
  ondeOlhar: 'A bilheteria tem duas páginas. Compare a data das duas.',
  falta: 'Cite a lotação da praça e as vendas mais novas.',
  porque: {
    faclube: 'O fã-clube ouviu de uma amiga. Não há número na página.',
    antigas: 'Esse número é do dia 7. A bilheteria tem um mais novo.',
  },
  concluir: 'Com os dois números, faça a conta e responda embaixo.',
  perguntas: [
    {
      texto: 'Quantos ingressos ainda há para sábado?',
      opcoes: ['Nenhum', '150', '2.800'],
      certa: 1,
      dica: 'Tire os vendidos da lotação.',
      enganos: {
        Nenhum: 'Isso é o que o fã-clube diz. Faça a conta com os dois números.',
        '2.800': 'Essa conta usa as vendas do dia 7. Há um número mais novo.',
      },
    },
  ],
  fim: 'De 4.000 lugares, 3.850 já saíram: restam 150. Com dois dados confiáveis, você confere uma notícia sozinho.',
})

const quemPagouOEstudo = pesquisar({
  nome: 'Quem pagou o estudo?',
  fala: 'Um “estudo” diz que um protetor de ouvido é o melhor do mundo. Cite duas páginas que não ganham com a sua escolha.',
  dica: 'Um estudo pago por quem vende pode até acertar, mas precisa de outro que confirme.',
  busca: 'protetor de ouvido para show',
  paginas: [
    fonte({
      id: 'marca',
      titulo: 'Estudo prova: SomLeve é o melhor',
      quem: 'Marca SomLeve',
      quando: 'Dia 15',
      texto: 'Testamos o nosso protetor em show, e ele venceu. Peça o seu.',
      origem: 'marca',
      busca: 'protetor ouvido show estudo melhor',
      sabe: 'Testou só o próprio',
      fatos: { 'Quem pagou?': 'A própria marca' },
    }),
    fonte({
      id: 'laboratorio',
      titulo: 'Seis protetores comparados',
      quem: 'Laboratório de audição',
      quando: 'Dia 2',
      texto: 'Medimos os seis no mesmo volume. Quatro protegem igual, com preços diferentes.',
      origem: 'universidade',
      busca: 'protetor ouvido show teste comparacao',
      sabe: 'Mediu os seis',
      fatos: { 'Quem pagou?': 'A universidade' },
    }),
    fonte({
      id: 'posto',
      titulo: 'Como ouvir show sem se machucar',
      quem: 'Posto de saúde',
      quando: 'Dia 10',
      texto: 'Use protetor, fique longe da caixa de som e faça pausas.',
      origem: 'saude',
      busca: 'protetor ouvido show cuidado saude',
      sabe: 'Atende quem se machuca',
      fatos: { 'Quem pagou?': 'Serviço público' },
    }),
    fonte({
      id: 'influencer',
      titulo: 'Meu protetor favorito para show',
      quem: 'Canal Vida de Palco',
      quando: 'Dia 16',
      texto: 'Uso SomLeve em tudo. Tem cupom com o meu nome.',
      origem: 'canal',
      busca: 'protetor ouvido show favorito cupom',
      sabe: 'Usa o produto',
      fatos: { 'Quem pagou?': 'Ganha por venda' },
      resto: { ad: true },
    }),
  ],
  certas: ['laboratorio', 'posto'],
  citar: 'Abra as páginas e cite as duas que não ganham nada com a venda.',
  ondeOlhar: 'A linha “Quem pagou?” mostra quem tem interesse na resposta.',
  falta: 'Cite o laboratório e o posto de saúde.',
  porque: {
    marca: 'A marca testou só o próprio produto e pagou o estudo. Procure quem comparou vários.',
    influencer: 'O canal ganha a cada venda com o cupom. Isso muda o que ele conta.',
  },
  perguntas: [
    {
      texto: 'O que torna o teste do laboratório mais confiável?',
      opcoes: ['Comparou vários, no mesmo volume', 'Achou um vencedor', 'É mais antigo'],
      certa: 0,
      dica: 'Um teste justo mede todos do mesmo jeito.',
      enganos: {
        'Achou um vencedor':
          'O laboratório achou quatro iguais. Quem anunciou um vencedor foi a marca.',
        'É mais antigo': 'A data não decide. Veja como cada um testou.',
      },
    },
  ],
  fim: 'O laboratório mediu seis protetores do mesmo jeito, sem vender nenhum. Quem paga e como testa mostram quanto confiar.',
})

const aMancheteExagera = pesquisar({
  nome: 'A manchete exagera',
  fala: 'A manchete diz que o festival destruiu a praça. Leia além do título e cite as duas páginas que contaram os estragos.',
  dica: 'A manchete quer que você toque. O que aconteceu está no texto.',
  busca: 'festival estragos na praça',
  paginas: [
    fonte({
      id: 'jornal',
      titulo: 'Festival DESTRÓI a praça',
      quem: 'Portal Notícia Já',
      quando: 'Dia 23',
      texto: 'Três bancos quebraram na noite de sábado. A troca está marcada para segunda.',
      origem: 'portal',
      busca: 'festival estragos praca destroi bancos',
      sabe: 'Foi até a praça',
    }),
    fonte({
      id: 'vistoria',
      titulo: 'Vistoria depois do festival',
      quem: 'Prefeitura',
      quando: 'Dia 23',
      texto: 'Dos 40 bancos, 3 quebraram. Grama, árvores e luzes estão inteiras.',
      origem: 'prefeitura',
      busca: 'festival estragos praca vistoria bancos',
      sabe: 'Contou item por item',
    }),
    fonte({
      id: 'comentario',
      titulo: 'Acabou a praça, que tristeza',
      quem: 'Comentário de leitor',
      quando: 'Dia 23',
      texto: 'Li a manchete e nem quis ver o resto. Nunca mais façam festival.',
      origem: 'comentario',
      busca: 'festival estragos praca opiniao',
      sabe: 'Só leu a manchete',
      resto: { kind: 'opiniao' },
    }),
    fonte({
      id: 'loja',
      titulo: 'Bancos novos para a sua praça',
      quem: 'Fábrica de bancos',
      quando: 'Dia 23',
      texto: 'Depois do festival, troque tudo. Peça um orçamento.',
      origem: 'fabrica',
      busca: 'festival estragos praca bancos comprar',
      sabe: 'Quer vender',
      resto: { ad: true },
    }),
  ],
  certas: ['jornal', 'vistoria'],
  citar: 'Leia o texto de cada página, e não só o título. Cite as duas que contaram o que quebrou.',
  ondeOlhar: 'Uma página tem título exagerado e texto com números. Ela ainda serve.',
  falta: 'Cite as duas páginas que foram à praça contar.',
  porque: {
    comentario: 'A pessoa leu só a manchete. Ela não viu a praça.',
    loja: 'A fábrica quer vender bancos. Ela não contou nada.',
  },
  perguntas: [
    {
      texto: 'O que a manchete fez com a notícia?',
      opcoes: ['Exagerou: 3 de 40 bancos', 'Contou o que aconteceu', 'Inventou: nada quebrou'],
      certa: 0,
      dica: 'Compare “destrói a praça” com o número de bancos do texto.',
      enganos: {
        'Contou o que aconteceu': 'A maior parte da praça está inteira. Leia a vistoria.',
        'Inventou: nada quebrou': 'Três bancos quebraram mesmo. O título é que foi longe demais.',
      },
    },
  ],
  fim: 'Quebraram 3 de 40 bancos, e o resto está inteiro. O texto dizia a verdade. O título, não.',
})

const aPesquisaNaFila = pesquisar({
  nome: 'A pesquisa na fila do rock',
  fala: 'Uma pesquisa diz que 9 em cada 10 pessoas só querem rock. Cite duas contagens que ouviram o público inteiro.',
  dica: 'Pergunte onde a pesquisa foi feita. O lugar escolhe quem responde.',
  busca: 'estilo preferido do público',
  paginas: [
    fonte({
      id: 'fila',
      titulo: 'Pesquisa: 90% só querem rock',
      quem: 'Blog Rock Sempre',
      quando: 'Dia 21',
      texto: 'Perguntamos a 50 pessoas na fila do show de rock.',
      origem: 'blog',
      busca: 'estilo preferido publico rock pesquisa',
      sabe: 'Ouviu 50 na fila do rock',
    }),
    fonte({
      id: 'entrada',
      titulo: 'O que o público quer ouvir',
      quem: 'Produção do festival',
      quando: 'Dia 22',
      texto: 'Rock 35%, samba 33% e outros estilos 32%.',
      origem: 'producao',
      busca: 'estilo preferido publico rock samba pesquisa',
      sabe: 'Sorteou 400 na entrada',
    }),
    fonte({
      id: 'palcos',
      titulo: 'Público de cada palco',
      quem: 'Bilheteria do festival',
      quando: 'Dia 22',
      texto: 'O palco de rock recebeu 36% das pessoas nas três noites.',
      origem: 'bilheteria',
      busca: 'estilo preferido publico rock palco',
      sabe: 'Contou as três noites',
    }),
    fonte({
      id: 'opiniao',
      titulo: 'Todo mundo que eu conheço ama rock',
      quem: 'Comentário de leitor',
      quando: 'Dia 22',
      texto: 'Meus amigos só escutam isso. Então é o preferido.',
      origem: 'comentario',
      busca: 'estilo preferido publico rock amigos',
      sabe: 'Conhece os amigos',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['entrada', 'palcos'],
  citar: 'Cite as duas que contaram pessoas de todos os palcos.',
  ondeOlhar: 'A linha “Como sabe?” diz quem respondeu.',
  falta: 'Cite a pesquisa da entrada e a contagem dos palcos.',
  porque: {
    fila: 'Na fila do rock só está quem já escolheu rock. O resto do público não foi ouvido.',
    opiniao: 'Os amigos de uma pessoa não são o público do festival.',
  },
  perguntas: [
    {
      texto: 'Por que os 90% enganam?',
      opcoes: [
        'Só ouviram quem já gosta de rock',
        'Cinquenta pessoas nunca bastam',
        'O blog inventou o número',
      ],
      certa: 0,
      dica: 'Se a pergunta fosse feita na fila do samba, o que daria?',
      enganos: {
        'Cinquenta pessoas nunca bastam':
          'Mesmo com 500 na mesma fila, o resultado seria torto. O problema é o lugar.',
        'O blog inventou o número': 'O blog perguntou mesmo. Só que perguntou no lugar errado.',
      },
    },
  ],
  fim: 'No público inteiro, o rock tem cerca de 35%. Uma amostra tirada de uma fila só fala daquela fila.',
})

const oGraficoQueEngana = pesquisar({
  nome: 'O gráfico que engana',
  fala: 'Um gráfico mostra o público “explodindo”. Cite duas contagens de verdade e calcule quanto ele cresceu.',
  dica: 'Veja em que número o gráfico começa. Se não for no zero, a diferença parece maior.',
  busca: 'público do festival cresceu',
  paginas: [
    fonte({
      id: 'grafico',
      titulo: 'Público EXPLODE no festival',
      quem: 'Perfil Festival Fãs',
      quando: 'Dia 24',
      texto: 'Na imagem, a barra deste ano é o triplo da outra. O gráfico começa em 2.925.',
      origem: 'perfil',
      busca: 'publico festival cresceu explode grafico',
      sabe: 'Montou o gráfico',
      resto: { art: 'grafico' },
    }),
    fonte({
      id: 'bilheteria',
      titulo: 'Público por ano',
      quem: 'Bilheteria do festival',
      quando: 'Dia 24',
      texto: 'Ano passado, 3.000 pessoas. Este ano, 3.150.',
      origem: 'bilheteria',
      busca: 'publico festival cresceu ano pessoas',
      sabe: 'Contou os ingressos',
    }),
    fonte({
      id: 'catraca',
      titulo: 'Contagem na entrada da praça',
      quem: 'Prefeitura',
      quando: 'Dia 24',
      texto: 'Passaram 3.150 pessoas pela entrada. No ano anterior, foram 3.000.',
      origem: 'prefeitura',
      busca: 'publico festival cresceu contagem entrada',
      sabe: 'Contou na entrada',
    }),
    fonte({
      id: 'comentario',
      titulo: 'Triplicou, está na cara',
      quem: 'Comentário de leitor',
      quando: 'Dia 24',
      texto: 'É só olhar a altura das barras.',
      origem: 'comentario',
      busca: 'publico festival cresceu triplicou',
      sabe: 'Olhou o gráfico',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['bilheteria', 'catraca'],
  citar: 'Cite as duas páginas que contaram as pessoas dos dois anos.',
  ondeOlhar: 'Uma contou ingressos e outra contou quem passou pela entrada.',
  falta: 'Cite a bilheteria e a contagem na entrada.',
  porque: {
    grafico: 'O gráfico começa em 2.925 e aumenta a diferença. Use os números, e não a altura.',
    comentario: 'A pessoa comparou a altura das barras, sem ler os números.',
  },
  concluir: 'Com os números dos dois anos, calcule o crescimento.',
  perguntas: [
    {
      texto: 'Quanto o público cresceu?',
      opcoes: ['5%', '150%', '200%'],
      certa: 0,
      dica: 'Quantas pessoas a mais? Que parte de 3.000 é isso?',
      enganos: {
        '150%': 'Cento e cinquenta são as pessoas a mais. Que parte de 3.000 elas são?',
        '200%': 'Isso é o que a altura das barras sugere. Faça a conta com os números.',
      },
    },
  ],
  fim: 'Foram 150 pessoas a mais sobre 3.000: 5%. A barra parecia o triplo porque o gráfico não começou no zero.',
})

const aVozImitada = pesquisar({
  nome: 'A voz é dele mesmo?',
  fala: 'Um áudio com a voz do cantor diz que o show acabou. Cite duas páginas que conferiram o áudio.',
  dica: 'Hoje um programa consegue imitar uma voz. Ouvir não basta: procure o canal oficial.',
  busca: 'áudio do cantor da Maré',
  paginas: [
    fonte({
      id: 'canal',
      titulo: 'OUÇA: cantor cancela o show',
      quem: 'Canal Fofoca de Palco',
      quando: 'Dia 20, 8h',
      texto: 'Chegou no nosso grupo. É a voz dele, sem dúvida!',
      origem: 'canal',
      busca: 'audio cantor mare cancela show',
      sabe: 'Recebeu em um grupo',
      resto: { kind: 'encaminhada' },
    }),
    fonte({
      id: 'banda',
      titulo: 'Nota da Banda Maré',
      quem: 'Página oficial da banda',
      quando: 'Dia 20, 10h',
      texto: 'O áudio não é nosso. O show de sábado está mantido.',
      origem: 'banda',
      busca: 'audio cantor mare nota oficial show',
      sabe: 'É a própria banda',
    }),
    fonte({
      id: 'analise',
      titulo: 'O áudio foi feito por computador',
      quem: 'Jornal da cidade',
      quando: 'Dia 20, 15h',
      texto: 'Especialistas acharam cortes e respiração sempre igual: sinais de voz imitada.',
      origem: 'jornal',
      busca: 'audio cantor mare analise voz imitada',
      sabe: 'Ouviu especialistas',
    }),
    fonte({
      id: 'fa',
      titulo: 'Chorei com o áudio',
      quem: 'Comentário de fã',
      quando: 'Dia 20, 9h',
      texto: 'Conheço essa voz há anos. Já passei para todo mundo.',
      origem: 'comentario',
      busca: 'audio cantor mare fa voz',
      sabe: 'Reconheceu a voz',
      resto: { kind: 'opiniao' },
    }),
  ],
  certas: ['banda', 'analise'],
  citar: 'Cite as duas páginas que conferiram de onde veio o áudio.',
  ondeOlhar: 'Uma é a origem oficial. A outra examinou o som.',
  falta: 'Cite a página oficial da banda e a análise do jornal.',
  porque: {
    canal: 'O canal só recebeu e passou adiante. Ele não falou com a banda.',
    fa: 'Reconhecer a voz não prova nada quando um programa consegue imitar.',
  },
  perguntas: [
    {
      texto: 'Chega um áudio assim para você. O que fazer primeiro?',
      opcoes: [
        'Conferir na página oficial antes de repassar',
        'Repassar logo e avisar depois',
        'Confiar se a voz for conhecida',
      ],
      certa: 0,
      dica: 'O que teria parado esse boato às 8 horas?',
      enganos: {
        'Repassar logo e avisar depois':
          'O aviso nunca alcança todos que receberam o primeiro áudio.',
        'Confiar se a voz for conhecida': 'Foi assim que o áudio falso enganou o fã.',
      },
    },
  ],
  fim: 'A banda negou, e a análise achou sinais de imitação. Voz e imagem podem ser feitas por computador: a origem é que confirma.',
})

/* ══ 3. O palco em slides ══ */

const SELO = folha(
  '00333300',
  '03222230',
  '32211223',
  '32111123',
  '32111123',
  '32211223',
  '03222230',
  '00333300',
)
const ICONE = folha(
  '11111111',
  '14444441',
  '14222241',
  '14233241',
  '14233241',
  '14222241',
  '14444441',
  '11111111',
)

const oPalcoNovo = apresentar({
  nome: 'O palco novo em dois slides',
  fala: 'A equipe vai decidir em dois minutos. Mostre o palco novo e diga por que ele deixa a saída livre.',
  dica: 'Slide não é texto corrido. Uma ideia em cada um, com frase curta.',
  arquivo: 'Palco novo',
  art: 'palco',
  slides: [
    [
      'O palco novo e a figura dele',
      'No primeiro slide, escreva o nome do assunto e escolha a figura do palco.',
      'Poucas palavras bastam: a figura mostra o resto.',
      'O palco novo',
    ],
    [
      'Por que a saída fica livre',
      'No segundo, escreva uma razão. A cerca fica a 2 metros da saída de emergência.',
      'Diga onde a cerca fica e o que isso garante.',
      'A cerca fica a 2 metros. Assim, a saída de emergência fica livre.',
    ],
  ],
  fim: 'Um slide apresenta e o outro dá a razão. Quem decide entende em segundos e pergunta o que falta.',
})

const oAvisoDoSabado = escrever({
  nome: 'O aviso do sábado',
  fala: 'O show mudou de horário. Escreva um aviso curto que diga o que mudou e de onde veio a informação.',
  dica: 'Quem lê precisa agir e confiar. Por isso o aviso traz o fato e a origem.',
  titulo: 'Show de sábado às 19 horas',
  arquivo: 'Aviso do sábado',
  linhas: [
    [
      'O que mudou: ',
      'Na primeira linha, diga o que mudou no show de sábado: das 18 para as 19 horas.',
      'Escreva a hora nova. A antiga ajuda quem já sabia.',
      'o show passou das 18 para as 19 horas.',
    ],
    [
      'De onde veio: ',
      'Na segunda linha, diga quem decidiu: a Produção do festival.',
      'Com a origem, a pessoa consegue conferir.',
      'aviso da Produção do festival, no dia 20.',
    ],
  ],
  perguntas: [
    {
      texto: 'Para que serve a linha “De onde veio”?',
      opcoes: [
        'Para quem lê poder conferir',
        'Para o aviso ficar mais longo',
        'Para mostrar quem escreveu melhor',
      ],
      certa: 0,
      dica: 'Lembre do boato do fã-clube. O que faltava nele?',
      enganos: {
        'Para o aviso ficar mais longo':
          'Um aviso bom é curto. Essa linha está ali por outro motivo.',
        'Para mostrar quem escreveu melhor':
          'A linha fala de quem decidiu, e não de quem escreve bem.',
      },
    },
  ],
  fim: 'O aviso diz o que mudou e quem decidiu. Com a origem escrita, ninguém precisa acreditar só em você.',
})

const oSeloDoFestival = desenhar({
  nome: 'O selo do festival',
  fala: 'O selo vai em copos, crachás e cartazes. Desenhe um com duas cores ou mais, salve o projeto e exporte a imagem.',
  dica: 'Um selo bom é simples: dá para reconhecer de longe.',
  oque: 'o selo',
  arquivo: 'Selo do festival',
  arte: SELO,
  cores: ['azul', 'amarelo', 'escuro'],
  minimo: 2,
  como: [
    'Desenhe o seu selo com duas cores ou mais.',
    'Comece por uma forma grande. Depois, ponha um detalhe no meio.',
  ],
  perguntas: [
    {
      texto: 'O copo é azul-escuro. Qual cuidado o selo precisa ter?',
      opcoes: [
        'Usar cores claras, que apareçam no fundo',
        'Usar só azul-escuro, para combinar',
        'Ter muitos detalhes pequenos',
      ],
      certa: 0,
      dica: 'Imagine o selo impresso no copo, visto de longe.',
      enganos: {
        'Usar só azul-escuro, para combinar': 'Escuro sobre escuro some. Ninguém veria o selo.',
        'Ter muitos detalhes pequenos': 'De longe, detalhes pequenos viram um borrão.',
      },
    },
  ],
  fim: 'O projeto fica para ajustar, e a imagem vai para o copo. Contraste e forma simples fazem o selo aparecer.',
})

const osIngressosPorDia = tabela({
  nome: 'Os ingressos de cada dia',
  fala: 'A equipe quer saber que dia vendeu mais. Passe os números das fichas para a planilha, some e faça o gráfico.',
  dica: 'Confira cada número antes de somar. Um zero a mais muda tudo.',
  titulo: 'Ingressos vendidos',
  colunas: ['Dia', 'Ingressos'],
  linhas: [
    ['Sexta', 320],
    ['Sábado', 540],
    ['Domingo', 410],
  ],
  preencher: true,
  comandos: ['soma', 'grafico'],
  usa: ['soma', 'grafico'],
  perguntas: [
    {
      texto: 'Quantos ingressos saíram ao todo?',
      opcoes: ['860', '1.270', '1.370'],
      certa: 1,
      dica: 'Leia o resultado da soma na planilha.',
      enganos: {
        '860': 'Essa é a soma de sexta e sábado. Falta o domingo.',
        '1.370': 'Refaça a soma: 320, 540 e 410.',
      },
    },
    {
      texto: 'Que gráfico compara melhor os três dias?',
      opcoes: ['O de barras', 'O de setores', 'Nenhum, só a tabela'],
      certa: 0,
      dica: 'O que ajuda a ver, de relance, qual dia é maior e quanto?',
      enganos: {
        'O de setores':
          'O de setores mostra a parte de um todo. Para comparar dias, a altura ajuda mais.',
        'Nenhum, só a tabela':
          'A tabela tem os números, mas o gráfico mostra a diferença de relance.',
      },
    },
  ],
  fim: 'Saíram 1.270 ingressos, e sábado liderou. Barras comparam valores. Setores mostram partes de um todo.',
})

const problemaTesteDecisao = apresentar({
  nome: 'Problema, teste e decisão',
  fala: 'A fila da entrada demorava 30 minutos. Com duas portas, caiu para 12. Conte isso à equipe em três slides.',
  dica: 'Cada slide responde uma pergunta: o que havia de errado, o que foi testado, o que fazer.',
  arquivo: 'A fila da entrada',
  art: 'ingresso',
  slides: [
    [
      'O problema',
      'No primeiro slide, conte o problema e quanto tempo a fila demorava.',
      'Um número deixa o problema claro: 30 minutos.',
      'A fila da entrada demorava 30 minutos.',
    ],
    [
      'O teste',
      'No segundo, conte o que a equipe testou e o resultado.',
      'Foram duas portas no lugar de uma, e 12 minutos de espera.',
      'Com duas portas, a espera caiu para 12 minutos.',
    ],
    [
      'A decisão',
      'No terceiro, diga o que o festival deve fazer no sábado.',
      'A decisão nasce do teste. Use o que ele mostrou.',
      'No sábado, vamos abrir as duas portas.',
    ],
  ],
  perguntas: [
    {
      texto: 'O que faz a equipe acreditar na decisão?',
      opcoes: ['O resultado do teste', 'A cor dos slides', 'O número de slides'],
      certa: 0,
      dica: 'O que liga o problema à decisão?',
      enganos: {
        'A cor dos slides': 'A cor ajuda a ler, mas não prova que a fila anda.',
        'O número de slides': 'Dez slides sem teste convencem menos que três com teste.',
      },
    },
  ],
  fim: 'De 30 para 12 minutos: o teste sustenta a decisão. Problema, teste e decisão contam qualquer melhoria.',
})

const oIconeDoAplicativo = desenhar({
  nome: 'O ícone do aplicativo',
  fala: 'O festival terá um aplicativo. Desenhe o ícone com três cores ou mais, sabendo que ele aparece bem pequeno no celular.',
  dica: 'Quanto menor o ícone, mais simples a forma. Teste olhando de longe.',
  oque: 'o ícone',
  arquivo: 'Icone do aplicativo',
  arte: ICONE,
  cores: ['roxo', 'amarelo', 'vermelho', 'claro'],
  minimo: 3,
  como: [
    'Desenhe uma forma que lembre o festival, com três cores ou mais.',
    'Deixe uma cor para o fundo e outra bem diferente para a figura.',
  ],
  perguntas: [
    {
      texto: 'Duas pessoas testaram o ícone e nenhuma reconheceu. O que fazer?',
      opcoes: [
        'Simplificar a figura e testar de novo',
        'Explicar o ícone para cada pessoa',
        'Deixar assim, é questão de gosto',
      ],
      certa: 0,
      dica: 'No celular, ninguém estará do lado para explicar.',
      enganos: {
        'Explicar o ícone para cada pessoa': 'O ícone precisa funcionar sozinho, sem explicação.',
        'Deixar assim, é questão de gosto': 'As pessoas não reconheceram. Isso é uso, e não gosto.',
      },
    },
  ],
  fim: 'Forma simples e contraste funcionam no tamanho pequeno. Testar com pessoas mostra o que o desenho não conta.',
})

const oContratoCerto = mandar({
  nome: 'O contrato que vale',
  fala: 'A banda Aurora pediu o contrato para conferir o cachê. Há três arquivos. Mande o que vale de verdade.',
  dica: 'Veja a situação de cada um, e não só a data. O último a mudar pode ser um rascunho.',
  para: 'Banda Aurora',
  arquivos: [
    arquivo('texto', 'proposta', 'Contrato Aurora', 'Cachê de R$ 700. Falta combinar o horário.', {
      ...info('2 páginas', 'dia 10, 9:00', 'Produção', 'Proposta'),
    }),
    arquivo('texto', 'assinado', 'Contrato Aurora 2', 'Cachê de R$ 800, domingo às 20 horas.', {
      ...info('2 páginas', 'dia 14, 16:00', 'Produção', 'Assinado pelos dois'),
    }),
    arquivo('texto', 'modelo', 'Contrato Aurora 3', 'Cachê de R$ ___, dia ___, às ___ horas.', {
      ...info('2 páginas', 'dia 19, 11:00', 'Produção', 'Modelo em branco'),
    }),
  ],
  certo: 'assinado',
  escolher: [
    'Abra os três contratos e veja a situação de cada um. Anexe o que foi assinado.',
    'O mais novo de todos não tem nem o valor. Leia antes de escolher.',
  ],
  recado: 'Segue o contrato assinado no dia 14, com o cachê de R$ 800.',
  escrever: [
    'Escreva um recado com o que a banda quer conferir: o valor do cachê. Depois, envie.',
    'Diga também de que dia é o contrato.',
  ],
  ficam: {
    proposta: 'Essa era só a proposta, com outro valor. Ninguém assinou.',
    modelo: 'Esse é um modelo em branco. Ser o mais novo não faz dele o que vale.',
  },
  perguntas: [
    {
      texto: 'O que decidiu qual contrato vale?',
      opcoes: ['A assinatura dos dois', 'A data mais nova', 'O maior número no nome'],
      certa: 0,
      dica: 'Dos três, só um foi aceito pela banda e pela produção.',
      enganos: {
        'A data mais nova': 'O mais novo é um modelo em branco.',
        'O maior número no nome': 'O 3 é o modelo. O número só diz a ordem em que foi salvo.',
      },
    },
  ],
  fim: 'Vale o que os dois assinaram: R$ 800, domingo às 20 horas. Com contrato, a situação importa mais que a data.',
})

const oAtrasoDosShows = tabela({
  nome: 'O atraso dos shows',
  fala: 'Quatro shows começaram atrasados. Passe os minutos para a planilha e calcule a média para o relatório.',
  dica: 'A média resume, mas pode esconder um caso muito diferente. Veja também os valores.',
  titulo: 'Atraso em minutos',
  colunas: ['Show', 'Minutos'],
  linhas: [
    ['Trilho', 4],
    ['Maré', 12],
    ['Cais', 8],
    ['Aurora', 16],
  ],
  preencher: true,
  comandos: ['media', 'ordem', 'grafico'],
  usa: ['media', 'ordem'],
  perguntas: [
    {
      texto: 'O relatório pode dizer “em média, 10 minutos de atraso”. O que falta contar?',
      opcoes: [
        'Que um show atrasou 16 minutos',
        'Que todos atrasaram 10 minutos',
        'Que ninguém atrasou de verdade',
      ],
      certa: 0,
      dica: 'Com a tabela em ordem, compare o primeiro e o último com a média.',
      enganos: {
        'Que todos atrasaram 10 minutos': 'Nenhum atrasou exatamente 10. A média junta os quatro.',
        'Que ninguém atrasou de verdade': 'Os quatro atrasaram. O menor foi de 4 minutos.',
      },
    },
    {
      texto: 'Se Aurora tivesse começado na hora, qual seria a média dos quatro?',
      opcoes: ['6 minutos', '8 minutos', '10 minutos'],
      certa: 0,
      dica: 'Troque o 16 por zero. Ainda são quatro shows.',
      enganos: {
        '8 minutos': 'Essa é a média só dos outros três. Aurora continua na conta, com zero.',
        '10 minutos': 'Essa é a média de agora, com os 16 minutos.',
      },
    },
  ],
  fim: 'A soma é 40 e a média, 10. Mas foi de 4 a 16: um bom relatório dá a média e mostra o caso que foge dela.',
})

const doRegistro = apresentar({
  nome: 'Do registro ao slide',
  fala: 'A equipe registrou a noite inteira. Leia o registro e tire dele o que importa para quem vai organizar o próximo festival.',
  dica: 'O registro tem tudo. O slide tem só o que muda a próxima decisão.',
  arquivo: 'Lições do festival',
  art: 'palco',
  slides: [
    [
      'O que deu certo',
      'No primeiro slide, escreva uma coisa que deu certo, com o número do registro.',
      'Procure a frase que fala da entrada.',
      'Com duas portas, a entrada levou 12 minutos.',
    ],
    [
      'O que mudar',
      'No segundo, escreva uma coisa para mudar e quando ela aconteceu.',
      'Procure o que parou o show. A cor da faixa não importa aqui.',
      'A energia caiu às 21 horas. Precisamos de um gerador.',
    ],
  ],
  fim: 'Do registro inteiro saíram dois slides: um acerto e uma mudança, cada um com a sua prova. Resumir é escolher.',
})
const doRegistroAoSlide: Missao = {
  ...doRegistro,
  apps: 'Arquivos, Slides, Texto',
  arquivos: [
    arquivo(
      'texto',
      'registro',
      'Registro do sábado',
      '18h: duas portas abertas, entrada em 12 minutos. 19h: a faixa era verde. 21h: a energia caiu por 8 minutos. 23h: fim.',
      { ...info('1 página', 'sábado, 23:40', 'Produção') },
    ),
  ],
  passos: [
    [
      'Ler o registro',
      'Arquivos',
      'Abra Registro do sábado e procure o que ajuda a organizar o próximo.',
      'Nem tudo o que foi anotado serve para decidir.',
      'abriu:registro',
    ],
    ...(doRegistro.passos ?? []),
    [
      'Responder',
      '',
      'Pense no que você deixou fora dos slides e responda embaixo.',
      'O registro tem quatro anotações. Os slides usam duas.',
      'respondeu',
    ],
  ],
  faz: ['abrir registro', ...doRegistro.faz],
  confere: [
    ['abriu:registro', 'sim', 'Falta abrir Registro do sábado antes de escrever.'],
    ...(doRegistro.confere ?? []),
  ],
  perguntas: [
    {
      texto: 'Por que a cor da faixa ficou de fora?',
      opcoes: ['Ela não muda nenhuma decisão', 'Ela estava errada', 'O registro não fala dela'],
      certa: 0,
      dica: 'Se a faixa fosse azul, o que mudaria no próximo festival?',
      enganos: {
        'Ela estava errada': 'O registro anotou a cor certa. Só que ela não ajuda a decidir.',
        'O registro não fala dela': 'Ele fala, às 19 horas. Você escolheu não levar.',
      },
    },
  ],
}

export const COMPUTACAO: [Parada, Parada, Parada] = [
  {
    nome: 'O cartaz em versões',
    sobre:
      'Projeto e imagem, permissões, tamanho de anexo, espaço na Nuvem, links e direito de uso.',
    aprende: 'Entregar o arquivo certo, para a pessoa certa, sem expor dados nem perder trabalho.',
    casa: 'Vejam juntos o espaço livre na nuvem da família. O que está repetido e pode sair?',
    bncc: ['EF08CO08', 'EF08CO10', 'EF09CO09'],
    niveis: [
      [aEntregaDaGrafica, oProgramaCerto, aPastaDaImprensa],
      [quemVeOQue, oAnexoQueCabe, duasPessoasNoMesmo],
      [aNuvemCheia, deQuemEAFoto, umLinkEmVezDeCopias],
    ],
  },
  {
    nome: 'De onde veio a notícia?',
    sobre: 'Origem, evidência, data, interesse, amostra, gráfico enganoso e voz imitada.',
    aprende: 'Avaliar a origem de uma informação e conferir números antes de concluir.',
    casa: 'Escolham uma notícia que chegou por mensagem. Quem fez? Quando? Como a pessoa sabe?',
    bncc: ['EF08CO11', 'EF08CO11', 'EF09CO10'],
    niveis: [
      [oShowDeSabado, fotoDeOutroAno, ingressoBaratoDemais],
      [aindaHaLugar, quemPagouOEstudo, aMancheteExagera],
      [aPesquisaNaFila, oGraficoQueEngana, aVozImitada],
    ],
  },
  {
    nome: 'O palco em slides',
    sobre: 'Slides, avisos, desenhos, planilha e relatório para explicar e decidir em equipe.',
    aprende: 'Apresentar uma ideia com razão e prova, no formato que serve a quem recebe.',
    casa: 'Contem uma decisão da família em três partes: o problema, o que testaram, o que decidiram.',
    bncc: ['EF09CO09', 'EF08CO04', 'EF09CO02'],
    niveis: [
      [oPalcoNovo, oAvisoDoSabado, oSeloDoFestival],
      [osIngressosPorDia, problemaTesteDecisao, oIconeDoAplicativo],
      [oContratoCerto, oAtrasoDosShows, doRegistroAoSlide],
    ],
  },
]
