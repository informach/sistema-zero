import type { ExtensionExample } from '#extensions'
import { normalizeSZIR, SZIRV2Schema } from '../../ir'
import { parseJS } from '../../parsers/js'
import covers from './covers.generated.json' with { type: 'json' }

/**
 * Exemplos da vitrine do Jogo de Treino: um por jeito de montar (conta, padrão, decisão, caminho
 * e história). A IR sai do parser real a partir do código abaixo, como a Ponte faria; o teste
 * `__tests__/examples.test.ts` garante que cada um lê sem código avançado e volta igual.
 */
const EXAMPLE_SOURCES: readonly {
  name: string
  description: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  concepts: readonly string[]
  source: string
}[] = [
  {
    name: 'Grupos iguais',
    description:
      'Cestas com a mesma quantidade de maçãs. A regra diz que a resposta certa é grupos vezes itens. Mude os números sorteados ou troque a conta e veja o que acontece.',
    difficulty: 'beginner',
    concepts: ['multiplicação', 'grupos iguais', 'regra'],
    source: `SZTreino.jogo({
  visual: function () {
    SZTreino.cenario("pronta:feira");
    SZTreino.personagem("pronta:zappy");
    SZTreino.objeto("pronta:maca");
    SZTreino.nome("Fábrica de grupos");
  },
  regra: function () {
    SZTreino.sortear("grupos", 2, 5);
    SZTreino.sortear("itens", 2, 6);
    SZTreino.mostrar("grupos", SZTreino.valor("grupos"), SZTreino.valor("itens"));
    SZTreino.perguntar("Quantas maçãs ao todo?");
    SZTreino.certa(SZTreino.conta("grupos", "*", "itens"));
  },
  rodadas: function () {
    SZTreino.responder("tocar", 4);
    SZTreino.rodadas(10);
    SZTreino.quandoAcertar(function () {
      SZTreino.dizer("Muito bem!");
    });
  },
});`,
  },
  {
    name: 'Dá dez',
    description:
      'Um número aparece no quadro de dez. Quanto falta para dar dez? A regra faz a conta: dez menos o número sorteado.',
    difficulty: 'beginner',
    concepts: ['adição', 'quadro de dez', 'quanto falta'],
    source: `SZTreino.jogo({
  visual: function () {
    SZTreino.cenario("pronta:sala");
    SZTreino.personagem("pronta:coruja");
    SZTreino.objeto("pronta:estrela");
    SZTreino.nome("Dá dez");
  },
  regra: function () {
    SZTreino.sortear("tenho", 1, 9);
    SZTreino.mostrar("quadroDez", SZTreino.valor("tenho"), 0);
    SZTreino.perguntar("Quantas estrelas faltam para dar dez?");
    SZTreino.certa(10 - SZTreino.valor("tenho"));
  },
  rodadas: function () {
    SZTreino.responder("digitar", 4);
    SZTreino.rodadas(8);
  },
});`,
  },
  {
    name: 'Trem dos padrões',
    description:
      'O trem repete um pedaço de cores. Qual vagão vem agora? Troque o padrão na regra e o trem muda.',
    difficulty: 'beginner',
    concepts: ['padrão', 'sequência', 'repetição'],
    source: `SZTreino.jogo({
  visual: function () {
    SZTreino.cenario("pronta:estacao");
    SZTreino.personagem("pronta:zappy");
    SZTreino.nome("Trem dos padrões");
  },
  regra: function () {
    SZTreino.padrao("vermelho, azul, azul");
  },
  rodadas: function () {
    SZTreino.responder("sequencia", 3);
    SZTreino.rodadas(8);
  },
});`,
  },
  {
    name: 'Caixas que decidem',
    description:
      'Cada peça vai para uma caixa. A regra secreta usa "e" e "não": vermelha e que não é triângulo vai para a caixa A. Crie a sua regra e desafie alguém.',
    difficulty: 'intermediate',
    concepts: ['lógica', 'classificar', 'e', 'não'],
    source: `SZTreino.jogo({
  visual: function () {
    SZTreino.cenario("pronta:espaco");
    SZTreino.nome("Regra secreta");
  },
  regra: function () {
    SZTreino.separar(4, "círculo vermelho, triângulo vermelho, quadrado azul, círculo azul, quadrado vermelho");
    SZTreino.caixa("A", SZTreino.e(SZTreino.itemTem("vermelho"), SZTreino.nao(SZTreino.itemTem("triângulo"))));
    SZTreino.resto("B");
  },
  rodadas: function () {
    SZTreino.responder("caixas", 2);
    SZTreino.rodadas(6);
  },
});`,
  },
  {
    name: 'Caminho do robô',
    description:
      'Leve o robô até o tesouro. Se ele bater, troque a seta marcada e teste o caminho de novo. Depois, mude as paredes e desafie alguém.',
    difficulty: 'beginner',
    concepts: ['algoritmo', 'sequência de passos', 'malha'],
    source: `SZTreino.jogo({
  visual: function () {
    SZTreino.cenario("pronta:floresta");
    SZTreino.personagem("pronta:robo");
    SZTreino.nome("Caminho do robô");
  },
  regra: function () {
    SZTreino.malha(4, 5);
    SZTreino.roboInicio(1, 1);
    SZTreino.tesouro(4, 5);
    SZTreino.parede(2, 2);
    SZTreino.parede(3, 4);
    SZTreino.comandosRobo("repetir");
  },
  rodadas: function () {
    SZTreino.responder("caminho", 0);
    SZTreino.rodadas(3);
  },
});`,
  },
  {
    name: 'Conto ou não conto?',
    description:
      'Um site promete um prêmio. Ajude a Gata a decidir o que fazer. Mude a expressão dela e escolha quem aparece junto em cada cena.',
    difficulty: 'beginner',
    concepts: ['dados pessoais', 'segurança', 'escolhas'],
    source: `SZTreino.jogo({
  visual: function () {
    SZTreino.cenario("pronta:sala");
    SZTreino.personagem("pronta:gata");
    SZTreino.nome("Conto ou não conto?");
  },
  regra: function () {
    SZTreino.cena("1", "Um site pede o endereço da sua casa para mandar um prêmio.", { cara: "duvida", junto: "ninguem" });
    SZTreino.escolha("Escrevo o endereço", "2", "repensar");
    SZTreino.escolha("Pergunto a um adulto antes", "3", "boa");
    SZTreino.cena("2", "Chegam mensagens estranhas pedindo mais dados. Vamos voltar e pensar de novo?", { cara: "medo", junto: "ninguem" });
    SZTreino.cena("3", "Boa! Endereço é dado pessoal. O adulto ajuda a ver se o site é de confiança.", { cara: "calma", junto: "pronta:gato-adulto" });
    SZTreino.escolha("Combino de sempre perguntar antes", "1", "boa");
  },
  rodadas: function () {
    SZTreino.responder("historia", 3);
    SZTreino.rodadas(2);
  },
});`,
  },
  {
    name: 'A lista sumiu',
    description: 'Memorize a ordem e repita depois que a lista sumir.',
    difficulty: 'beginner',
    concepts: ['Mostrar e esconder'],
    source:
      'SZTreino.jogo({\n visual: function () { SZTreino.cenario("pronta:praia"); SZTreino.personagem("pronta:coruja"); SZTreino.nome("A lista sumiu"); },\n regra: function () {\n SZTreino.perguntar("Memorize a ordem e repita depois que a lista sumir.");\n SZTreino.lembrarLista("sol, lua, mar");\n SZTreino.esconderDepois(5);\n SZTreino.ordemDaLista("normal");\n },\n rodadas: function () { SZTreino.rodadas(3); }\n});',
  },
  {
    name: 'O céu de noite',
    description: 'Toque em todas as luas.',
    difficulty: 'beginner',
    concepts: ['Procurar na cena'],
    source:
      'SZTreino.jogo({\n visual: function () { SZTreino.cenario("pronta:espaco"); SZTreino.personagem("pronta:robo"); SZTreino.nome("O céu de noite"); },\n regra: function () {\n SZTreino.perguntar("Toque em todas as luas.");\n SZTreino.espalhar("Lua");\n SZTreino.parecido("Sol");\n SZTreino.quantosAchar(3);\n },\n rodadas: function () { SZTreino.rodadas(3); }\n});',
  },
  {
    name: 'Quando passar',
    description: 'Toque quando passar o barco. Espere o resto passar.',
    difficulty: 'beginner',
    concepts: ['Tocar na hora certa'],
    source:
      'SZTreino.jogo({\n visual: function () { SZTreino.cenario("pronta:mar"); SZTreino.nome("Quando passar"); },\n regra: function () {\n SZTreino.perguntar("Toque quando passar o barco. Espere o resto passar.");\n SZTreino.valeTocar("Barco");\n SZTreino.deixarPassar("Pedra");\n SZTreino.ritmoDoToque(3);\n },\n rodadas: function () { SZTreino.rodadas(3); }\n});',
  },
  {
    name: 'O salto',
    description: 'Ajuste a força para chegar à marca.',
    difficulty: 'beginner',
    concepts: ['Ajustar e tentar de novo'],
    source:
      'SZTreino.jogo({\n visual: function () { SZTreino.cenario("pronta:pista"); SZTreino.personagem("pronta:gata"); SZTreino.nome("O salto"); },\n regra: function () {\n SZTreino.perguntar("Ajuste a força para chegar à marca.");\n SZTreino.alvoDoSalto(7);\n SZTreino.forcaDoSalto(3);\n SZTreino.margemDoSalto(0);\n },\n rodadas: function () { SZTreino.rodadas(3); }\n});',
  },
  {
    name: 'Qual é a pista?',
    description: 'Leia a palavra em segredo e dê uma pista antes de passar o aparelho.',
    difficulty: 'beginner',
    concepts: ['Dois no mesmo aparelho'],
    source:
      'SZTreino.jogo({\n visual: function () { SZTreino.cenario("pronta:quadra"); SZTreino.personagem("pronta:robo"); SZTreino.nome("Qual é a pista?"); },\n regra: function () {\n SZTreino.perguntar("Leia a palavra em segredo e dê uma pista antes de passar o aparelho.");\n SZTreino.segredoDaDupla("Bola");\n SZTreino.opcoesDaDupla("Copo, Chave, Sol");\n SZTreino.passarAparelho("a outra pessoa");\n },\n rodadas: function () { SZTreino.rodadas(3); }\n});',
  },
]

export const TRAINING_EXAMPLE_SOURCES = EXAMPLE_SOURCES

export const trainingGameExamples: readonly ExtensionExample[] = EXAMPLE_SOURCES.map(
  (example, index) => ({
    name: example.name,
    cover: covers[index]!,
    experience: 'game',
    description: example.description,
    difficulty: example.difficulty,
    concepts: example.concepts,
    genre: 'jogo educativo',
    recommendedOrder: index + 1,
    featured: index === 0,
    ir: SZIRV2Schema.parse(
      normalizeSZIR({
        html: [],
        css: [],
        js: parseJS(example.source),
        extensions: [{ extensionId: 'jogo-de-treino' }],
      }),
    ),
  }),
)
