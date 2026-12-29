import type { Missao } from '../../../../aulas-interativas-tecnico/computador/missao'
import { fonte, pesquisar, tabela } from '../../../../aulas-interativas-tecnico/computador/moldes'
import { financas } from './aulas-financas'
import { matematica } from './aulas-matematica'
import { investigar as lab, programar } from './experiencias'

const gravador = lab(
  'gravador',
  'Um aviso sem rastros',
  'O gravador precisa captar o som. Testo primeiro com tudo bloqueado e depois concedo só o acesso que falta. É uma simulação, sem ligar seu microfone.',
  'O aviso usa som. O aplicativo dispensa contatos e localização.',
  [
    ['0,0,0,0', 'Com o aplicativo aberto e tudo negado, tente gravar.'],
    [
      '1,0,0,0',
      'Permita o microfone só durante o uso. Mantenha o restante negado e teste com o aplicativo aberto.',
    ],
    ['1,0,0,1', 'Feche o aplicativo sem trocar as permissões.'],
  ],
  'Qual situação protege a privacidade?',
  'Gravar apenas durante o uso',
  'Manter o microfone sempre acessível',
  'O aviso funcionou com o mínimo de acesso e o microfone parou ao fechar.',
)
gravador.confere?.push([
  'privado',
  'sim',
  'Termine com o aplicativo fechado e apenas a permissão temporária para o som.',
])

