/** Computação do Construtor (9 a 10 anos): arquivos, fontes e criação. */
import {
  arquivo,
  dados,
  fontesCertas,
  type Missao,
  type Parada,
  pagina,
  pasta,
} from '../../../../aulas-interativas-tecnico/computador/missao'

/* ══ 1. A mochila digital ══ */

const nomesQueAjudam: Missao = {
  nome: 'Nomes que ajudam',
  fala: 'Em Arquivos, mude o nome de Dados para Pegadas. Depois, abra o arquivo para conferir.',
  dica: 'Toque no arquivo antes de escolher o que fazer com ele.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'dados', 'Dados', 'Pegadas perto do lago: capivara, quati e jaguatirica.'),
    arquivo('imagem', 'foto', 'Foto do lago', '', { art: 'arvore' }),
    arquivo('texto', 'horario', 'Horário', 'Saída às 8 horas. Volta às 11 horas.'),
  ],
  passos: [
    [
      'Mudar o nome',
      'Arquivos',
      'O nome Dados não conta o que há dentro. Mude o nome dele para Pegadas.',
      'Toque em Dados e depois em Renomear, no alto da janela.',
      'nome:dados=Pegadas',
    ],
    [
      'Abrir para conferir',
      'Arquivos',
      'Agora abra Pegadas e leia a lista da equipe.',
      'Toque em Pegadas e depois em Abrir.',
      'nome:dados=Pegadas + aberto=dados',
    ],
    [
      'Responder',
      '',
      'O nome mudou. E o que está dentro? Responda embaixo.',
      'Compare com o que você leu no arquivo: a lista continua lá?',
      'respondeu',
    ],
  ],
  faz: ['renomear:dados Pegadas', 'abrir dados'],
  confere: [
    ['nome:dados', 'Pegadas', 'O arquivo da equipe precisa se chamar Pegadas. Confira cada letra.'],
    ['aberto', 'dados', 'Falta abrir o arquivo Pegadas para conferir.'],
  ],
  perguntas: [
    {
      texto: 'O que mudou no arquivo?',
      opcoes: ['Só o nome', 'O nome e a lista', 'O arquivo sumiu'],
      certa: 0,
      dica: 'Abra Pegadas de novo. A lista dos animais está lá?',
      enganos: {
        'O nome e a lista': 'Abra Pegadas de novo e leia a lista. Ela mudou em alguma coisa?',
        'O arquivo sumiu': 'Ele continua em Este PC, agora com o nome Pegadas.',
      },
    },
  ],
  fim: 'Renomear muda só o nome. Com um nome claro, a equipe acha o arquivo sem precisar abrir.',
}

const aPastaDia: Missao = {
  nome: 'A pasta Dia',
  fala: 'Em Este PC, crie a pasta Dia. Copie Foto do lago para dentro dela e deixe a foto original no lugar.',
  dica: 'Primeiro a pasta, depois a cópia. A cópia precisa de um lugar para morar.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    arquivo('imagem', 'foto', 'Foto do lago', '', { art: 'arvore' }),
    arquivo('texto', 'lista', 'Lista', 'Água, boné e caderno.'),
  ],
  passos: [
    [
      'Criar a pasta',
      'Arquivos',
      'Em Este PC, crie uma pasta com o nome Dia.',
      'Com nada escolhido, o botão Nova pasta aparece no alto da janela.',
      'tem:dia:pc',
    ],
    [
      'Copiar a foto',
      'Arquivos',
      'A pasta está pronta. Agora copie Foto do lago.',
      'Toque na foto e depois em Copiar.',
      'pegou:foto',
    ],
    [
      'Colar em Dia',
      'Arquivos',
      'A cópia está na sua mão. Escolha a pasta Dia e cole.',
      'Toque na pasta Dia. Depois, toque em Colar aqui.',
      'em:foto:dia',
    ],
  ],
  faz: ['nova:pc Dia', 'copiar foto', 'colar novo-1'],
  confere: [
    ['tem:dia:pc', 'sim', 'Crie em Este PC uma pasta com o nome Dia.'],
    ['em:foto:dia', 'sim', 'A pasta Dia ainda não tem a foto. Cole a cópia dentro dela.'],
    [
      'em:foto:pc',
      'sim',
      'A foto original saiu do lugar. Use Copiar, e não Recortar, para ficar com as duas.',
    ],
  ],
  fim: 'Copiar faz outra foto igual. Agora há uma na pasta Dia e a original continua no lugar.',
}

const deVoltaAPasta: Missao = {
  nome: 'De volta à pasta',
  fala: 'Diário sumiu de Fotos sem querer. Traga o arquivo de volta para o lugar dele.',
  dica: 'O que foi excluído fica guardado na Lixeira até alguém esvaziar.',
  apps: 'Arquivos, Lixeira, Texto',
  arquivos: [
    pasta('fotos', 'Fotos', { note: '2 arquivos' }),
    arquivo('imagem', 'garca', 'Garça', '', { folder: 'fotos', art: 'passaro' }),
    arquivo('imagem', 'peixe', 'Peixe do rio', '', { folder: 'fotos', art: 'peixe' }),
    arquivo('texto', 'diario', 'Diário', 'Vimos a garça perto da ponte.', {
      folder: 'lixo',
      from: 'fotos',
    }),
    arquivo('texto', 'horario', 'Horário', 'Horário da semana passada.', {
      folder: 'lixo',
      from: 'pc',
    }),
  ],
  passos: [
    [
      'Restaurar Diário',
      'Lixeira',
      'Abra a Lixeira e procure Diário. Escolha o arquivo e restaure.',
      'Embaixo do nome está escrito de onde cada arquivo saiu.',
      'voltou:diario',
    ],
    [
      'Conferir em Fotos',
      'Arquivos',
      'Pronto! Agora entre na pasta Fotos e abra Diário.',
      'Em Arquivos, abra Este PC e depois a pasta Fotos.',
      'em:diario:fotos + abriu:diario',
    ],
    [
      'Responder',
      '',
      'O arquivo voltou inteiro. Lembre de onde você abriu e responda embaixo.',
      'Pense no caminho que você fez para abrir Diário.',
      'respondeu',
    ],
  ],
  faz: ['restaurar diario', 'abrir diario'],
  confere: [
    ['em:diario:fotos', 'sim', 'Diário ainda não voltou para Fotos. Procure por ele na Lixeira.'],
    ['abriu:diario', 'sim', 'Falta abrir Diário na pasta Fotos para conferir.'],
    [
      'em:horario:lixo',
      'sim',
      'Horário era para ficar na Lixeira. Volte uma ação e restaure só Diário.',
    ],
  ],
  perguntas: [
    {
      texto: 'Para onde Diário voltou?',
      opcoes: ['Para Fotos, de onde saiu', 'Para a Nuvem', 'Para uma pasta nova'],
      certa: 0,
      dica: 'Olhe onde você abriu o arquivo agora há pouco.',
    },
  ],
  fim: 'Restaurar devolve o arquivo ao lugar de onde ele saiu, com tudo o que havia dentro.',
}

const fotosSemNome: Missao = {
  nome: 'Fotos sem nome',
  fala: 'Duas fotos chegaram com nomes que não ajudam. Abra cada uma. Dê o nome Ponte à foto da ponte e Barco à foto do barco.',
  dica: 'Só dá para escolher um bom nome depois de ver o que há dentro.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    arquivo('imagem', 'a', 'IMG 01', '', { art: 'barco' }),
    arquivo('imagem', 'b', 'IMG 02', '', { art: 'ponte' }),
    arquivo('texto', 'roteiro', 'Roteiro', 'Passar pela ponte e descer até o barco.'),
  ],
  passos: [
    [
      'Ver as duas fotos',
      'Arquivos',
      'IMG 01 e IMG 02 não dizem nada. Abra as duas fotos e veja o que cada uma mostra.',
      'Toque em IMG 01 e em Abrir. Depois, volte e faça o mesmo com IMG 02.',
      'abriu:a + abriu:b',
    ],
    [
      'Dar os nomes',
      'Arquivos',
      'Agora dê a cada foto o nome do que ela mostra: Ponte ou Barco.',
      'Na dúvida, abra a foto outra vez antes de renomear.',
      'tem:ponte:pc + tem:barco:pc',
    ],
    [
      'Responder',
      '',
      'Os nomes mudaram. Olhe a lista e responda embaixo.',
      'Pense em quem vai procurar a foto da ponte amanhã.',
      'respondeu',
    ],
  ],
  faz: ['abrir a', 'abrir b', 'renomear:a Barco', 'renomear:b Ponte'],
  confere: [
    [
      'nome:a',
      'Barco',
      'Abra IMG 01 outra vez. O que ela mostra?',
      { Ponte: 'Esta foto ficou com o nome Ponte. Abra e veja se há uma ponte nela.' },
    ],
    [
      'nome:b',
      'Ponte',
      'Abra IMG 02 outra vez. O que ela mostra?',
      { Barco: 'Esta foto ficou com o nome Barco. Abra e veja se há um barco nela.' },
    ],
  ],
  perguntas: [
    {
      texto: 'Por que os nomes novos ajudam?',
      opcoes: [
        'Dá para achar a foto sem abrir todas',
        'A foto fica mais bonita',
        'O computador fica mais rápido',
      ],
      certa: 0,
      dica: 'O nome aparece antes de abrir. Quem ganha tempo com isso?',
    },
  ],
  fim: 'Um bom nome diz o que há dentro. Quem procura a ponte já sabe qual foto abrir.',
}

