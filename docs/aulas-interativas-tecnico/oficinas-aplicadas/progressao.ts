import type { Faixa } from '../computador/missao'

type Eixo = [codigo: string, evidencia: string, apoio: string]
type Percurso = Record<Faixa, [Eixo, Eixo, Eixo]>

// Códigos da área de letramento digital ou de competência empreendedora, sem equivalência automática com séries brasileiras.
export const escrita: Percurso = {
  faisca: [
    [
      'HwK2',
      'Reconhece o mesmo desenho na tecla e na tela.',
      'Aponte a forma que se repete e deixe a luz guiar o toque.',
    ],
    [
      'HwK2',
      'Segue a ordem de algarismos sem contar por velocidade.',
      'Marque um lugar de cada vez, sem ler uma palavra para começar.',
    ],
    [
      'HwK2',
      'Retoma uma tecla e distingue repetição de troca.',
      'Mostre a dupla com duas batidas e deixe a criança repetir no próprio tempo.',
    ],
  ],
  explorador: [
    [
      'HwK3',
      'Encontra uma letra em outra fileira e retoma a base.',
      'Indique o risquinho de F ou J e a mão em destaque.',
    ],
    [
      'HwK4',
      'Mantém palavras separadas por um espaço.',
      'Use o dedo para acompanhar os vãos no modelo.',
    ],
    [
      'HwK5',
      'Distingue Ç de uma letra que precisa de acento.',
      'Mostre o sinal em espera e a vogal que completa o gesto.',
    ],
  ],
  construtor: [
    [
      'HwK4',
      'Agrupa letras e preserva as fronteiras das palavras.',
      'Divida a leitura em palavras e retome do último acerto.',
    ],
    [
      'HwK5',
      'Controla maiúscula, sinal e término da frase.',
      'Mostre a mudança do teclado enquanto Shift está ativo.',
    ],
    [
      'HwK5',
      'Relê a quantidade, a unidade e o aviso como grupos.',
      'Isole a parte numérica antes de reler o conjunto.',
    ],
  ],
  inventor: [
    [
      '3.1',
      'Mantém a identidade de uma peça ao copiar letras e números.',
      'Compare por posição, inclusive os zeros.',
    ],
    [
      '3.1',
      'Preserva a relação entre valor, escala e unidade.',
      'Separe o rótulo da leitura e reconstrua os dois.',
    ],
    [
      '3.1',
      'Distingue o sinal da condição e fecha os pares de símbolos.',
      'Teste o valor do limite antes de passar à próxima leitura.',
    ],
  ],
  arquiteto: [
    [
      '3.1',
      'Registra uma grandeza com escala e unidade verificáveis.',
      'Faça uma conversão de controle antes da revisão.',
    ],
    [
      '3.1',
      'Reconhece como o agrupamento altera o cálculo digitado.',
      'Compare a expressão com a mesma linha sem um par de sinais.',
    ],
    [
      '3.1',
      'Separa textos literais, nomes e operadores de comparação.',
      'Compare o caractere exato e o significado que muda.',
    ],
  ],
  visionario: [
    [
      '3.1',
      'Evita ambiguidades de data, hora e título.',
      'Releia como alguém que só tem acesso ao aviso final.',
    ],
    [
      '3.1',
      'Diferencia valor monetário, percentual e expressão de cálculo.',
      'Mostre o valor por extenso e confronte as casas decimais.',
    ],
    [
      '3.1',
      'Confere rótulos e números antes de comunicar resultados.',
      'Compare o total com as partes, procurando inversões.',
    ],
  ],
  realizador: [
    [
      '3.1',
      'Registra referências sem perder zeros ou separadores.',
      'Use códigos de teste e permita pausas entre os campos.',
    ],
    [
      '3.1',
      'Confere datas e valores sem depender de memória.',
      'Trabalhe por campos e compare com a referência na tela.',
    ],
    [
      '3.1',
      'Redige uma confirmação ou pergunta com destinatário claro.',
      'Confira propósito, endereço fictício e pontuação em passagens separadas.',
    ],
  ],
}
export const iniciativa: Percurso = {
  faisca: [
    [
      '1.1',
      'Reconhece o pedido de outra pessoa por imagens.',
      'Ligue uma figura do pedido ao produto correspondente.',
    ],
    [
      '2.3',
      'Distribui uma peça para cada lugar sem perder a variedade.',
      'Mostre quais lugares já foram ocupados.',
    ],
    [
      '3.5',
      'Corrige o pedido preservando o que estava certo.',
      'Realce apenas uma diferença. Dê tempo para a troca.',
    ],
  ],
  explorador: [
    [
      '1.1',
      'Combina preferência com uma quantidade de moedas.',
      'Compare primeiro os tipos, depois a quantia.',
    ],
    [
      '2.3',
      'Reserva recursos para itens necessários e respeita exclusões.',
      'Separe mentalmente os lugares que ainda precisam ser preenchidos.',
    ],
    [
      '3.2',
      'Recalcula a troca e diferencia limite de total exato.',
      'Reconte a partir do valor que ficou depois de retirar uma peça.',
    ],
  ],
  construtor: [
    [
      '3.3',
      'Compara a procura prevista com o lote preparado.',
      'Mostre em que ponto se esgotam copos ou clientes.',
    ],
    [
      '2.4',
      'Distingue o custo do que produziu do valor que vendeu.',
      'Separe saída para preparo de entrada por venda.',
    ],
    [
      '3.5',
      'Revê o preço após observar sobras e resultado.',
      'Altere só uma condição antes de comparar os planos.',
    ],
  ],
  inventor: [
    [
      '1.1',
      'Reconhece a necessidade por trás de uma solicitação.',
      'Aponte a fala que indica o obstáculo de uso.',
    ],
    [
      '1.5',
      'Compara propostas por acesso e possibilidade de participação.',
      'Percorra o uso completo a partir da perspectiva afetada.',
    ],
    [
      '1.2',
      'Combina componentes para dar continuidade à solução.',
      'Procure um segundo uso ou ajuste mantendo o requisito central.',
    ],
  ],
  arquiteto: [
    [
      '3.2',
      'Confronta tamanho do lote com capacidade por período.',
      'Torne visível a parte que exige um dia adicional.',
    ],
    [
      '2.3',
      'Coordena suprimento, diárias e ritmo da equipe.',
      'Conte a espera pelo material antes dos dias de produção.',
    ],
    [
      '2.4',
      'Rejeita propostas fora do prazo ou do ganho mínimo.',
      'Compare os limites em separado e procure a interseção.',
    ],
  ],
  visionario: [
    [
      '3.3',
      'Separa estimativa de demanda de atendimento possível.',
      'Compare dois preços na mesma curva.',
    ],
    [
      '2.4',
      'Avalia o custo incremental de divulgar.',
      'Compare com uma versão sem divulgação usando o mesmo lote.',
    ],
    [
      '1.5',
      'Distingue volume atendido de impacto comprovado.',
      'Verifique caixa e sobras e identifique o dado ambiental ausente.',
    ],
  ],
  realizador: [
    [
      '1.4',
      'Avalia a viabilidade da proposta sob limites de preço.',
      'Separe valor para o cliente do custo para quem entrega.',
    ],
    [
      '2.4',
      'Testa se o caixa cobre a execução antes da quitação.',
      'Localize cada desembolso e o sinal na linha do tempo.',
    ],
    [
      '3.2',
      'Negocia uma condição de entrega que respeite caixa e resultado.',
      'Explicite a condição que precisa mudar antes de assumir o compromisso.',
    ],
  ],
}
export function referencias(area: 'digitacao' | 'empreendedorismo', f: Faixa, nivel: number) {
  const matriz = area === 'digitacao' ? escrita : iniciativa
  const eixos = nivel === 3 ? matriz[f] : [matriz[f][nivel]!]
  return [...new Set(eixos.map(([codigo]) => codigo))].map((code) => {
    const [framework, sourceDocument] =
      area === 'empreendedorismo'
        ? [
            'EntreComp',
            'https://joint-research-centre.ec.europa.eu/document/download/bb290206-644e-4d0d-b6be-bb9fff85cef1_en?filename=EntreComp.pdf',
          ]
        : code.startsWith('HwK')
          ? ['ACARA', 'https://v8.australiancurriculum.edu.au/media/7628/keyboarding-sequence.pdf']
          : [
              'DigComp-2.2',
              'https://publications.jrc.ec.europa.eu/repository/bitstream/JRC128415/JRC128415_01.pdf',
            ]
    return { framework, code, sourceDocument, practice: 'playing' as const }
  })
}