const mural: Missao = {
  nome: 'Manual da corrida',
  apps: 'Texto',
  oficina: 'mural',
  demonstracao:
    'Minha página mostra a meta da corrida. Se eu mudar a meta, preciso mudar a instrução também. Testo como leitora e verifico a autorização da arte e os créditos antes de publicar.',
  fala: 'Escreva como ganhar a corrida, incluindo quantas estrelas pegar. Use só dados do jogo. Teste o rascunho e publique no mural simulado.',
  dica: 'O leitor precisa descobrir o que pegar e a quantidade. Veja se a frase combina com a meta.',
  passos: [
    [
      'Experimentar como leitor',
      'Texto',
      'Confira a meta e escreva uma instrução sua. Escolha a arte e os créditos. Com o destino Rascunho, use Testar a página.',
      'Use estrelas na sua frase e indique a meta escolhida.',
      'previa',
    ],
    [
      'Publicar a versão',
      'Texto',
      'Confira se pode usar a capa e reconheça a autoria. Troque o destino para Mural fictício da turma e publique.',
      'Se mudar algo na página, teste o rascunho outra vez.',
      'publicado=sim',
    ],
  ],
  faz: [
    'ensaiar 3,1,1,0|Pegue três estrelas para vencer.',
    'ensaiar 3,1,1,1|Pegue três estrelas para vencer.',
  ],
  confere: [
    ['publicado', 'sim', 'Volte à prévia e publique o manual com a arte autorizada e os créditos.'],
  ],
  fim: 'O manual testado acompanha a regra da corrida e reconhece a autoria. Nada foi publicado fora da simulação.',
}
const luz = pesquisar({
  nome: 'De onde veio a medição?',
  fala: 'Procure luz lunar e cite os dois relatórios que trazem medições da base. Compare a sombra com o tempo de iluminação.',
  busca: 'luz lunar',
  certas: ['posto', 'rover'],
  citar: 'Cite as duas equipes que mediram a luz.',
  ondeOlhar: 'Leia como os dados foram obtidos.',
  falta: 'Confira as medições de duas fontes independentes.',
  porque: { blog: 'É uma opinião sem registro do sensor.' },
  paginas: (
    [
      [
        'posto',
        'Boletim da base',
        'Posto Norte',
        'Série A. Três horas de luz direta e uma de sombra.',
        'Sensor no telhado',
      ],
      [
        'rover',
        'Relatório móvel',
        'Equipe Sul',
        'Série B. Duas horas de luz direta e duas de sombra.',
        'Sensor do veículo',
      ],
      [
        'blog',
        'Um dia perfeito',
        'Clube espacial',
        'Acho que amanhã teremos luz durante o dia inteiro.',
        'Palpite do clube',
      ],
    ] as const
  ).map(([id, titulo, quem, texto, sabe]) =>
    fonte({ id, titulo, quem, quando: 'Dia 8', texto, origem: id, busca: 'luz lunar', sabe }),
  ),
  perguntas: [
    {
      texto: 'Qual série usar para modelar um local que fica metade do tempo na sombra?',
      opcoes: ['A do posto', 'A do veículo'],
      certa: 1,
      dica: 'Compare o tempo com luz e sem luz em cada relatório.',
    },
  ],
  fim: 'Os sensores descrevem locais diferentes. A fonte da série escolhida faz parte do resultado.',
})
const planilha = tabela({
  nome: 'Energia por período',
  fala: 'Passe os períodos iluminados para a planilha, some a produção e faça um gráfico.',
  titulo: 'Sensor do veículo · duas unidades por hora de luz',
  colunas: ['Período', 'Energia'],
  linhas: [
    ['Luz', 2],
    ['Sombra', 0],
    ['Sombra outra vez', 0],
    ['Luz no final', 2],
  ],
  preencher: true,
  comandos: ['soma', 'grafico'],
  usa: ['soma', 'grafico'],
  perguntas: [
    {
      texto: 'Se uma hora de sombra virar luz, o que muda?',
      opcoes: ['Entra a produção de mais uma hora', 'Nada, pois há quatro períodos'],
      certa: 0,
      dica: 'Compare o valor da luz com o da sombra.',
    },
  ],
  fim: 'O modelo separa a taxa de produção do tempo em que o sensor recebe luz.',
})
const computacao: Record<string, Missao> = {
  '1-3': lab(
    'painel',
    'Um cinco, três usos',
    'Na ficha de Lua cinco, o cinco do nome identifica. Se a carga mudar, o nome continua. Uma pergunta pode devolver texto, quantidade ou uma resposta lógica.',
    'Observe qual campo muda quando a carga aumenta.',
    [
      ['0,5', 'Com carga cinco, descubra qual é o veículo.'],
      ['1,5', 'Sem trocar a carga, veja quanto falta para dez.'],
      ['2,5', 'Com a mesma carga, confira se pode sair.'],
    ],
    'Qual saída serve para decidir a partida?',
    'Uma resposta de sim ou não',
    'O algarismo do nome',
    'O tipo de saída depende da pergunta feita aos dados.',
  ),
  '2-3': lab(
    'trilha',
    'Uma pista diferente',
    'O losango é pedra e o círculo é espaço vazio. Primeiro avanço, depois observo a casa. Antes de rodar, prevejo quantas tentativas darão em vazio.',
    'Conte as pedras alcançadas, inclusive na última posição.',
    [
      ['0,4,0', 'Na primeira pista avance quatro vezes e colete sempre.'],
      ['0,4,1', 'Repita os quatro avanços e colete só nas pedras.'],
      ['1,4,1', 'Leve a mesma regra de quatro avanços à segunda pista.'],
    ],
    'O que funcionou nas duas pistas sem tentar pegar o vazio?',
    'Examinar a casa depois do avanço',
    'Coletar em toda casa',
    'A condição adapta a coleta ao que o percurso apresenta.',
  ),
  '4-3': programar(
    'Regra para qualquer rota',
    'No Fluxograma, uso Adicionar bloco e escolho Multiplicar. Para representar um gasto de dois por trecho, multiplico por menos dois. Com três trechos, são seis a menos. Adiciono outro bloco para somar o saldo inicial de dez. A seta Seguir liga as duas contas. Sobram quatro! Vou testar até uma viagem de zero trechos.',
    'Cada trecho custa três. O saldo inicial é doze. Monte uma regra para obter o saldo a partir da quantidade de trechos.',
    'Multiplicar por um número negativo representa uma saída. Depois some o saldo inicial.',
    [0, 1, 2, 4],
    [
      ['multiplicar', -3, 2, 0],
      ['somar', 12, 0, 0],
    ],
    [12, 9, 6, 0],
    'O gasto por trecho é constante. Com zero trechos, o saldo inicial fica inteiro.',
  ),
  '5-3': programar(
    'Só quem precisa de carga',
    'No fluxograma de cura, quero aumentar em quatro a vida de quem tem menos de quatro pontos. Adiciono o teste Menor que e o bloco Somar. Ligo o Sim ao segundo bloco. A seta do Não vai direto ao fim. Testo com três e com quatro. Só a primeira ficha muda.',
    'Para cada ficha com carga abaixo de três, some dois. Nas demais, preserve a carga. Programe a regra com uma decisão.',
    'Adicione o teste Menor que e um bloco Somar. Verifique as setas.',
    [1, 4, 2, 3],
    [
      ['menor', 3, 2, 0],
      ['somar', 2, 0, 0],
    ],
    [3, 4, 4, 3],
    'As fichas acima do limite e no limite mantiveram a carga.',
  ),
  '7-3': lab(
    'rotas',
    'Outro caminho para a mensagem',
    'Da origem ao destino há duas estações possíveis. Antes de transmitir, confira se os dois trechos do caminho estão disponíveis.',
    'A linha tracejada está interrompida.',
    [
      ['0,0', 'Envie de A para D por B com todas as ligações.'],
      ['1,0', 'Experimente passar por C sem falha.'],
      ['0,1', 'Interrompa B até D e tente passar por B.'],
      ['1,1', 'Com a mesma falha, tente passar por C.'],
    ],
    'Por que ainda é possível entregar?',
    'Existe um caminho que evita o trecho interrompido',
    'A mensagem atravessa qualquer ligação interrompida',
    'Uma rota alternativa mantém a comunicação entre as estações.',
  ),
  '3-3': programar(
    'O limite também conta',
    'No Fluxograma, o losango faz uma pergunta e os retângulos mudam o valor. Escolho a entrada três e clico em Um passo. A seta do não acendeu! Se a regra pede pelo menos três, o três também precisa entrar. Clico no losango e, no campo Número, troco três por dois. Para pontos inteiros, ser maior que dois é o mesmo que ter pelo menos três. Depois uso Rodar e testo antes, no limite e depois dele.',
    'Corrija o contador. A partir de cinco pontos devolva 1. Abaixo de cinco devolva 0. O programa inicial erra no limite.',
    'Confira o caso de cinco. O teste Maior que precisa incluir o primeiro número que vence.',
    [4, 5, 6],
    [
      ['maior', 4, 2, 3],
      ['definir', 1, 0, 0],
      ['definir', 0, 0, 0],
    ],
    [0, 1, 1],
    'Os três testes incluem a fronteira onde o programa falhava.',
    [
      ['maior', 5, 2, 3],
      ['definir', 1, 0, 0],
      ['definir', 0, 0, 0],
    ],
  ),
  '6-3': programar(
    'Uma rotina para a frota',
    'Uma rotina recebe um valor e devolve outro. Em Adicionar bloco, escolho Multiplicar por três. Adiciono a operação de somar um e confiro se a seta Seguir leva a ela. Na última, escolho Fim. Agora acompanho com Um passo. Entrou dois, virou seis e saiu sete.',
    'Monte uma rotina que dobre a carga e acrescente três unidades de reserva. Teste as entradas de três veículos da frota.',
    'Adicione uma operação para a carga e outra para a reserva. Confira para onde aponta Seguir.',
    [1, 4, 9],
    [
      ['multiplicar', 2, 2, 0],
      ['somar', 3, 0, 0],
    ],
    [5, 11, 21],
    'A mesma rotina atende veículos com cargas diferentes.',
  ),
  '8-3': lab(
    'rede',
    'Chegou fora de ordem',
    'Uma mensagem pode chegar em pedaços. Cada pacote traz sua posição para o destino descobrir qual falta e qual veio duas vezes.',
    'A mensagem completa deve formar AU, RO, RA.',
    [
      ['1,0', 'Deixe faltar um pacote e leia por ordem de chegada.'],
      ['1,1', 'Com a mesma falha, numere os pacotes e peça o que falta.'],
      ['2,1', 'Mantenha a numeração e simule uma cópia repetida.'],
    ],
    'O que permite corrigir os dois problemas?',
    'Identificar a posição de cada pacote',
    'Aceitar tudo que chegar na ordem de chegada',
    'A posição permite pedir o ausente e descartar a duplicata.',
  ),
  '9-3': {
    nome: 'Rota aprovada na nuvem',
    apps: 'Arquivos, Lixeira',
    demonstracao:
      'Antes de editar, comparo autor e data. Copiar e colar deixa o original onde está. Dou um nome à cópia e abro de novo para conferir o conteúdo.',
    fala: 'Recupere a rota de Helena do dia 8. Cole uma cópia em Este PC, renomeie para Ensaio e abra a cópia. Preserve o original na Nuvem.',
    dica: 'O nome final pode enganar. Compare os detalhes dos arquivos.',
    arquivos: [
      {
        id: 'velha',
        folder: 'nuvem',
        kind: 'texto',
        name: 'Rota final',
        info: { who: 'Júlio', when: 'Dia 7' },
        body: 'Rascunho pelo vale.',
      },
      {
        id: 'rota',
        folder: 'nuvem',
        kind: 'texto',
        name: 'Rota do posto',
        info: { who: 'Helena', when: 'Dia 8' },
        body: 'Caminho aprovado pela ponte.',
      },
      {
        id: 'mapa',
        folder: 'lixo',
        from: 'pc',
        kind: 'texto',
        name: 'Legenda',
        body: 'Ponte em azul.',
      },
    ],
    passos: [
      [
        'Recuperar a legenda',
        'Lixeira',
        'Restaure a Legenda da Lixeira.',
        'Procure o arquivo que explica o mapa.',
        'restaurou',
      ],
      [
        'Copiar a rota',
        'Arquivos',
        'Na Nuvem, copie a rota de Helena do dia 8 e cole em Este PC.',
        'Compare autor e dia. Copiar mantém a versão na Nuvem.',
        'em:rota:pc',
      ],
      [
        'Conferir a cópia',
        'Arquivos',
        'Em Este PC, renomeie a cópia para Ensaio e abra o arquivo.',
        'Confirme o nome antes de abrir a cópia.',
        'revisao:rota',
      ],
    ],
    faz: ['restaurar mapa', 'copiar rota', 'colar pc', 'renomear:novo-1 Ensaio', 'abrir novo-1'],
    confere: [
      ['em:mapa:pc', 'sim', 'Restaure a legenda em Este PC.'],
      ['revisao:rota', 'Ensaio', 'Reabra a cópia com o nome Ensaio e preserve o arquivo da Nuvem.'],
      ['nome:rota', 'Rota do posto', 'Mantenha o nome original da rota na Nuvem.'],
    ],
    fim: 'O original segue disponível. A cópia aberta em Este PC está pronta para os testes.',
  },
  '10-3': gravador,
  '11-3': lab(
    'conversa',
    'Uma resposta sem exposição',
    'Uma piada machucou alguém no grupo. Posso acolher em particular e usar o canal de denúncia da plataforma sem espalhar a imagem.',
    'Pense em quem volta a ver a foto a cada envio.',
    [
      ['1,0', 'Na conversa fictícia, acolha em particular. Simule o efeito de repostar a imagem.'],
      ['1,1', 'Mantenha o acolhimento e denuncie sem expor.'],
    ],
    'O que protege a pessoa e permite investigar?',
    'Acolher e comunicar à moderação',
    'Repetir a imagem com um pedido de desculpas',
    'O apoio chega à pessoa e o alerta chega à moderação sem ampliar a exposição.',
  ),
  '12-3': lab(
    'aparelho',
    'Mais tempo de uso',
    'Compare o mesmo tempo de uso. Um aparelho novo dura quatro anos no cenário. Trocar só a bateria mantém a carcaça e a tela.',
    'Observe quais peças vão para reciclagem.',
    [
      ['0,4', 'Teste a compra de outro aparelho para quatro anos de uso.'],
      ['1,4', 'Compare com a troca da bateria nesses mesmos quatro anos.'],
    ],
    'Qual alternativa preserva tela e carcaça?',
    'Trocar a bateria quando é seguro consertar',
    'Substituir o aparelho inteiro',
    'Compare o material descartado e o tempo de uso, além da quantidade de peças.',
  ),
  '13-3': {
    ...luz,
    demonstracao:
      'Uma previsão é diferente de uma medição. No navegador da missão, procuro a origem dos dados e confiro como cada equipe mediu a luz antes de citar.',
  },
  '13-4': {
    ...planilha,
    demonstracao:
      'Uma hora iluminada produz duas unidades. Se o sensor passar a hora seguinte na sombra, registro zero nessa linha. A soma e o gráfico contam a mesma história.',
  },
  '14-3': lab(
    'corrida',
    'A corrida que chega ao fim',
    'Uma pista pode acabar antes da vitória. Compare a quantidade de estrelas disponíveis com a meta e guarde a regra para quem vai jogar.',
    'A estrela vale um e a rocha vale zero.',
    [
      ['3,0', 'Escolha meta de três estrelas e o primeiro percurso.'],
      ['3,1', 'Mantenha a meta e experimente o segundo percurso.'],
    ],
    'Por que a segunda corrida pode terminar?',
    'Há estrelas suficientes para a meta',
    'A rocha também começou a pontuar',
    'A meta fica disponível para o manual nesta aba. Você também pode testar uma versão com duas estrelas.',
  ),
  '15-3': mural,
}
export const INVENTOR = {
  computacao,
  'educacao-financeira': financas,
  'matematica-olimpica': matematica,
}