const aPastaTrilha: Missao = {
  nome: 'A pasta Trilha',
  fala: 'Crie a pasta Trilha em Este PC e mova Mapa para dentro dela. Não pode sobrar outro Mapa do lado de fora.',
  dica: 'Copiar deixa dois arquivos. Para levar o mesmo arquivo, existe outro botão.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    arquivo('texto', 'mapa', 'Mapa', 'Entrada, ponte, mirante e lago.'),
    arquivo('texto', 'lista', 'Lista', 'Água, boné e caderno.'),
    arquivo('imagem', 'placa', 'Foto da placa', '', { art: 'trilha' }),
  ],
  passos: [
    [
      'Criar a pasta',
      'Arquivos',
      'Em Este PC, crie uma pasta com o nome Trilha.',
      'Com nada escolhido, o botão Nova pasta aparece no alto da janela.',
      'tem:trilha:pc',
    ],
    [
      'Levar o Mapa',
      'Arquivos',
      'Agora leve Mapa para a pasta Trilha. Ele precisa sair de onde está.',
      'Recortar tira o arquivo do lugar assim que você cola em outro.',
      'em:mapa:trilha',
    ],
    [
      'Responder',
      '',
      'Confira Este PC e a pasta Trilha. Conte os arquivos Mapa e responda embaixo.',
      'Conte primeiro os de fora da pasta. Depois, os de dentro.',
      'respondeu',
    ],
  ],
  faz: ['nova:pc Trilha', 'recortar mapa', 'colar novo-1'],
  confere: [
    ['tem:trilha:pc', 'sim', 'Crie em Este PC uma pasta com o nome Trilha.'],
    ['em:mapa:trilha', 'sim', 'Mapa ainda não está na pasta Trilha.'],
    [
      'moveu:mapa',
      'sim',
      'Ficou um Mapa do lado de fora. Volte uma ação e use Recortar no lugar de Copiar.',
    ],
  ],
  perguntas: [
    {
      texto: 'Quantos arquivos Mapa existem?',
      opcoes: ['1', '2', '3'],
      certa: 0,
      dica: 'Recortar leva o próprio arquivo. Conte de novo em Este PC e em Trilha.',
      enganos: { '2': 'Dois é o que acontece quando a gente copia. Você recortou ou copiou?' },
    },
  ],
  fim: 'Recortar e colar muda o arquivo de lugar. Continua existindo um só.',
}

const oMapaSemSinal: Missao = {
  nome: 'O mapa sem sinal',
  fala: 'Na mata não há internet. Prepare Mapa do mirante para abrir sem sinal: ele está só na Nuvem.',
  dica: 'O que mora só na Nuvem precisa de internet para abrir.',
  apps: 'Arquivos, Ajustes, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'mirante', 'Mapa do mirante', 'Do portão ao mirante: siga a fita amarela.', {
      folder: 'nuvem',
      note: 'mudou hoje',
    }),
    arquivo('texto', 'lagoa', 'Mapa da lagoa', 'Do portão à lagoa: siga a fita verde.', {
      folder: 'nuvem',
      note: 'mudou hoje',
    }),
    arquivo('link', 'atalho', 'Atalho do mirante', 'Endereço do mapa na Nuvem'),
  ],
  passos: [
    [
      'Trazer uma cópia',
      'Arquivos',
      'Abra a Nuvem e copie Mapa do mirante para Este PC.',
      'O atalho não serve: ele só guarda o endereço. Copie o próprio mapa.',
      'em:mirante:pc',
    ],
    [
      'Desligar a internet',
      'Ajustes',
      'Vamos testar antes de sair. Desligue a internet em Ajustes.',
      'Procure Ajustes na barra do computador. A chave da internet fica lá dentro.',
      'net=off',
    ],
    [
      'Abrir sem sinal',
      'Arquivos',
      'Sem internet, abra a cópia do mapa em Este PC.',
      'Abra a que está em Este PC. A da Nuvem fica esperando a internet voltar.',
      'semRede:mirante',
    ],
    [
      'Responder',
      '',
      'O mapa abriu! Agora pense no atalho e responda embaixo.',
      'Toque no atalho com a internet desligada e veja o aviso.',
      'respondeu',
    ],
  ],
  faz: ['copiar mirante', 'colar pc', 'net off', 'abrir novo-1'],
  confere: [
    ['em:mirante:pc', 'sim', 'Falta uma cópia de Mapa do mirante em Este PC.'],
    [
      'em:mirante:nuvem',
      'sim',
      'O mapa saiu da Nuvem, e as outras equipes usam aquele. Volte uma ação e use Copiar.',
    ],
    ['semRede:mirante', 'sim', 'Desligue a internet e abra a cópia que está em Este PC.'],
  ],
  perguntas: [
    {
      texto: 'Por que o atalho não abre sem internet?',
      opcoes: [
        'Ele só guarda o endereço do mapa',
        'Ele é pequeno demais',
        'Ele está na pasta errada',
      ],
      certa: 0,
      dica: 'O atalho mostra onde o mapa mora. O mapa mora na Nuvem.',
    },
  ],
  fim: 'A cópia em Este PC abre sem sinal. O atalho só mostra o caminho até a Nuvem.',
}

const doisNomesIguais: Missao = {
  nome: 'Dois nomes iguais',
  fala: 'A lista nova chegou como Dados e precisa se chamar Observações. Já existe uma com esse nome: antes, chame a antiga de Observações de ontem.',
  dica: 'Dois arquivos do mesmo lugar não podem ter o mesmo nome. Qual deles muda primeiro?',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'nova', 'Dados', 'Hoje: 5 garças, 2 quatis e 1 tamanduá.', {
      note: 'mudou hoje',
    }),
    arquivo('texto', 'antiga', 'Observações', 'Ontem: 3 garças e 4 quatis.', {
      note: 'mudou ontem',
    }),
    arquivo('imagem', 'foto', 'Foto do sapo', '', { art: 'sapo' }),
  ],
  passos: [
    [
      'Mudar a antiga',
      'Arquivos',
      'Primeiro, libere o nome. Mude Observações para Observações de ontem.',
      'Leia embaixo do nome quando cada arquivo mudou.',
      'nome:antiga=Observações de ontem',
    ],
    [
      'Mudar a nova',
      'Arquivos',
      'O nome ficou livre. Agora mude Dados para Observações.',
      'Toque em Dados e depois em Renomear.',
      'nome:nova=Observações',
    ],
    [
      'Responder',
      '',
      'Abra Observações, leia a lista de hoje e responda embaixo.',
      'Hoje e ontem têm números diferentes. Confira o começo da frase.',
      'respondeu',
    ],
  ],
  faz: ['renomear:antiga Observações de ontem', 'renomear:nova Observações', 'abrir nova'],
  confere: [
    [
      'nome:antiga',
      'Observações de ontem',
      'A lista de ontem precisa se chamar Observações de ontem.',
    ],
    ['nome:nova', 'Observações', 'A lista de hoje ainda precisa do nome Observações.'],
  ],
  perguntas: [
    {
      texto: 'Quantos quatis a equipe viu hoje?',
      opcoes: ['2', '4', '5'],
      certa: 0,
      dica: 'Abra a lista que começa com Hoje.',
      enganos: {
        '4': 'Quatro é o número da lista de ontem. Abra a de hoje.',
        '5': 'Cinco é o número de garças. Procure os quatis na mesma lista.',
      },
    },
  ],
  fim: 'Dois arquivos do mesmo lugar não dividem o nome. A data no nome mostra qual é o de agora.',
}

