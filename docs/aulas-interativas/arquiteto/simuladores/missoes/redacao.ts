import { programar } from '../../../../aulas-interativas-tecnico/computador/experiencias'
import type { Missao } from '../../../../aulas-interativas-tecnico/computador/missao'
import { escrever } from '../../../../aulas-interativas-tecnico/computador/moldes'

type Texto = Parameters<typeof escrever>[0]
function redacao(demonstracao: string, m: Texto): Missao {
  const tarefa = escrever(m)
  return {
    ...tarefa,
    demonstracao,
    escrever: { ...tarefa.escrever, sugestoes: m.linhas.map(([, , , s]) => s.trim()) },
  }
}
export const redacoes: Record<string, Missao> = {
  '2-3': programar(
    'A encomenda da feira',
    'Para verificar o pedido da feira, represento cada proposta por um número. A centena informa quantos dias são necessários e os dois últimos algarismos guardam o lucro em reais.',
    'Prazo de até dois dias e lucro de pelo menos setenta e cinco reais. A entrada 180 significa um dia e oitenta reais. Devolva um para aceitar ou zero para recusar.',
    'Os códigos têm três algarismos. Verifique o prazo antes de calcular o resto por cem. Reavalie o caso de atraso.',
    [180, 174, 275, 276, 375],
    [
      ['menor', 300, 2, 5],
      ['resto', 100, 3, 0],
      ['menor', 75, 5, 4],
      ['definir', 1, 0, 0],
      ['definir', 0, 0, 0],
    ],
    [1, 0, 1, 1, 0],
    'O atraso muda a decisão, mesmo com o mesmo lucro.',
  ),
  '9-3': redacao(
    'Vou separar o arquivo no computador, o envio e o que o destinatário pode fazer com a cópia. Uma proteção não substitui as outras.',
    {
      nome: 'Três momentos da proteção',
      titulo: 'Ficha de revisão · arquivo fictício',
      arquivo: 'Proteção',
      fala: 'Registre como proteger uma ficha fictícia ao guardar, enviar e compartilhar. Salve a ficha no computador simulado.',
      linhas: [
        [
          'Ao guardar:',
          'Escolha quem pode abrir o arquivo local.',
          'Pense nas permissões do arquivo.',
          ' Restringir o acesso ao responsável.',
        ],
        [
          'Ao enviar:',
          'Como proteger o trajeto?',
          'Proteja a transmissão.',
          ' Usar um canal protegido.',
        ],
        [
          'Ao receber:',
          'Como evitar envio ao público errado?',
          'Confira o destinatário.',
          ' Conferir destinatário e acesso.',
        ],
      ],
      perguntas: [
        {
          texto: 'Uma transmissão protegida impede a divulgação pelo destinatário?',
          opcoes: ['Sim, protege todas as cópias', 'Não, é preciso limitar o acesso também'],
          certa: 1,
          dica: 'Separe o transporte da permissão para abrir.',
        },
      ],
      fim: 'Cada fase tem um risco próprio.',
    },
  ),
  '12-4': redacao(
    'Depois de cruzar as fontes, vou preservar a notícia antiga e escrever uma correção datada. A prévia permite comparar o alcance da mensagem antes de publicar na feira fictícia.',
    {
      nome: 'A correção do aviso',
      titulo: 'Feira · dia 18 · das 9 às 16 pelo sul',
      arquivo: 'Correção da feira',
      fala: 'O aviso do dia 17 dizia norte. Preserve o original e salve uma correção com dia, horário, acesso e fonte. Observe o alcance da prévia.',
      arquivos: [
        {
          id: 'antigo',
          name: 'Aviso original',
          folder: 'pc',
          kind: 'texto',
          body: 'Dia 17 · portão norte, das 8 às 17 horas.',
        },
      ],
      linhas: [
        [
          'Correção:',
          'Escreva dia, entrada e horário corrigidos.',
          'O aviso da organização vale no dia 18.',
          ' Dia 18, portão sul, das 9 às 16 horas.',
        ],
        [
          'Crédito:',
          'Dê crédito a quem confirmou a informação.',
          'Procure as duas fontes responsáveis.',
          ' Organização da feira e administração do prédio.',
        ],
      ],
      perguntas: [
        {
          texto: 'O erro chegou às duas turmas. Onde corrigir?',
          opcoes: ['Só na conversa de uma equipe', 'No mural visto pelas duas turmas'],
          certa: 1,
          dica: 'Considere todos que viram o aviso original.',
        },
      ],
      fim: 'Uma correção precisa chegar ao público que recebeu a informação incorreta.',
    },
  ),
  '13-3': redacao(
    'Vou retomar a correção da feira. Agora a pergunta é quem consegue receber esse aviso. O crescimento do uso de internet não prova que o acesso chegou a todas as pessoas.',
    {
      nome: 'Oportunidades de acesso',
      titulo: 'IBGE · PNAD Contínua TIC · 2019 a 2024',
      arquivo: 'Plano de acesso',
      fala: 'Entre 2019 e 2024, a proporção de usuários de internet cresceu 18,2 pontos percentuais no Norte e 17,2 no Nordeste. Planeje como divulgar o aviso da feira.',
      linhas: [
        [
          'Evidência:',
          'Qual região teve maior aumento, segundo o IBGE?',
          'Compare aumentos em pontos percentuais, não taxas finais.',
          ' O aumento foi maior no Norte.',
        ],
        [
          'Alternativa:',
          'Planeje um formato para conexão limitada.',
          'Reduza o tráfego sem perder a informação.',
          ' Oferecer o aviso também como texto leve.',
        ],
      ],
      perguntas: [
        {
          texto: 'O maior aumento comprova a maior proporção final?',
          opcoes: ['Sim, basta o aumento', 'Não, faltam os valores de partida'],
          certa: 1,
          dica: 'Compare as bases antes de ordenar percentuais.',
        },
      ],
      fim: 'Uma variação não informa sozinha a cobertura final.',
    },
  ),
  '14-4': redacao(
    'No painel da feira, uma fila menor pode custar mais energia. Vou comparar quem economiza tempo e quem paga pelo equipamento ligado o dia inteiro.',
    {
      nome: 'O custo de reduzir a fila',
      titulo: 'Painel de 100 W · uso diário de 8 h ou 4 h',
      arquivo: 'Plano do painel',
      fala: 'O painel da feira consome cem watts. Compare oito horas ligado com quatro horas no pico. Registre quem ganha e uma limitação do plano.',
      linhas: [
        [
          'Benefício:',
          'Quem se beneficia da mudança?',
          'Pense em quem enfrenta a fila.',
          ' O público do horário de pico.',
        ],
        [
          'Impacto:',
          'Compare o consumo de energia.',
          'Potência vezes horas dá energia em watts-hora.',
          ' No pico, o consumo cai pela metade.',
        ],
        [
          'Revisão:',
          'Quem ainda precisa de orientação?',
          'Pense em quem chega fora do pico.',
          ' Usar aviso estático nos outros horários.',
        ],
      ],
      perguntas: [
        {
          texto: 'Ao reduzir à metade o tempo com a mesma potência, o que acontece?',
          opcoes: ['O consumo dobra', 'O consumo cai à metade'],
          certa: 1,
          dica: 'Compare os tempos de uso.',
        },
      ],
      fim: 'Uma decisão pode reduzir custos e exigir outro canal para manter o atendimento.',
    },
  ),
}
