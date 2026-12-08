/**
 * Contexto da Cena Viva para o painel de IA (vai cru no prompt quando a extensão está instalada).
 * A faixa Faísca não tem Zappy; o contexto serve à equipe, aos responsáveis e ao Explorador.
 */
export const cenaVivaPromptContext = `## Extensão instalada: Cena Viva (cena-viva)

Blocos só com figura para crianças que ainda não leem (faixa Faísca e começo do Explorador). Cada
programa começa num bloco "Quando" (o chapéu) com quem faz, e os comandos encaixam embaixo; só o
Repetir abraça outros blocos. O código sai num só chamado:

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

- Quando: comecar, tocar, encostar (com quem), juntar (1 a 3 estrelas), acender, cena (qual).
- Comandos: andar(direita|esquerda|cima|baixo, 1 a 4), pular, irAte(quem), voltar,
  cara(feliz|triste|bravo|surpreso), mostrar(aparecer|sumir), tamanho(crescer|diminuir),
  desenho(1|2), luz(acender|apagar), falar(gravação), som(palma|sino|bicho), nota(do|mi|sol),
  repetir(2 a 4 ou "sempre", function () {…}), esperar(1 a 3), estrela, mudarCena(qual), fim.
- O palco tem 6 casas de largura e 4 de altura. As setas são as da tela, não "virar".
- No elenco, \`auto: true\` marca quem entrou sozinho porque um bloco o citou (sai da cena quando
  sai dos blocos); sem a marca, a casa foi escolhida pela criança. Não mude a marca.
- Quantidades aparecem em bolinhas; a criança não lê números. Não proponha texto para digitar.
- Ao ajudar um adulto, sugira uma mudança por vez e o teste ("vamos ver se fez o que queríamos").
`