const aPastaExpedicao: Missao = {
  nome: 'A pasta Expedição',
  fala: 'Monte a pasta Expedição em Este PC só com o que a equipe vai levar: Mapa e Horário. O rascunho fica onde está.',
  dica: 'Dá para levar dois arquivos de uma vez com Escolher vários.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'mapa', 'Mapa', 'Portão, ponte, mirante.'),
    arquivo('texto', 'horario', 'Horário', 'Saída às 7 horas.'),
    arquivo('texto', 'rascunho', 'Rascunho do mapa', 'Portão, ponte... falta terminar.'),
    arquivo('imagem', 'foto', 'Foto da ponte', '', { art: 'ponte' }),
  ],
  passos: [
    [
      'Criar a pasta',
      'Arquivos',
      'Em Este PC, crie uma pasta com o nome Expedição.',
      'Com nada escolhido, o botão Nova pasta aparece no alto da janela.',
      'tem:expedicao:pc',
    ],
    [
      'Levar os dois',
      'Arquivos',
      'Leve Mapa e Horário para a pasta. Eles saem de Este PC e ficam só nela.',
      'Toque em Escolher vários, marque os dois e use Recortar.',
      'em:mapa:expedicao + em:horario:expedicao',
    ],
    [
      'Responder',
      '',
      'Confira o que sobrou em Este PC, contando a pasta. Depois, responda embaixo.',
      'Volte para Este PC e conte a pasta e os arquivos.',
      'respondeu',
    ],
  ],
  faz: ['nova:pc Expedição', 'recortar mapa,horario', 'colar novo-1'],
  confere: [
    ['tem:expedicao:pc', 'sim', 'Crie em Este PC uma pasta com o nome Expedição.'],
    ['em:mapa:expedicao', 'sim', 'Mapa ainda não está na pasta Expedição.'],
    ['em:horario:expedicao', 'sim', 'Horário ainda não está na pasta Expedição.'],
    [
      'moveu:mapa',
      'sim',
      'Ficou um Mapa do lado de fora. Para não ter dois, use Recortar no lugar de Copiar.',
    ],
    [
      'moveu:horario',
      'sim',
      'Ficou um Horário do lado de fora. Para não ter dois, use Recortar no lugar de Copiar.',
    ],
    ['em:rascunho:pc', 'sim', 'O rascunho não vai na viagem. Deixe o arquivo em Este PC.'],
  ],
  perguntas: [
    {
      texto: 'Quantas coisas estão em Este PC?',
      opcoes: ['2', '3', '5'],
      certa: 1,
      dica: 'Conte a pasta Expedição, o rascunho e a foto.',
      enganos: {
        '2': 'Faltou contar a pasta. Ela também mora em Este PC.',
        '5': 'Os dois que você levou moram dentro da pasta agora. Conte só o que está do lado de fora.',
      },
    },
  ],
  fim: 'A pasta leva só o que a equipe vai usar. Este PC fica mais fácil de olhar.',
}

const qualGuia: Missao = {
  nome: 'Qual Guia era?',
  fala: 'Há dois arquivos Guia na Lixeira. A equipe precisa do que estava na pasta Trilha. Traga só esse e abra para conferir.',
  dica: 'O nome é igual. O lugar de onde cada um saiu é diferente.',
  apps: 'Arquivos, Lixeira, Texto',
  arquivos: [
    pasta('trilha', 'Trilha'),
    pasta('cozinha', 'Cozinha'),
    arquivo('texto', 'receita', 'Guia', 'Guia da merenda: suco às 10 horas.', {
      folder: 'lixo',
      from: 'cozinha',
    }),
    arquivo('texto', 'passeio', 'Guia', 'Guia da trilha: ande em silêncio e fique na fila.', {
      folder: 'lixo',
      from: 'trilha',
    }),
    arquivo('texto', 'aviso', 'Aviso', 'Leve água.', { folder: 'trilha' }),
  ],
  passos: [
    [
      'Achar o Guia certo',
      'Lixeira',
      'Leia de onde cada Guia saiu. Restaure o que estava em Trilha.',
      'A origem está escrita embaixo do nome, em Estava em.',
      'voltou:passeio',
    ],
    [
      'Conferir em Trilha',
      'Arquivos',
      'Abra a pasta Trilha e leia o Guia que voltou.',
      'Em Arquivos, entre em Este PC e depois em Trilha.',
      'em:passeio:trilha + abriu:passeio',
    ],
    [
      'Responder',
      '',
      'Leia o Guia da trilha que você abriu e responda embaixo.',
      'A resposta está no arquivo que você abriu.',
      'respondeu',
    ],
  ],
  faz: ['restaurar passeio', 'abrir passeio'],
  confere: [
    ['em:passeio:trilha', 'sim', 'O Guia da pasta Trilha ainda não voltou.'],
    [
      'em:receita:lixo',
      'sim',
      'O Guia da Cozinha voltou também. Volte uma ação e deixe esse na Lixeira.',
    ],
    ['abriu:passeio', 'sim', 'Falta abrir o Guia da pasta Trilha para conferir.'],
  ],
  perguntas: [
    {
      texto: 'O que o Guia da trilha pede?',
      opcoes: ['Suco às 10 horas', 'Andar em silêncio e na fila', 'Levar água'],
      certa: 1,
      dica: 'Abra o Guia que está na pasta Trilha e leia de novo.',
      enganos: {
        'Suco às 10 horas': 'Esse é o Guia da Cozinha. Abra o que voltou para Trilha.',
        'Levar água': 'Isso está no Aviso. Abra o Guia, na mesma pasta.',
      },
    },
  ],
  fim: 'Quando o nome é igual, a origem mostra qual é qual. Só voltou o que a equipe precisava.',
}

/* ══ 2. Notícias da mata ══ */

const LUGAR = 'reserva parque trilha acesso passagem caminho mata aberta fechada noticia hoje'
/** Uma pesquisa com duas equipes que foram ao lugar, uma cópia, uma visita antiga e um anúncio. */
const pesquisa = (m: {
  dia: number
  lugar: string
  /** "a trilha", "a ponte". */
  o: string
  equipe: string
  guarda: string
  copia: string
  antiga: string
}) => [
  pagina(
    'aviso',
    `Inspeção: ${m.lugar.toLowerCase()} da reserva`,
    ['Equipe da reserva', `Dia ${m.dia}`],
    m.equipe,
    'reserva',
    `${m.lugar} ${LUGAR} inspecao`,
    dados({ Quando: `Dia ${m.dia}`, 'Viu o lugar?': 'Sim' }),
  ),
  pagina(
    'copia',
    `Aviso sobre ${m.o}`,
    ['Mural da vila', `Dia ${m.dia}`],
    m.copia,
    'reserva',
    `${m.lugar} ${LUGAR} aviso`,
    dados({ Quando: `Dia ${m.dia}`, 'Viu o lugar?': 'Não, copiou a nota' }),
  ),
  pagina(
    'blog',
    `Meu passeio: ${m.lugar.toLowerCase()} da reserva`,
    ['Diário de viagem', `Dia ${m.dia - 5}`],
    m.antiga,
    'viajante',
    `${m.lugar} ${LUGAR} passeio`,
    dados({ Quando: `Dia ${m.dia - 5}`, 'Viu o lugar?': 'Sim' }),
  ),
  pagina(
    'loja',
    'Botas para a sua caminhada',
    ['Loja de botas', `Dia ${m.dia}`],
    'Vem caminhar! Compre hoje com desconto.',
    'loja',
    `${m.lugar} ${LUGAR} botas`,
    { ad: true, ...dados({ Quando: `Dia ${m.dia}`, 'Viu o lugar?': 'Não, quer vender' }) },
  ),
  pagina(
    'guarda',
    `Ronda: ${m.lugar.toLowerCase()} da reserva`,
    ['Guarda ambiental', `Dia ${m.dia}`],
    m.guarda,
    'guarda',
    `${m.lugar} ${LUGAR} ronda`,
    dados({ Quando: `Dia ${m.dia}`, 'Viu o lugar?': 'Sim' }),
  ),
]
const POR_QUE_NAO = {
  copia: 'O mural copiou a nota da equipe. É a mesma visita, contada duas vezes.',
  blog: 'O passeio foi em outro dia. Ele não mostra como o lugar está hoje.',
  loja: 'Isso é um anúncio. Ele quer vender botas e não conta como está o lugar.',
}
const FALTAM_DUAS = 'Cite duas fontes de hoje que foram ao lugar por conta própria.'
const passosDaPesquisa = (
  busca: string,
  dia: number,
  fala = 'Releia as duas fontes e responda embaixo.',
): Missao['passos'] => [
  [
    'Pesquisar',
    'Navegador',
    `Hoje é dia ${dia}. No Navegador, pesquise ${busca}.`,
    'Escreva uma ou duas palavras do pedido e toque em Pesquisar.',
    'busca',
  ],
  [
    'Citar duas fontes',
    'Navegador',
    'Abra as páginas. Cite duas de hoje, de quem foi ver o lugar.',
    'Embaixo do título está quem escreveu e o dia. Depois de ler, toque em Citar esta fonte.',
    'fontes=2',
  ],
  ['Responder', '', fala, 'Releia as duas fontes que você citou.', 'respondeu'],
]
const FAZ_A_PESQUISA = ['pagina aviso', 'citar aviso', 'pagina guarda', 'citar guarda']

export const aPonte: Missao = {
  nome: 'Uma notícia sobre a ponte',
  fala: 'Hoje é dia 12. Pesquise a ponte da reserva e cite duas fontes de hoje que viram o lugar.',
  dica: 'Veja quem escreveu e quando. Uma cópia repete a mesma visita.',
  apps: 'Navegador, Arquivos',
  paginas: pesquisa({
    dia: 12,
    lugar: 'Ponte',
    o: 'a ponte',
    equipe: 'Fizemos a inspeção de hoje. Passagem fechada.',
    copia: 'Copiamos a nota da equipe da reserva. Passagem fechada.',
    guarda: 'Estive na ponte hoje cedo. Ninguém passa por enquanto.',
    antiga: 'Na minha visita a passagem estava aberta.',
  }),
  passos: passosDaPesquisa('a ponte da reserva', 12),
  faz: ['busca ponte da reserva', ...FAZ_A_PESQUISA],
  confere: [fontesCertas(['aviso', 'guarda'], FALTAM_DUAS, POR_QUE_NAO)],
  perguntas: [
    {
      texto: 'Hoje, a ponte está aberta ou fechada?',
      opcoes: ['Aberta', 'Fechada'],
      certa: 1,
      dica: 'Releia o que as duas equipes viram hoje.',
      enganos: { Aberta: 'Aberta era na visita do dia 7. O que as equipes viram no dia 12?' },
    },
  ],
  fim: 'As duas equipes foram à ponte hoje e viram a mesma coisa. A cópia do mural não conta como outra visita.',
}

