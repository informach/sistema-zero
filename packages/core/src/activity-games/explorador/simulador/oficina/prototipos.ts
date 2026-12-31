import { entregar, escolher, juntar, ordenar, type Tarefa } from './tarefas'

/** Relato, necessidade, dado observável, teste, distração e limite do teste. */
type Caso = [string, string, string, string, string, string]
const aulas: Caso[] = [
  [
    'As chaves riscam o celular. Quero outra mochila.',
    'Separar os objetos',
    'Riscos na tela',
    'Testar uma divisória',
    'Trocar a cor',
    'A divisória pode deixar as chaves escapar.',
  ],
  [
    'Perco o aviso quando estou de costas.',
    'Perceber o aviso sem olhar',
    'Avisos perdidos',
    'Experimentar uma vibração',
    'Aumentar o desenho',
    'O alerta pode ser fraco demais.',
  ],
  [
    'A caixa fecha bem, mas o lanche chega amassado.',
    'Proteger o lanche',
    'Lanches intactos',
    'Simular o transporte',
    'Trocar a etiqueta',
    'A caixa pode se mover no trajeto.',
  ],
  [
    'O caminho rápido tem degraus e uso um carrinho.',
    'Passar sem degraus',
    'Trechos bloqueados',
    'Testar a rota com rodas',
    'Pintar os degraus',
    'Uma passagem pode ser estreita.',
  ],
  [
    'Se falto, ninguém sabe se já reguei a horta.',
    'Mostrar a última rega',
    'Regas repetidas',
    'Testar um marcador de data',
    'Comprar mais vasos',
    'Alguém pode esquecer de atualizar.',
  ],
  [
    'Abro o jogo, mas não sei como voltar.',
    'Encontrar a saída',
    'Toques até voltar',
    'Observar uma tentativa de saída',
    'Contar os acessos',
    'Um acesso não prova que a saída foi encontrada.',
  ],
  [
    'O único horário do clube coincide com a escola.',
    'Oferecer outro horário',
    'Participações por turno',
    'Abrir um segundo turno',
    'Aumentar o cartaz',
    'Uma inscrição não garante presença.',
  ],
  [
    'A roda trava, mas o restante do carrinho funciona.',
    'Recuperar o movimento',
    'Voltas sem travar',
    'Testar outro eixo no modelo',
    'Trocar a pintura',
    'O problema também pode estar na roda.',
  ],
  [
    'Vejo vagas no bicicletário, mas meu guidão não cabe.',
    'Garantir espaço real',
    'Vagas utilizáveis',
    'Simular dois guidões lado a lado',
    'Numerar as vagas',
    'Contar suportes pode superestimar o espaço.',
  ],
]
const mapa: Caso[] = [
  [
    'O fundo da mala esconde os cabos curtos.',
    'Localizar cabos',
    'Tempo de busca',
    'Testar bolsos transparentes',
    'Aumentar a mala',
    'Objetos podem tampar a visão.',
  ],
  [
    'No pátio barulhento não ouço a chamada.',
    'Receber um aviso visual',
    'Chamadas percebidas',
    'Testar um painel luminoso',
    'Trocar a música',
    'O reflexo pode atrapalhar a leitura.',
  ],
  [
    'As sementes se misturam no estojo.',
    'Manter os tipos separados',
    'Sementes misturadas',
    'Testar uma divisória',
    'Usar uma tampa maior',
    'As sementes podem passar por baixo.',
  ],
  [
    'Não distingo os dois caminhos só pela cor.',
    'Reconhecer sem cor',
    'Erros de direção',
    'Testar símbolos em cinza',
    'Usar mais cores',
    'Dois símbolos podem parecer iguais.',
  ],
  [
    'Dois grupos reservam a mesma mesa.',
    'Ver horários ocupados',
    'Conflitos de reserva',
    'Simular uma agenda comum',
    'Trocar as cadeiras',
    'Duas reservas podem chegar juntas.',
  ],
  [
    'Sempre erro o último passo do cadastro.',
    'Concluir o cadastro',
    'Cadastros completos',
    'Observar o último passo',
    'Contar visitas',
    'Abrir o formulário não prova conclusão.',
  ],
  [
    'Há vagas, mas o formulário exige celular.',
    'Permitir inscrição sem celular',
    'Inscrições sem celular',
    'Testar a opção pelo computador',
    'Criar mais vagas',
    'O código ainda pode chegar só por SMS.',
  ],
  [
    'A tampa solta deixa a tinta secar.',
    'Vedar o pote',
    'Potes que permanecem fechados',
    'Simular uma nova trava',
    'Trocar o rótulo',
    'A trava pode abrir no transporte.',
  ],
  [
    'O cadeado não alcança o suporte.',
    'Prender a bicicleta',
    'Bicicletas presas',
    'Testar outra altura',
    'Pintar o chão',
    'O comprimento dos cadeados varia.',
  ],
  [
    'A senha aparece só por um segundo.',
    'Dar tempo para ler',
    'Senhas perdidas',
    'Testar uma lista das últimas senhas',
    'Mudar a marca',
    'A lista pode sumir antes da leitura.',
  ],
]
export function prototipos(n: number, r: number, b: boolean): Tarefa {
  const [relato, objetivo, dado, teste, desvio, risco] = (b ? mapa : aulas)[n - 1]!
  const giro = (n + Number(b)) % 3
  const opcoes = [objetivo, teste, dado]
  const soltar = () =>
    entregar(
      'Associe a necessidade, o teste e a medida.',
      relato,
      opcoes,
      ['Teste', 'Medida', 'Necessidade'],
      [1, 2, 0],
      'Separe o que a pessoa precisa da ação e do que será observado.',
      'Assim é possível comparar o antes e o depois.',
    )
  const testar = () =>
    ordenar(
      'Organize o experimento.',
      relato,
      ['Medir antes', teste, 'Medir novamente'],
      giro,
      'Para comparar, registre primeiro como está hoje.',
      'O teste fica entre duas observações comparáveis.',
    )
  const comparar = () =>
    juntar(
      'Selecione um teste e uma medida útil.',
      relato,
      [desvio, dado, 'Quantidade de elogios', teste],
      [3, 1],
      'Escolha uma ação e algo que possa ser observado.',
      'Agora há uma forma de verificar a mudança.',
    )
  const revisar = () =>
    escolher(
      'Que limite do teste precisa ser investigado?',
      relato + ' Proposta: ' + teste.toLowerCase() + '.',
      ['O nome ainda não foi definido.', risco, 'Falta escolher uma marca.'],
      1,
      'Imagine a pessoa tentando usar a proposta.',
      'O próximo teste precisa verificar esse risco.',
    )
  const acao = () =>
    escolher(
      'O que testar primeiro?',
      relato,
      giro === 1
        ? [teste, desvio, 'Divulgar sem testar']
        : [desvio, 'Perguntar se gostaram da cor', teste],
      giro === 1 ? 0 : 2,
      'Escolha algo que afete diretamente a dificuldade.',
      dado + ' é um sinal para acompanhar.',
    )
  if (n === 10) return r === 0 ? soltar() : revisar()
  return [
    [acao, soltar],
    [soltar, testar],
    [testar, revisar],
    [acao, comparar],
    [comparar, soltar],
    [revisar, testar],
    [comparar, revisar],
    [testar, acao],
    [soltar, comparar],
  ][n - 1]![r]!()
}
