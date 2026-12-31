import { TRAINING_METHODS } from './catalog'
/**
 * Contexto do Jogo de Treino para o painel de IA e o Zappy (vai cru no prompt quando a extensão
 * está instalada). Enxuto: a API é um método por bloco.
 */
export const trainingGamePromptContext = `## Extensão instalada: Jogo de Treino (jogo-de-treino)

Jogos educativos de perguntas via window.SZTreino (já carregado na prévia). O projeto tem TRÊS
áreas próprias (🎨 Aparência do jogo, 🧩 A regra do desafio e 🏁 Rodadas), e o código delas sai
num só chamado:

SZTreino.jogo({
  visual: function () {
    SZTreino.cenario('pronta:feira');
    SZTreino.personagem('pronta:zappy');
    SZTreino.nome('Fábrica de grupos');
  },
  regra: function () {
    SZTreino.sortear('grupos', 2, 5);
    SZTreino.sortear('itens', 2, 6);
    SZTreino.mostrar('grupos', SZTreino.valor('grupos'), SZTreino.valor('itens'));
    SZTreino.perguntar('Quantas maçãs ao todo?');
    SZTreino.certa(SZTreino.conta('grupos', '*', 'itens'));
  },
  rodadas: function () {
    SZTreino.responder('tocar', 4);
    SZTreino.rodadas(10);
  },
});

- A regra roda a CADA rodada: é ali que fica o conceito que a criança treina (a conta, o padrão).
- Artes: 'pronta:<id>' são as prontas da extensão; outro nome é um desenho do projeto (Pinta).
- Mecânicas: tocar, digitar, vf (verdadeiro ou falso), sequencia, ordenar, caixas, reta, montar,
  caminho, historia. Peças: grupos, quadroDez, reta, numero e as outras da paleta.
- Peças com resposta própria na regra, uma família de cada vez. Não precisam do bloco certa.
${TRAINING_METHODS.filter((entry) => entry.family === 'pieces' && entry.method !== 'mostrar')
  .map((entry) => entry.method + ' · ' + entry.message + ' · ' + entry.tooltip)
  .join('\n')}
- Errar nunca tira pontos. Não use cronômetro, ranking ou competição se a criança não pedir.
- Ao ajudar, faça perguntas que levem a criança a montar a regra; não monte a regra por ela.
`