const aTrilha: Missao = {
  nome: 'Uma notícia sobre a trilha',
  fala: 'Hoje é dia 15. Pesquise a trilha da reserva e cite duas fontes de hoje que viram o lugar.',
  dica: 'Veja quem escreveu e quando. Uma cópia repete a mesma visita.',
  apps: 'Navegador, Arquivos',
  paginas: pesquisa({
    dia: 15,
    lugar: 'Trilha',
    o: 'a trilha',
    equipe: 'Andamos a trilha toda hoje cedo. Passagem aberta.',
    copia: 'Copiamos a nota da equipe da reserva. Passagem aberta.',
    guarda: 'Fiz a ronda de hoje. O caminho está limpo e as pessoas podem passar.',
    antiga: 'Na minha visita havia uma árvore caída. Passagem fechada.',
  }).reverse(),
  passos: passosDaPesquisa('a trilha da reserva', 15),
  faz: ['busca trilha da reserva', ...FAZ_A_PESQUISA],
  confere: [fontesCertas(['aviso', 'guarda'], FALTAM_DUAS, POR_QUE_NAO)],
  perguntas: [
    {
      texto: 'Hoje, a trilha está aberta ou fechada?',
      opcoes: ['Aberta', 'Fechada'],
      certa: 0,
      dica: 'Releia o que as duas equipes viram hoje.',
      enganos: { Fechada: 'Fechada era no dia 10, com a árvore caída. E no dia 15?' },
    },
  ],
  fim: 'Duas pessoas diferentes viram a trilha hoje e contaram a mesma coisa. Assim dá para confiar mais.',
}

const aPassarela: Missao = {
  nome: 'Até que horas?',
  fala: 'Hoje é dia 16. A equipe quer saber até que horas pode usar a passarela da reserva. Cite as duas fontes de hoje que estiveram lá.',
  dica: 'Uma das páginas traz um horário de outro dia. Confira a data.',
  apps: 'Navegador, Arquivos',
  paginas: pesquisa({
    dia: 16,
    lugar: 'Passarela',
    o: 'a passarela',
    equipe: 'Inspeção feita. Hoje a passarela fica aberta até as 15 horas, por causa do vento.',
    copia: 'A equipe da reserva avisou: passarela aberta até as 15 horas.',
    guarda: 'Estou na passarela. O vento aumenta à tarde, e fechamos às 15 horas.',
    antiga: 'Fui no dia 11 e a passarela ficou aberta até as 18 horas.',
  }),
  passos: passosDaPesquisa('a passarela da reserva', 16),
  faz: ['busca passarela', ...FAZ_A_PESQUISA],
  confere: [fontesCertas(['aviso', 'guarda'], FALTAM_DUAS, POR_QUE_NAO)],
  perguntas: [
    {
      texto: 'Até que horas a passarela abre hoje?',
      opcoes: ['Até as 15 horas', 'Até as 16 horas', 'Até as 18 horas'],
      certa: 0,
      dica: 'O horário está nas duas fontes que você citou.',
      enganos: {
        'Até as 16 horas': 'Dezesseis é o dia de hoje. Procure o horário no texto.',
        'Até as 18 horas': 'Esse era o horário do dia 11. O vento mudou o de hoje.',
      },
    },
  ],
  fim: 'O horário mudou por causa do vento. Quem olha a data não usa uma informação velha.',
}

const aEstrada: Missao = {
  nome: 'Cedo e à tarde',
  fala: 'Hoje é dia 17. Uma fonte diz que a estrada da reserva está fechada. A outra diz que está aberta. Cite as duas equipes que foram lá hoje e descubra como está agora, à tarde.',
  dica: 'As duas podem estar certas. Veja a que horas cada uma foi ao lugar.',
  apps: 'Navegador, Arquivos',
  paginas: pesquisa({
    dia: 17,
    lugar: 'Estrada',
    o: 'a estrada',
    equipe: 'Às 7 horas, uma árvore caída fechava a estrada. Chamamos ajuda para tirar.',
    copia: 'A equipe da reserva disse às 7 horas: estrada fechada.',
    guarda: 'Às 14 horas a árvore já tinha saído. Os carros voltaram a passar.',
    antiga: 'No dia 12 passei de bicicleta. A estrada estava aberta e com muita poeira.',
  }).map((p) =>
    p.id === 'aviso'
      ? { ...p, ...dados({ Quando: 'Dia 17, às 7 horas', 'Viu o lugar?': 'Sim' }) }
      : p.id === 'guarda'
        ? { ...p, ...dados({ Quando: 'Dia 17, às 14 horas', 'Viu o lugar?': 'Sim' }) }
        : p,
  ),
  passos: passosDaPesquisa(
    'a estrada da reserva',
    17,
    'Compare as horas das duas fontes e responda embaixo.',
  ),
  faz: ['busca estrada da reserva', ...FAZ_A_PESQUISA],
  confere: [fontesCertas(['aviso', 'guarda'], FALTAM_DUAS, POR_QUE_NAO)],
  perguntas: [
    {
      texto: 'Agora, à tarde, a estrada está…',
      opcoes: ['Aberta, a árvore já saiu', 'Fechada, a árvore caiu', 'Não dá para saber'],
      certa: 0,
      dica: 'Qual das duas equipes esteve lá mais tarde?',
      enganos: {
        'Fechada, a árvore caiu': 'Assim estava às 7 horas. O que a guarda viu às 14 horas?',
        'Não dá para saber': 'Dá, sim. Leia a hora em cada fonte e fique com a mais nova.',
      },
    },
  ],
  fim: 'As duas equipes contaram a verdade, em horas diferentes. A informação mais nova mostra como está agora.',
}

export const nota = (m: {
  nome: string
  texto: string
  fala: string
  porque: Missao['perguntas']
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Sem internet, só dá para salvar em Este PC.',
  apps: 'Ajustes, Texto, Arquivos',
  escrever: { title: 'Notas da equipe', name: 'Notas' },
  passos: [
    [
      'Desligar a internet',
      'Ajustes',
      'Na mata não há sinal. Em Ajustes, desligue a internet.',
      'Procure Ajustes na barra do computador e toque na chave.',
      'net=off',
    ],
    [
      'Escrever e salvar',
      'Texto',
      `Em Texto, escreva “${m.texto}”. Salve em Este PC com o nome Notas.`,
      'O texto vai na folha grande. O nome do arquivo fica no pé da janela.',
      `texto:notas=${m.texto}`,
    ],
    [
      'Responder',
      '',
      'A nota foi salva! Lembre do lugar que você escolheu e responda embaixo.',
      'Pense no lugar que você escolheu ao salvar.',
      'respondeu',
    ],
  ],
  faz: ['net off', `salvar:pc texto|Notas|${m.texto}`],
  confere: [
    ['texto:notas', m.texto, `A folha precisa dizer “${m.texto}”, e o arquivo se chama Notas.`],
    [
      'escreveuOffline',
      m.texto,
      'Desligue a internet antes de salvar. É assim que vai ser na mata.',
    ],
  ],
  perguntas: m.porque,
  fim: m.fim,
})

const semRede = nota({
  nome: 'Notas sem rede',
  texto: 'Trilha sul',
  fala: 'Em Ajustes, desligue a internet. Em Texto, escreva “Trilha sul” e salve em Este PC com o nome Notas.',
  porque: [
    {
      texto: 'Onde a nota ficou guardada?',
      opcoes: ['Neste computador', 'Na Nuvem', 'Em lugar nenhum'],
      certa: 0,
      dica: 'Com a internet desligada, a Nuvem estava ao alcance?',
      enganos: {
        'Na Nuvem': 'A Nuvem precisa de internet, e ela estava desligada.',
        'Em lugar nenhum': 'Abra Arquivos, em Este PC. O arquivo Notas está lá.',
      },
    },
  ],
  fim: 'O computador guarda a nota sem precisar de sinal. Dá para trabalhar em qualquer lugar.',
})

