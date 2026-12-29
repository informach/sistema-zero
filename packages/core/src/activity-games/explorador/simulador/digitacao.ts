import type { AgeBand } from '../../../age-bands/vocabulary'
export type TreinoDeDigitacao = {
  name: string
  skill: string
  icon:
    | 'BookOpen'
    | 'Briefcase'
    | 'Cherry'
    | 'CodeXml'
    | 'Flower2'
    | 'Keyboard'
    | 'Mail'
    | 'NotebookPen'
    | 'Rocket'
    | 'Sprout'
    | 'Telescope'
    | 'Trophy'
  lines: readonly [string, string, string]
}
const criar = (
  name: string,
  skill: string,
  icon: TreinoDeDigitacao['icon'],
  ...lines: TreinoDeDigitacao['lines']
): TreinoDeDigitacao => ({ name, skill, icon, lines })
/** As três rodadas de cada etapa usam o mesmo teclado e conteúdos próprios da faixa. */
export const treinos: Record<
  AgeBand,
  readonly [TreinoDeDigitacao, TreinoDeDigitacao, TreinoDeDigitacao, TreinoDeDigitacao]
> = {
  faisca: [
    criar('Ache a letra', 'Toque na letra igual.', 'Keyboard', 'a', 'e', 'o'),
    criar('Um de cada vez', 'Encontre os números.', 'Sprout', '1', '2', '3'),
    criar('Em dupla', 'Siga a luz.', 'Flower2', 'ai', 'eu', 'oi'),
    criar('O eco do Zappy', 'Repita a sequência.', 'Trophy', 'aa', 'oio', '123'),
  ],
  explorador: [
    criar('Na praça', 'Encontre as letras.', 'Sprout', 'sol', 'lua', 'flor'),
    criar('Uma pausa', 'Separe as palavras.', 'Flower2', 'a bola', 'o lago', 'um barco'),
    criar('Um passeio', 'Encontre o Ç e os acentos.', 'BookOpen', 'praça', 'balão', 'o pé de caju'),
    criar('Meu recado', 'Escreva um convite.', 'Trophy', 'oi', 'vamos brincar', 'na praça'),
  ],
  construtor: [
    criar(
      'A horta do Zappy',
      'Letras e espaços',
      'Sprout',
      'fui ver a horta',
      'a muda de tomate',
      'o sol aquece a terra',
    ),
    criar(
      'Flores no jardim',
      'Maiúsculas e pontuação',
      'Flower2',
      'A flor abriu.',
      'O jardim tem cor!',
      'Vamos plantar mais?',
    ),
    criar(
      'Hora da colheita',
      'Acentos, números e cedilha',
      'Cherry',
      'O pé de maçã',
      'A alface está viçosa.',
      'Colhi 3 limões!',
    ),
    criar(
      'O bilhete da feira',
      'Escreva um bilhete em três partes',
      'Trophy',
      'Olá, turma!',
      'A feira será às 10h.',
      'Até amanhã, Zappy!',
    ),
  ],
  inventor: [
    criar(
      'No laboratório',
      'Alterne as mãos.',
      'Telescope',
      'luz e sombra',
      'duas amostras',
      'teste de cores',
    ),
    criar(
      'Diário de bordo',
      'Registre observações.',
      'NotebookPen',
      'Dia 2, céu azul.',
      'A água está fria.',
      'Qual é a cor?',
    ),
    criar(
      'Primeiro código',
      'Use símbolos e números.',
      'CodeXml',
      'luz = 3',
      'pontos = luz + 1',
      'print(pontos)',
    ),
    criar(
      'Relato da missão',
      'Conte o que mudou.',
      'Trophy',
      'Missão Lua',
      'Foram 3 testes.',
      'A luz mudou de cor!',
    ),
  ],
  arquiteto: [
    criar(
      'Planta da escola',
      'Alterne letras e números.',
      'NotebookPen',
      'Projeto A',
      'Sala 12, bloco 3',
      'Área de leitura',
    ),
    criar(
      'Medidas da sala',
      'Digite expressões.',
      'Keyboard',
      'lado = 5',
      'altura = 3',
      'area = lado * altura',
    ),
    criar(
      'Programa de teste',
      'Combine sinais e palavras.',
      'CodeXml',
      'total = 15',
      'if total > 10:',
      'print("Pronto")',
    ),
    criar(
      'Nota técnica',
      'Documente o projeto.',
      'Trophy',
      'Versão 1.2',
      'Área: 15 metros',
      'Revisão concluída.',
    ),
  ],
  visionario: [
    criar(
      'Equipe da feira',
      'Escreva com fluência.',
      'Rocket',
      'Pauta da equipe',
      'O evento será às 9h.',
      'Quem vai apresentar?',
    ),
    criar(
      'Orçamento',
      'Registre valores e taxas.',
      'Briefcase',
      'Itens: 25',
      'Custo: R$ 120,50',
      'Desconto de 15%',
    ),
    criar(
      'Análise de dados',
      'Use operadores e funções.',
      'CodeXml',
      'valor = 120.50',
      'taxa = 0.15',
      'print(valor * taxa)',
    ),
    criar(
      'Resumo do evento',
      'Prepare a divulgação.',
      'Trophy',
      'Feira de tecnologia',
      'Sábado, às 9h30.',
      'Inscrições até 5/8.',
    ),
  ],
  realizador: [
    criar(
      'Rotina de trabalho',
      'Pratique palavras e espaços.',
      'Briefcase',
      'agenda',
      'lista de compras',
      'pedido recebido',
    ),
    criar(
      'Atendimento',
      'Escreva mensagens curtas.',
      'Mail',
      'Bom dia!',
      'Qual é o endereço?',
      'Envio até amanhã.',
    ),
    criar(
      'Controle de pedidos',
      'Digite datas, códigos e valores.',
      'NotebookPen',
      'Pedido: 348',
      'Prazo: 12/05',
      'Total: R$ 345,90',
    ),
    criar(
      'Confirmação de visita',
      'Confirme os dados por escrito.',
      'Trophy',
      'Olá, Ana!',
      'Visita dia 7 às 14h.',
      'Pode confirmar?',
    ),
  ],
}

/** A frase da rodada: a que a atividade escreveu ou a do treino da faixa. */
export const fraseDaDigitacao = (
  faixa: AgeBand,
  { level, round, phrase }: { level: number; round: number; phrase?: string },
) => phrase ?? treinos[faixa][level - 1]?.lines[round - 1]
