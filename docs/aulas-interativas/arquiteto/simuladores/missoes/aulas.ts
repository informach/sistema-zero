import {
  investigar as lab,
  programar,
} from '../../../../aulas-interativas-tecnico/computador/experiencias'
import type { Missao } from '../../../../aulas-interativas-tecnico/computador/missao'
import { fonte, pesquisar } from '../../../../aulas-interativas-tecnico/computador/moldes'
import { financas } from './aulas-financas'
import { matematica } from './aulas-matematica'
import { algoritmos, dinheiro, investigacoes } from './investigacoes'
import { redacoes } from './redacao'

const aviso = pesquisar({
  nome: 'Qual entrada está aberta?',
  fala: 'Pesquise entrada da feira. Cite as duas fontes que confirmam a mudança para hoje e confira o horário.',
  busca: 'entrada da feira',
  certas: ['equipe', 'predio'],
  citar: 'Cite os dois comunicados válidos para hoje, dia 18.',
  ondeOlhar: 'Compare dia, autoria e horário de cada aviso.',
  falta: 'Confira se a notícia vale para o dia 18 em duas fontes diferentes.',
  porque: { fila: 'A publicação descreve o dia anterior.' },
  paginas: (
    [
      [
        'fila',
        'Fila no portão norte',
        'Boletim estudantil',
        'Dia 17',
        'Hoje o acesso é pelo portão norte, das 8 às 17 horas.',
        'Relato de ontem',
      ],
      [
        'equipe',
        'Alteração de acesso',
        'Organização da feira',
        'Dia 18',
        'Durante a obra de hoje, entre pelo portão sul das 9 às 16 horas.',
        'Comunicado do evento',
      ],
      [
        'predio',
        'Obras na entrada',
        'Administração do prédio',
        'Dia 18',
        'Norte fechado para manutenção. Portão sul aberto hoje das 9 às 16 horas.',
        'Registro de manutenção',
      ],
    ] as const
  ).map(([id, titulo, quem, quando, texto, sabe]) =>
    fonte({ id, titulo, quem, quando, texto, origem: id, busca: 'entrada da feira', sabe }),
  ),
  perguntas: [
    {
      texto: 'Que correção publicar para quem vai agora, no dia 18?',
      opcoes: ['Portão norte, das oito às dezessete', 'Portão sul, das nove às dezesseis'],
      certa: 1,
      dica: 'Leia os dois avisos do mesmo dia.',
    },
  ],
  fim: 'O relato anterior podia estar certo quando saiu. Para corrigir o mural, inclua data, acesso, horário e as duas fontes.',
})
const computacao: Record<string, Missao> = {
  '1-3': programar(
    'Reposição automática',
    'Vou testar uma regra no fluxograma. Se o mínimo fosse dois, eu testaria um, dois e três. O valor bem na fronteira revela se a comparação inclui o mínimo.',
    'O posto precisa ter pelo menos cinco kits. Se faltarem kits, ajuste o saldo para cinco. Caso contrário, preserve o saldo. Use uma decisão.',
    'O valor de entrada já é o saldo. Em qual ramo dá para ir direto ao fim?',
    [0, 4, 5, 6, 9],
    [
      ['menor', 5, 2, 0],
      ['definir', 5, 0, 0],
    ],
    [5, 5, 5, 6, 9],
    'Uma condição separa os postos que precisam de reposição. Os que têm sobra mantêm o estoque.',
  ),
  '4-3': lab(
    'rotas',
    'O desvio funciona?',
    'Veja o mapa. Sem interrupção, consigo chegar a D passando por B. Para investigar uma falha, mantenho o destino e mudo uma ligação de cada vez.',
    'Siga os dois trechos de cada rota e confira onde a linha para.',
    [
      ['0,1', 'Passe por B com a ligação de B até D interrompida.'],
      ['1,1', 'Mantenha a interrupção e passe por C.'],
    ],
    'Por que o segundo caminho funciona?',
    'Ele evita o trecho interrompido',
    'A escolha conserta a ligação quebrada',
    'A falha continua em B até D. A rota por C liga a mesma origem ao mesmo destino sem usar esse trecho.',
  ),
  '7-3': lab(
    'rede',
    'Mensagem recebida por inteiro?',
    'Com os pacotes numerados, consigo notar até uma entrega repetida. Vou conferir a posição de cada pedaço antes de anunciar que chegou tudo.',
    'Confira se existe um salto na numeração e como a regra trata esse salto.',
    [
      ['1,0', 'Escolha Falta um pacote e organize por chegada.'],
      ['1,1', 'Mantenha a falha e use Numerar e pedir o que falta.'],
    ],
    'O que permite completar a mensagem?',
    'Identificar a lacuna e pedir o pacote ausente',
    'Juntar na ordem de chegada',
    'A numeração revela a posição ausente. A recuperação depende também de receber a parte pedida.',
  ),
  '10-3': lab(
    'gravador',
    'Permissão sob medida',
    'Vou abrir um gravador fictício com tudo negado. Quero gravar um aviso. Que acesso faz falta de verdade? A gente testa sem dar acesso a dados reais.',
    'Mantenha contatos e localização negados. Confira o que muda ao fechar o aplicativo.',
    [
      ['1,0,0,0', 'No aplicativo aberto, libere apenas o microfone só durante o uso.'],
      ['1,0,0,1', 'Feche o aplicativo simulado sem mudar os acessos.'],
      ['2,0,0,1', 'Ainda fechado, altere o microfone para Sempre.'],
    ],
    'Qual ajuste limita o acesso e ainda deixa gravar com o aplicativo aberto?',
    'Microfone só durante o uso',
    'Microfone sempre disponível',
    'A tarefa exige áudio enquanto você grava. O teste com o aplicativo fechado revela o acesso que sobraria.',
  ),
  '11-3': lab(
    'amostra',
    'Uma maioria fabricada?',
    'Consultei a turma inteira sobre oficinas. Agora imagina que eu ouça só um clube. Vou manter a pergunta e o tipo de gráfico para isolar o efeito da amostra.',
    'Veja qual opção lidera em cada grupo. Compare proporções quando o total de votos mudar.',
    [
      ['1,0,0', 'Pergunte qual oficina preferem no clube de futebol. Use colunas.'],
      ['1,1,0', 'Mantenha a pergunta e as colunas. Ouça uma parte de cada sala.'],
      ['1,2,0', 'Agora consulte todas as salas com a mesma pergunta e as colunas.'],
    ],
    'O resumo do clube representa a preferência mais votada da escola?',
    'A liderança muda quando ouvimos a escola',
    'A escolha do clube vale para toda a escola',
    'No clube lidera teatro. No conjunto das salas lidera robótica. Um gráfico correto pode sustentar uma conclusão ampla demais.',
  ),
  '12-3': {
    ...aviso,
    demonstracao:
      'No navegador da missão, vou abrir uma notícia e procurar quem escreveu e quando. Até uma notícia verdadeira pode virar um aviso errado se a data ficar de fora.',
  },
  '14-3': programar(
    'A fila passou do limite?',
    'Uma regra para a fila precisa de um teste de fronteira. Se a placa diz acima de dez, dez ainda fica de fora. Vou seguir as setas com Um passo.',
    'Exiba a quantidade de pessoas que excede a capacidade de doze. Mostre zero quando todos couberem. Use uma decisão.',
    'Separe a lotação total do excesso. Compare o caso em que a sala está cheia com uma pessoa a mais.',
    [0, 11, 12, 13, 20],
    [
      ['maior', 12, 2, 3],
      ['subtrair', 12, 0, 0],
      ['definir', 0, 0, 0],
    ],
    [0, 0, 0, 1, 8],
    'A regra mede o excesso. Para decidir se a fila melhorou, ainda precisamos acompanhar o tempo de espera.',
  ),
}
computacao['1-3']!.treinoLivre = 'saldo < 5'
computacao['14-3']!.treinoLivre = 'fila > 12'
algoritmos['5-3']!.treinoLivre = 'estado = 1'
financas['3-3']!.treinoLivre = 'custo = 48 * 4'
matematica['12-3']!.treinoLivre = 'escala 1:100'
investigacoes['33-3']!.treinoLivre = '240 g / 80 cm3'
matematica['18-3']!.montagemLivre = 'arquiteto-basico'
export const ARQUITETO = {
  computacao: { ...computacao, ...algoritmos, ...redacoes },
  'educacao-financeira': { ...financas, ...dinheiro },
  'matematica-olimpica': { ...matematica, ...investigacoes },
}