const notaParaTodos: Missao = {
  nome: 'Quando o sinal volta',
  fala: 'Escreva “Passarela alta” sem internet e salve como Notas em Este PC. Quando o sinal voltar, copie a nota para a Nuvem.',
  dica: 'Primeiro a nota fica só neste computador. Depois, a cópia chega à Nuvem.',
  apps: 'Ajustes, Texto, Arquivos',
  escrever: { title: 'Notas da equipe', name: 'Notas' },
  arquivos: [
    arquivo('texto', 'roteiro', 'Roteiro', 'Portão, passarela e mirante.', { folder: 'nuvem' }),
  ],
  passos: [
    [
      'Escrever sem sinal',
      'Ajustes',
      'Desligue a internet em Ajustes. Em Texto, escreva “Passarela alta” e salve em Este PC como Notas.',
      'Só vale se a internet já estiver desligada na hora de salvar.',
      'escreveuOffline=Passarela alta + tem:notas:pc',
    ],
    [
      'Ligar a internet',
      'Ajustes',
      'A equipe voltou para a sede. Ligue a internet de novo.',
      'A chave da internet fica em Ajustes.',
      'net=on',
    ],
    [
      'Copiar para a Nuvem',
      'Arquivos',
      'Agora copie Notas para a Nuvem, para a outra equipe ler.',
      'Em Este PC, toque em Notas e em Copiar. Depois, escolha a Nuvem.',
      'tem:notas:nuvem',
    ],
    [
      'Responder',
      '',
      'A cópia está na Nuvem. Pense na outra equipe e responda embaixo.',
      'A outra equipe usa outro computador.',
      'respondeu',
    ],
  ],
  faz: [
    'net off',
    'salvar:pc texto|Notas|Passarela alta',
    'net on',
    'copiar novo-1',
    'colar nuvem',
  ],
  confere: [
    [
      'escreveuOffline',
      'Passarela alta',
      'Escreva “Passarela alta” com a internet desligada e salve em Este PC.',
    ],
    ['tem:notas:nuvem', 'sim', 'Falta a cópia de Notas na Nuvem. Ligue a internet para colar lá.'],
  ],
  perguntas: [
    {
      texto: 'Por que copiar a nota para a Nuvem?',
      opcoes: [
        'A outra equipe abre no computador dela',
        'A nota fica mais curta',
        'Assim ela abre sem internet',
      ],
      certa: 0,
      dica: 'Quem está em outro computador consegue abrir o seu Este PC?',
      enganos: {
        'Assim ela abre sem internet': 'É o contrário: sem internet, abre a que está em Este PC.',
      },
    },
  ],
  fim: 'Sem sinal, a nota fica no computador. Com sinal, a Nuvem leva a cópia até a outra equipe.',
}

const semApagarOntem: Missao = {
  nome: 'Sem apagar ontem',
  fala: 'Já existe um arquivo Notas, de ontem. Sem internet, escreva “Estrada norte” e salve em Este PC com o nome Notas de hoje. A nota de ontem precisa continuar inteira.',
  dica: 'Salvar com um nome que já existe troca o que estava no arquivo.',
  apps: 'Ajustes, Texto, Arquivos',
  escrever: { title: 'Notas da equipe' },
  arquivos: [arquivo('texto', 'ontem', 'Notas', 'Estrada sul', { note: 'mudou ontem' })],
  passos: [
    [
      'Desligar a internet',
      'Ajustes',
      'Na estrada não há sinal. Desligue a internet em Ajustes.',
      'Procure Ajustes na barra do computador e toque na chave.',
      'net=off',
    ],
    [
      'Salvar a de hoje',
      'Texto',
      'Escreva “Estrada norte” e salve em Este PC com o nome Notas de hoje.',
      'Confira o nome do arquivo no pé da janela antes de salvar.',
      'texto:notas de hoje=Estrada norte',
    ],
    [
      'Conferir a de ontem',
      'Arquivos',
      'Abra Notas e veja se a de ontem continua igual.',
      'Em Arquivos, entre em Este PC e abra Notas.',
      'abriu:ontem',
    ],
    [
      'Responder',
      '',
      'As duas notas estão salvas. Compare os nomes e responda embaixo.',
      'Os dois teriam o mesmo nome no mesmo lugar.',
      'respondeu',
    ],
  ],
  faz: ['net off', 'salvar:pc texto|Notas de hoje|Estrada norte', 'abrir ontem'],
  confere: [
    [
      'texto:notas de hoje',
      'Estrada norte',
      'Salve “Estrada norte” com o nome Notas de hoje, em Este PC.',
    ],
    ['escreveuOffline', 'Estrada norte', 'Desligue a internet antes de salvar a nota.'],
    [
      'texto:notas',
      'Estrada sul',
      'A nota de ontem mudou. Volte uma ação e salve a de hoje com outro nome.',
    ],
    ['abriu:ontem', 'sim', 'Falta abrir Notas para ver se a de ontem continua inteira.'],
  ],
  perguntas: [
    {
      texto: 'E se a de hoje se chamasse Notas?',
      opcoes: [
        'Trocaria o texto de ontem',
        'Ficariam as duas com o mesmo nome',
        'O computador desligaria',
      ],
      certa: 0,
      dica: 'Salvar no mesmo lugar e com o mesmo nome escreve por cima.',
      enganos: {
        'Ficariam as duas com o mesmo nome':
          'No mesmo lugar só cabe um arquivo com cada nome. O texto novo entra no lugar do antigo.',
      },
    },
  ],
  fim: 'Um nome novo guarda a nota de hoje sem mexer na de ontem. As duas continuam inteiras.',
}

export const envio = (m: {
  publico: string
  corpo: string
  extra?: Missao['arquivos']
}): Pick<Missao, 'apps' | 'arquivos' | 'recado'> => ({
  apps: 'Mensagens, Arquivos, Planilha, Texto',
  recado: { to: 'Equipe da reserva' },
  arquivos: [
    arquivo('texto', 'publico', m.publico, m.corpo),
    arquivo('texto', 'privado', 'Lista particular', 'Nomes, endereços e telefones das famílias.'),
    ...(m.extra ?? []),
  ],
})

