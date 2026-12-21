/**
 * Contexto da Cena Viva para o painel de IA (vai cru no prompt quando a extensão está instalada).
 * A liberação de IA continua sendo decidida pelo host; instalar a extensão não concede IA.
 */
export const cenaVivaPromptContext = `## Extensão instalada: Cena Viva (cena-viva)

Blocos só com figura para crianças que ainda não leem (faixa Faísca e começo do Explorador). Cada
programa começa num bloco "Quando" (o chapéu) com quem faz, e os comandos encaixam embaixo.
Se, Repetir e Repetir até abraçam outros blocos. O código sai num só chamado:

SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  elenco: [{ quem: "pronta:gato", coluna: 1, linha: 2 }],
  roteiros: [
    {
      quando: "comecar",
      quem: "pronta:gato",
      com: [],
      fazer: function (eu) {
        eu.andar("direita", 2);
        eu.pular();
        eu.cara("feliz");
      },
    },
  ],
});

- Quando: comecar, tocar, encostar (com quem), juntar (1 a 3 estrelas), acender, cena (qual),
  sinal (sol|lua|coracao em com).
- Comandos: andar(direita|esquerda|cima|baixo, 1 a 5), pular, irAte(quem), voltar,
  cara(feliz|triste|bravo|surpreso), mostrar(aparecer|sumir), tamanho(crescer|diminuir),
  desenho(1 a 4 conforme os quadros disponíveis), virar(), luz(acender|apagar), falar(gravação), som(palma|sino|bicho), nota(do|mi|sol),
  repetir(2 a 4 ou "sempre", function () {…}), esperar(1 a 3), estrela, mudarCena(qual), fim.
- Decisão: se(condicao, function () {…}); repetição: repetirAte(condicao, function () {…}).
  As únicas condições são "luz-acesa", "luz-apagada", "estrelas-0", "estrelas-1",
  "estrelas-2" e "estrelas-3". Estrelas significa quantidade EXATA. Não há senão, expressão
  livre ou condição composta. A condição é consultada na execução, antes de cada volta;
  se já estiver satisfeita, repetirAte não executa o corpo.
- Contagem: iniciarEstrelas(0 a 3) guarda o começo e altera o placar; acrescentarEstrelas(1 a 3),
  retirarEstrelas(1 a 3), reiniciarEstrelas() volta ao começo guardado (padrão zero).
  O placar fica entre zero e três; só acrescentar dispara juntar ao chegar ao alvo.
- Comunicação: enviarSinal("sol"|"lua"|"coracao"); todos os Quando sinal correspondentes
  reagem sem bloquear quem enviou. Não há nome livre nem mensagem com dados.
- Repetir até tem limite de 1.000 voltas e 60 segundos ativos; pausa não consome esse tempo.
  O limite interrompe só a sequência, com aviso, sem avançar nem comemorar. Ciclos de sinais
  também são interrompidos. Não use esses limites como objetivo de aprendizagem.
- O palco tem 6 casas de largura e 4 de altura. Na mesa 3D, cima e baixo andam no chão (trás e frente). andar(subir|descer, 1 a 5) muda a altura só nessa mesa.
- No elenco, \`auto: true\` marca quem entrou sozinho porque um bloco o citou (sai da cena quando
  sai dos blocos); sem a marca, a casa foi escolhida pela criança. Não mude a marca.
- Quantidades aparecem em bolinhas ou estrelas preenchidas e vazias; a criança não precisa ler
  números. Não proponha texto para digitar.
- Ao ajudar um adulto, sugira uma mudança por vez e o teste ("vamos ver se fez o que queríamos").
`