const aContagem: Missao = {
  nome: 'Envio seguro',
  fala: 'Anexe Contagem e mande um recado de treino à equipe. A lista com os nomes das pessoas fica guardada.',
  dica: 'Olhe o nome do arquivo antes de anexar.',
  ...envio({ publico: 'Contagem', corpo: 'Hoje: 12 garças e 3 quatis.' }),
  passos: [
    [
      'Escolher o anexo',
      'Mensagens',
      'Em Mensagens, escolha Contagem como anexo. A lista particular fica de fora.',
      'Os arquivos para anexar aparecem ao lado do recado.',
      'anexoDe=publico',
    ],
    [
      'Escrever e enviar',
      'Mensagens',
      'Escreva um recado que diga o que vai no anexo. Depois, toque em Enviar.',
      'Uma frase curta basta. Exemplo: “Segue a contagem de hoje.”',
      'enviadoDe=publico',
    ],
    [
      'Responder',
      '',
      'Enviado! Pense na lista que ficou guardada e responda embaixo.',
      'Pense no que está escrito nela.',
      'respondeu',
    ],
  ],
  faz: ['anexo publico', 'enviar Segue a contagem de hoje.'],
  confere: [
    [
      'enviadoDe',
      'publico',
      'Falta enviar o recado com Contagem no anexo.',
      {
        privado: 'Essa lista tem dados das famílias. Troque o anexo por Contagem e envie de novo.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'Por que não enviar a Lista particular?',
      opcoes: ['Ela tem dados das pessoas', 'Ela é muito grande', 'Ela está na Nuvem'],
      certa: 0,
      dica: 'Abra a lista em Arquivos e veja o que há nela.',
    },
  ],
  fim: 'A contagem fala dos animais. Nomes, endereços e telefones são das pessoas e ficam protegidos.',
}

const qualCenso: Missao = {
  nome: 'Qual dos dois censos?',
  fala: 'A equipe pediu o censo dos animais. Há dois arquivos parecidos. Abra os dois e envie só o que não tem dados de pessoas.',
  dica: 'Censo é uma contagem. O nome não conta tudo: abra antes de escolher.',
  apps: 'Arquivos, Mensagens, Texto',
  recado: { to: 'Equipe da reserva' },
  arquivos: [
    arquivo(
      'texto',
      'privado',
      'Censo 1',
      'Quem contou: Rita, da rua das Flores, 20. Quatis: 6. Garças: 9.',
    ),
    arquivo('texto', 'publico', 'Censo 2', 'Quatis: 6. Garças: 9. Tamanduás: 1.'),
    arquivo('imagem', 'foto', 'Foto da família', '', { art: 'casa' }),
  ],
  passos: [
    [
      'Abrir os dois',
      'Arquivos',
      'Abra Censo 1 e Censo 2. Procure nomes ou endereços de pessoas.',
      'Leia até o fim. Nome de rua também é um dado pessoal.',
      'abriu:privado + abriu:publico',
    ],
    [
      'Enviar o certo',
      'Mensagens',
      'Em Mensagens, anexe o que fala só dos animais. Escreva um recado e envie.',
      'Volte a Arquivos se quiser ler de novo antes de anexar.',
      'enviadoDe',
    ],
    [
      'Responder',
      '',
      'Leia de novo o arquivo que não foi enviado e responda embaixo.',
      'Procure quem fez a contagem.',
      'respondeu',
    ],
  ],
  faz: ['abrir privado', 'abrir publico', 'anexo publico', 'enviar Segue o censo dos animais.'],
  confere: [
    ['abriu:privado', 'sim', 'Falta abrir Censo 1 para saber o que há nele.'],
    ['abriu:publico', 'sim', 'Falta abrir Censo 2 para saber o que há nele.'],
    [
      'enviadoDe',
      'publico',
      'Falta enviar o censo que fala só dos animais.',
      {
        privado: 'Censo 1 tem o nome e a rua de uma pessoa. Troque o anexo e envie de novo.',
        foto: 'A foto é de uma família. A equipe pediu a contagem dos animais.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'O que não podia ir junto?',
      opcoes: ['O número de quatis', 'O nome e a rua de Rita', 'O número de garças'],
      certa: 1,
      dica: 'Qual destas informações é de uma pessoa?',
    },
  ],
  fim: 'Você abriu antes de enviar. Assim, os números chegaram à equipe e os dados de Rita ficaram guardados.',
}

const totaisDeHoje: Missao = {
  nome: 'O total de hoje',
  fala: 'A equipe pediu os totais de hoje, dia 17. Há três arquivos. Confira a data, anexe o certo e diga no recado o que está enviando.',
  dica: 'Um arquivo é de ontem. Outro tem dados de pessoas.',
  apps: 'Arquivos, Mensagens, Texto',
  recado: { to: 'Equipe da reserva' },
  arquivos: [
    arquivo('texto', 'ontem', 'Totais A', 'Dia 16. Garças: 8. Quatis: 4.'),
    arquivo('texto', 'fichas', 'Totais B', 'Dia 17. Ficha de cada visitante, com nome e telefone.'),
    arquivo('texto', 'hoje', 'Totais C', 'Dia 17. Garças: 11. Quatis: 5.'),
  ],
  passos: [
    [
      'Conferir os três',
      'Arquivos',
      'Abra os três arquivos. Veja a data e o que há em cada um.',
      'Dois são do dia 17. Só um deles fala dos animais.',
      'abriu:ontem + abriu:fichas + abriu:hoje',
    ],
    [
      'Enviar o certo',
      'Mensagens',
      'Anexe os totais dos animais de hoje, escreva o recado e envie.',
      'Se esquecer qual era, volte a Arquivos e leia outra vez.',
      'enviadoDe',
    ],
    [
      'Responder',
      '',
      'Compare as garças de ontem e de hoje e responda embaixo.',
      'Compare o número de garças em Totais A e no arquivo que você enviou.',
      'respondeu',
    ],
  ],
  faz: [
    'abrir ontem',
    'abrir fichas',
    'abrir hoje',
    'anexo hoje',
    'enviar Seguem os totais de hoje, dia 17.',
  ],
  confere: [
    [
      'enviadoDe',
      'hoje',
      'Falta enviar os totais dos animais do dia 17.',
      {
        ontem: 'Totais A é do dia 16. A equipe pediu os de hoje, dia 17.',
        fichas: 'Totais B tem nome e telefone das pessoas. Troque o anexo e envie de novo.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'Quantas garças a mais do que ontem?',
      opcoes: ['3', '8', '11'],
      certa: 0,
      dica: 'Ontem foram 8. Hoje foram 11. Quanto falta de um número para o outro?',
      enganos: {
        '8': 'Oito é o total de ontem. A pergunta quer a diferença.',
        '11': 'Onze é o total de hoje. A pergunta quer a diferença.',
      },
      conta: () => 11 - 8,
    },
  ],
  fim: 'Você conferiu a data e o conteúdo. A equipe recebeu o arquivo de hoje, sem dados de ninguém.',
}

/* ══ 3. Uma visita à reserva ══ */

const SOL = '0000000000333300033333300333333003333330033333300033330000000000'
const ARVORE = '0011110001111110111111111111111101111110000220000002200000022000'
const PLACA = '0000000001111110011111100111111000022000000220000002200000022000'
const PLACA_PRONTA = '2222222221111112211111122111111222222222000220000002200000022000'
export const desenhar = (m: {
  nome: string
  oque: string
  arquivo: string
  arte: string
  cores: NonNullable<Missao['desenho']>['colors']
}): Missao => ({
  nome: m.nome,
  fala: `Desenhe ${m.oque}. Depois, salve o projeto e exporte a imagem.`,
  dica: 'O projeto continua dando para mudar. A imagem é para mostrar.',
  apps: 'Desenho, Arquivos, Lixeira',
  desenho: { colors: m.cores, size: 8 },
  passos: [
    [
      'Desenhar',
      'Desenho',
      `Escolha uma cor e toque nos quadradinhos. Desenhe ${m.oque} do seu jeito.`,
      'Errou um quadradinho? Use a borracha ou pinte por cima.',
      'rabiscou',
    ],
    [
      'Salvar o projeto',
      'Desenho',
      'Dê um nome ao desenho e toque em Salvar o projeto.',
      `O nome fica no pé da janela. ${m.arquivo} é um bom nome.`,
      'pintou',
    ],
    [
      'Exportar a imagem',
      'Desenho',
      'Agora toque em Exportar imagem. Ela sai igual ao projeto.',
      'Se você mudou o desenho depois de salvar, salve o projeto de novo antes de exportar.',
      'exportou',
    ],
    [
      'Responder',
      '',
      'Você guardou dois arquivos do mesmo desenho. Compare os dois e responda embaixo.',
      'Um guarda os quadradinhos. O outro é só a figura pronta.',
      'respondeu',
    ],
  ],
  faz: [
    `rascunho:Desenho ${m.arte}`,
    `salvar:pc projeto|${m.arquivo}|${m.arte}`,
    `salvar:pc imagem|${m.arquivo}.png|${m.arte}`,
  ],
  confere: [
    ['pintou', 'sim', 'Pinte o desenho e salve o projeto em Este PC.'],
    ['exportou', 'sim', 'Falta a imagem do mesmo desenho. Use Exportar imagem.'],
  ],
  perguntas: [
    {
      texto: 'Qual arquivo dá para mudar depois?',
      opcoes: ['O projeto', 'A imagem'],
      certa: 0,
      dica: 'Qual deles abre no Desenho com os quadradinhos?',
      enganos: { 'A imagem': 'A imagem é a figura pronta. Para mudar, a gente volta ao projeto.' },
    },
  ],
  fim: 'O projeto guarda o desenho para você mudar depois. A imagem serve para mostrar e enviar.',
})

const oSol = desenhar({
  nome: 'Duas versões',
  oque: 'um sol para a capa da visita',
  arquivo: 'Sol',
  arte: SOL,
  cores: ['verde', 'azul', 'amarelo'],
})
const aArvore: Missao = {
  ...desenhar({
    nome: 'Uma árvore de duas cores',
    oque: 'uma árvore com pelo menos duas cores',
    arquivo: 'Árvore',
    arte: ARVORE,
    cores: ['verde', 'laranja', 'amarelo', 'azul'],
  }),
}
aArvore.passos?.splice(0, 1, [
  'Desenhar',
  'Desenho',
  'Desenhe uma árvore. Use uma cor na copa e outra no tronco.',
  'Copa é a parte de cima, com as folhas. Comece por ela e depois troque de cor.',
  'coloriu',
])
aArvore.confere?.unshift([
  'cores',
  ['2', '3', '4'],
  'O desenho precisa de duas cores ou mais: uma na copa e outra no tronco.',
])

const aPlaca: Missao = {
  nome: 'A placa mudou',
  fala: 'A placa da trilha já está desenhada. A equipe pediu uma borda de outra cor. Abra o projeto Placa, mude, salve e exporte a imagem nova.',
  dica: 'Quem muda o desenho é o projeto. A imagem antiga não muda sozinha.',
  apps: 'Arquivos, Desenho, Lixeira',
  desenho: { colors: ['verde', 'laranja', 'amarelo', 'azul'], size: 8 },
  arquivos: [
    arquivo('projeto', 'placa', 'Placa', PLACA),
    arquivo('imagem', 'antiga', 'Placa.png', PLACA),
  ],
  passos: [
    [
      'Abrir o projeto',
      'Arquivos',
      'Em Arquivos, abra o projeto Placa. Ele abre no Desenho.',
      'Há dois arquivos da placa. O projeto é o que dá para mudar.',
      'abriu:placa',
    ],
    [
      'Pintar a borda',
      'Desenho',
      'Pinte uma borda em volta da placa com outra cor.',
      'Escolha uma cor diferente e toque nos quadradinhos em volta.',
      'abriu:placa + coloriu',
    ],
    [
      'Salvar e exportar',
      'Desenho',
      'Salve o projeto e depois exporte a imagem nova.',
      'Primeiro Salvar o projeto. Depois, Exportar imagem.',
      'coloriu + exportou',
    ],
    [
      'Responder',
      '',
      'A imagem agora tem a borda. Pense na imagem antiga e responda embaixo.',
      'A imagem antiga ainda mostrava a placa sem borda.',
      'respondeu',
    ],
  ],
  faz: [
    'abrir placa',
    `rascunho:Desenho ${PLACA_PRONTA}`,
    `salvar:pc projeto|Placa|${PLACA_PRONTA}`,
    `salvar:pc imagem|Placa.png|${PLACA_PRONTA}`,
  ],
  confere: [
    ['abriu:placa', 'sim', 'Abra o projeto Placa. É ele que dá para mudar.'],
    ['cores', ['2', '3', '4'], 'A placa ainda tem uma cor só. Pinte a borda com outra.'],
    ['exportou', 'sim', 'Salve o projeto com a borda e exporte a imagem de novo.'],
  ],
  perguntas: [
    {
      texto: 'Por que exportar outra vez?',
      opcoes: [
        'A imagem antiga não muda sozinha',
        'O projeto apaga a imagem',
        'Exportar deixa o desenho maior',
      ],
      certa: 0,
      dica: 'A imagem é uma cópia do desenho no momento em que você exportou.',
    },
  ],
  fim: 'O projeto muda quantas vezes você quiser. Depois de mudar, exporte uma imagem nova.',
}

export const doisSlides = (m: {
  nome: string
  fala: string
  assunto: string
  ideia: string
  art: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Uma frase curta em cada slide. Salve antes de apresentar.',
  apps: 'Slides, Arquivos',
  slides: { asks: ['O assunto', 'Sua ideia'], art: [m.art], name: 'Visita à reserva' },
  passos: [
    [
      'Escrever o assunto',
      'Slides',
      `No slide 1, escreva o assunto: ${m.assunto}.`,
      'O slide 1 é a capa. Duas ou três palavras bastam.',
      'slide:0',
    ],
    [
      'Escrever a ideia',
      'Slides',
      'No slide 2, escreva uma ideia para cuidar desse lugar.',
      'Pense no que uma visita pode fazer, ou deixar de fazer.',
      'slide:0 + slide:1',
    ],
    [
      'Salvar',
      'Slides',
      'Dê um nome à apresentação e salve.',
      'O nome e o botão Salvar ficam no pé da janela.',
      'criou:slides',
    ],
    [
      'Apresentar',
      'Slides',
      'Toque em Apresentar e veja como quem assiste.',
      'Mudou alguma frase? Salve de novo antes de apresentar.',
      'apresentar',
    ],
  ],
  faz: [
    `rascunho:Slides ${m.assunto}~${m.ideia}`,
    `salvar:pc slides|Visita à reserva|${m.assunto}~${m.ideia}`,
    `apresentar ${m.assunto}~${m.ideia}`,
  ],
  confere: [
    ['criou:slides', 'sim', 'Escreva nos dois slides e salve a apresentação.'],
    ['apresentar', 'sim', 'Falta tocar em Apresentar para ver os slides passando.'],
  ],
  fim: 'Você separou o assunto e a ideia. Quem assiste entende uma coisa de cada vez.',
})
export const visitaAReserva = doisSlides({
  nome: 'Dois slides',
  fala: 'Conte a visita em dois slides: o assunto e uma ideia para cuidar da reserva.',
  assunto: 'A reserva',
  ideia: 'Leve o seu lixo de volta.',
  art: 'arvore',
})
const oLago = doisSlides({
  nome: 'Dois slides sobre o lago',
  fala: 'Em Slides, conte sobre o lago em dois slides: o assunto e uma ideia para cuidar dele.',
  assunto: 'O lago',
  ideia: 'Não jogue nada na água.',
  art: 'peixe',
})
const tresSlides = (m: {
  nome: string
  fala: string
  pede: [string, string, string]
  falas: [string, string, string]
  textos: [string, string, string]
  art: string
  fim: string
}): Missao => {
  const corpo = m.textos.join('~')
  return {
    nome: m.nome,
    fala: m.fala,
    dica: 'Uma ideia por slide. Salve antes de apresentar.',
    apps: 'Slides, Arquivos',
    slides: { asks: m.pede, art: [m.art], name: 'Visita à reserva' },
    passos: [
      [
        'Slide 1',
        'Slides',
        m.falas[0],
        'Uma frase curta. O slide 1 é o que todos leem primeiro.',
        'slide:0',
      ],
      [
        'Slide 2',
        'Slides',
        m.falas[1],
        'Toque no slide 2, ao lado, para escrever nele.',
        'slide:0 + slide:1',
      ],
      [
        'Slide 3',
        'Slides',
        m.falas[2],
        'Leia os dois primeiros. O terceiro continua a história deles.',
        'slide:0 + slide:1 + slide:2',
      ],
      [
        'Salvar e apresentar',
        'Slides',
        'Salve com um nome. Depois, apresente os três slides.',
        'Primeiro Salvar. Depois, Apresentar.',
        'criou:slides + apresentar',
      ],
    ],
    faz: [
      `rascunho:Slides ${corpo}`,
      `salvar:pc slides|Visita à reserva|${corpo}`,
      `apresentar ${corpo}`,
    ],
    confere: [
      ['criou:slides', 'sim', 'Escreva nos três slides e salve a apresentação.'],
      ['apresentar', 'sim', 'Falta tocar em Apresentar para ver os slides passando.'],
    ],
    fim: m.fim,
  }
}
const aFloresta = tresSlides({
  nome: 'Três slides sobre a floresta',
  fala: 'Conte sobre a floresta em três slides: o assunto, um animal que mora lá e o que ele precisa para viver.',
  pede: ['O assunto', 'Um animal', 'O que ele precisa'],
  falas: [
    'No slide 1, escreva o assunto da apresentação.',
    'No slide 2, conte de um animal que mora na floresta.',
    'No slide 3, escreva do que esse animal precisa para viver.',
  ],
  textos: ['A floresta', 'O quati sobe nas árvores.', 'Ele precisa de frutas e de árvores altas.'],
  art: 'arvore',
  fim: 'Cada slide trouxe uma ideia, e um puxou o outro. A história ficou fácil de acompanhar.',
})
const oRio = tresSlides({
  nome: 'O problema do rio',
  fala: 'Apresente o rio em três slides: o problema, por que ele acontece e o que dá para fazer.',
  pede: ['O problema', 'Por que acontece', 'O que fazer'],
  falas: [
    'No slide 1, escreva o problema: há lixo no rio.',
    'No slide 2, explique como o lixo chega até a água.',
    'No slide 3, escreva uma ação que resolve essa causa.',
  ],
  textos: [
    'Há lixo no rio',
    'A chuva leva o lixo da rua até a água.',
    'Pôr o lixo na lixeira com tampa.',
  ],
  art: 'reciclar',
  fim: 'Problema, causa e ação, nessa ordem. Quem assiste entende por que a sua ideia funciona.',
})

const entregarAVisita: Missao = {
  nome: 'A pasta Lago',
  fala: 'Junte o trabalho sobre o lago. Crie a pasta Lago em Este PC e copie Visita e Foto do lago para dentro dela.',
  dica: 'Escolher vários deixa copiar os dois de uma vez.',
  apps: 'Arquivos, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'visita', 'Visita', 'Vimos 12 garças na beira do lago.'),
    arquivo('imagem', 'foto', 'Foto do lago', '', { art: 'peixe' }),
    arquivo('texto', 'lanche', 'Lanche', 'Suco e maçã.'),
  ],
  passos: [
    [
      'Criar a pasta',
      'Arquivos',
      'Em Este PC, crie uma pasta com o nome Lago.',
      'Com nada escolhido, o botão Nova pasta aparece no alto da janela.',
      'tem:lago:pc',
    ],
    [
      'Copiar os dois',
      'Arquivos',
      'Copie Visita e Foto do lago para a pasta Lago.',
      'Toque em Escolher vários, marque os dois e use Copiar. Também dá para levar um por vez.',
      'em:visita:lago + em:foto:lago',
    ],
    [
      'Responder',
      '',
      'Os originais continuam em Este PC. Conte os arquivos Visita e responda embaixo.',
      'Conte o de fora e o de dentro da pasta.',
      'respondeu',
    ],
  ],
  faz: ['nova:pc Lago', 'copiar visita,foto', 'colar novo-1'],
  confere: [
    ['tem:lago:pc', 'sim', 'Crie em Este PC uma pasta com o nome Lago.'],
    ['em:visita:lago', 'sim', 'Falta uma cópia de Visita na pasta Lago.'],
    ['em:foto:lago', 'sim', 'Falta uma cópia de Foto do lago na pasta Lago.'],
    ['em:visita:pc', 'sim', 'Visita saiu de Este PC. Volte uma ação e use Copiar.'],
    ['em:foto:pc', 'sim', 'Foto do lago saiu de Este PC. Volte uma ação e use Copiar.'],
  ],
  perguntas: [
    {
      texto: 'Quantos arquivos Visita existem?',
      opcoes: ['1', '2', '4'],
      certa: 1,
      dica: 'Há um em Este PC e outro na pasta Lago.',
      enganos: {
        '1': 'Um é o que sobra quando a gente recorta. Você copiou, e o original ficou.',
        '4': 'Quatro é a soma de Visita e das fotos. Conte só os arquivos Visita.',
      },
    },
  ],
  fim: 'A pasta reúne o trabalho sobre o lago, e os originais continuam guardados.',
}

export const mapaCompartilhado: Missao = {
  nome: 'Um único mapa',
  fala: 'As duas equipes vão mexer no mesmo mapa. Na Nuvem, escolha Mapa e deixe a equipe mudar o arquivo.',
  dica: 'Ler deixa ver. Mudar é outra permissão.',
  apps: 'Arquivos, Texto',
  arquivos: [
    arquivo('texto', 'mapa', 'Mapa', 'Norte: ponte. Sul: lago.', { folder: 'nuvem' }),
    arquivo('texto', 'aviso', 'Aviso', 'Portão aberto às 8 horas.', { folder: 'nuvem' }),
  ],
  passos: [
    [
      'Compartilhar',
      'Arquivos',
      'Abra a Nuvem, escolha Mapa e toque em Compartilhar. As duas equipes precisam mudar o mapa.',
      'Compartilhar só aparece para o que está na Nuvem.',
      'acesso:mapa',
    ],
    [
      'Responder',
      '',
      'As duas equipes podem mudar o mapa. Pense no que cada uma vê e responda embaixo.',
      'Há um mapa só, na Nuvem, e as duas abrem o mesmo.',
      'respondeu',
    ],
  ],
  faz: ['acesso:mapa Edição'],
  confere: [
    [
      'acesso:mapa',
      'Edição',
      'Falta compartilhar Mapa com a equipe.',
      {
        Leitura: 'Assim a equipe só lê. Escolha a opção em que ela pode mudar o mapa.',
        'Só eu': 'Assim ninguém mais abre o mapa. As duas equipes precisam dele.',
      },
    ],
    ['em:mapa:nuvem', 'sim', 'Deixe o mapa na Nuvem. É lá que as duas equipes se encontram.'],
  ],
  perguntas: [
    {
      texto: 'O que a outra equipe vai ver?',
      opcoes: ['O mapa com a mudança', 'O mapa antigo', 'Dois mapas diferentes'],
      certa: 0,
      dica: 'As duas equipes abrem o mesmo arquivo.',
    },
  ],
  fim: 'Um arquivo só na Nuvem, com permissão para mudar: as duas equipes trabalham no mesmo mapa.',
}

const oAlbum: Missao = {
  nome: 'O álbum da turma',
  fala: 'A turma vai ver o álbum da floresta, mas só a sua equipe pode mudar. Copie Álbum para a Nuvem e compartilhe do jeito certo.',
  dica: 'Quem vai só olhar não precisa poder mudar.',
  apps: 'Arquivos, Texto',
  arquivos: [
    arquivo('texto', 'album', 'Álbum', 'Fotos da floresta: ipê, quati e garça.'),
    arquivo('texto', 'senha', 'Combinados', 'Não sair da trilha. Falar baixo.'),
  ],
  passos: [
    [
      'Copiar para a Nuvem',
      'Arquivos',
      'O álbum está só neste computador. Copie Álbum para a Nuvem.',
      'Toque em Álbum e em Copiar. Depois, escolha a Nuvem e cole.',
      'em:album:nuvem',
    ],
    [
      'Compartilhar',
      'Arquivos',
      'Na Nuvem, escolha Álbum e toque em Compartilhar. A turma vai só olhar.',
      'Leia o que cada opção deixa a turma fazer.',
      'acesso',
    ],
    [
      'Responder',
      '',
      'A equipe já pode ver o álbum. Pense no tipo de acesso e responda embaixo.',
      'Pense no que pode acontecer com uma foto por engano.',
      'respondeu',
    ],
  ],
  faz: ['copiar album', 'colar nuvem', 'acesso:novo-1 Leitura'],
  confere: [
    ['em:album:nuvem', 'sim', 'Falta uma cópia de Álbum na Nuvem.'],
    [
      'acesso',
      'Leitura',
      'Falta compartilhar o álbum que está na Nuvem.',
      {
        Edição: 'Assim qualquer pessoa da turma pode mudar o álbum. Ela só precisa ver.',
        'Só eu': 'Assim a turma não consegue abrir. Escolha a opção em que ela só lê.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'Por que a turma só lê?',
      opcoes: [
        'Para ninguém apagar uma foto sem querer',
        'Para a foto carregar mais rápido',
        'Porque a Nuvem é pequena',
      ],
      certa: 0,
      dica: 'Quem pode mudar também pode apagar.',
    },
  ],
  fim: 'A turma vê o álbum e só a sua equipe muda. Cada pessoa recebe a permissão de que precisa.',
}

/** Um rio que desce entre as margens, com o sol no canto. */
const RIO = '2221123322211233221112222211222221112222211222221112222211222222'
const aEntrega: Missao = {
  nome: 'A entrega do rio',
  fala: 'Monte a entrega: na pasta Rio vão só os trabalhos prontos, a apresentação e a imagem. O rascunho e o projeto do desenho ficam em Este PC.',
  dica: 'Olhe o tipo de cada arquivo, e não só o nome.',
  apps: 'Arquivos, Desenho, Slides, Texto',
  desenho: { colors: ['azul', 'verde', 'amarelo'], size: 8 },
  arquivos: [
    pasta('rio', 'Rio'),
    arquivo('slides', 'slides', 'Rio limpo', 'Há lixo no rio~Use a lixeira com tampa.'),
    arquivo('imagem', 'imagem', 'Rio.png', RIO),
    arquivo('projeto', 'projeto', 'Rio, desenho', RIO),
    arquivo('texto', 'rascunho', 'Rascunho do rio', 'Falar do lixo... terminar depois.'),
  ],
  passos: [
    [
      'Levar o que está pronto',
      'Arquivos',
      'Leve para a pasta Rio a apresentação e a imagem.',
      'A apresentação tem o desenho dos slides. A imagem mostra a figura pronta.',
      'em:slides:rio + em:imagem:rio',
    ],
    [
      'Conferir a pasta',
      'Arquivos',
      'Abra a imagem que está na pasta Rio e veja se é o desenho certo.',
      'Entre na pasta, toque na imagem e em Abrir.',
      'em:imagem:rio + abriu:imagem',
    ],
    [
      'Responder',
      '',
      'A entrega está pronta. Pense no projeto, que ficou com você, e responda embaixo.',
      'Pense em quem vai só olhar o desenho.',
      'respondeu',
    ],
  ],
  faz: ['copiar slides,imagem', 'colar rio', 'abrir novo-2'],
  confere: [
    ['em:slides:rio', 'sim', 'Falta a apresentação na pasta Rio.'],
    ['em:imagem:rio', 'sim', 'Falta a imagem na pasta Rio.'],
    ['em:rascunho:pc', 'sim', 'O rascunho não está pronto. Deixe em Este PC.'],
    ['em:projeto:pc', 'sim', 'O projeto é para a sua equipe mudar. Deixe em Este PC.'],
    ['abriu:imagem', 'sim', 'Falta abrir a imagem para conferir a entrega.'],
  ],
  perguntas: [
    {
      texto: 'Por que o projeto ficou de fora?',
      opcoes: [
        'Quem recebe só precisa ver a imagem',
        'O projeto tem um desenho diferente',
        'Projeto não cabe em pasta',
      ],
      certa: 0,
      dica: 'O projeto serve para mudar o desenho. Quem recebe vai mudar?',
    },
  ],
  fim: 'A entrega ficou só com o que está pronto. O projeto continua com você, para a próxima mudança.',
}

export const COMPUTACAO: [Parada, Parada, Parada] = [
  {
    nome: 'A mochila digital',
    sobre:
      'Cuidar dos próprios arquivos: dar bons nomes, copiar, mover, recuperar e abrir sem internet.',
    aprende:
      'Organizar arquivos em pastas e explicar a diferença entre copiar, mover e guardar na nuvem.',
    casa: 'Peça que a criança mostre onde guardou um trabalho dela e como faria para achar de novo.',
    bncc: ['EF04CO06', 'EF05CO06', 'EF05CO06'],
    niveis: [
      [nomesQueAjudam, aPastaDia, deVoltaAPasta],
      [fotosSemNome, aPastaTrilha, oMapaSemSinal],
      [doisNomesIguais, aPastaExpedicao, qualGuia],
    ],
  },
  {
    nome: 'Notícias da mata',
    sobre: 'Pesquisar, comparar fontes, escrever sem internet e enviar só o que pode ser enviado.',
    aprende:
      'Escolher fontes confiáveis pela data e por quem viu, e proteger os dados das pessoas.',
    casa: 'Diante de uma notícia, pergunte: quem escreveu, quando, e essa pessoa viu o que conta?',
    bncc: ['EF05CO08', 'EF04CO08', 'EF05CO08'],
    niveis: [
      [aTrilha, semRede, aContagem],
      [aPassarela, notaParaTodos, qualCenso],
      [aEstrada, semApagarOntem, totaisDeHoje],
    ],
  },
  {
    nome: 'Uma visita à reserva',
    sobre:
      'Criar com o computador: desenhar, apresentar em slides e preparar a entrega do trabalho.',
    aprende:
      'Escolher a ferramenta certa para cada parte de um trabalho e entregar a versão pronta.',
    casa: 'Peça que a criança conte a diferença entre o projeto, que dá para mudar, e a imagem pronta.',
    bncc: 'EF04CO06',
    niveis: [
      [oSol, oLago, entregarAVisita],
      [aArvore, aFloresta, oAlbum],
      [aPlaca, oRio, aEntrega],
    ],
  },
]
