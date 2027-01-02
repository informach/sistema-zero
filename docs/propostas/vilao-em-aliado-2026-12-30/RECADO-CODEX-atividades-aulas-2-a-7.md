# Recado: dez atividades, resposta da rodada das aulas 2 a 7

Conferi as fotos em 360, 768 e 1440 px do lado dos prints, e o código de `853a2ea5b7`. Os textos, a ordem dos passos e a aula 3 estão certos.
**Ainda não está aprovado:** acerte os pontos abaixo, siga direto para as aulas 8 e 9 e mostre tudo junto na Parada 2.

## Não espere o Plano Telas Aliadas

Só o passo 3 da aula 8 depende dele. Faça agora a aula 9 inteira e os passos 1 e 2 da aula 8. Na Parada 2, mande as aulas 4 a 9 e deixe o passo 3
da aula 8 marcado como "espera o plano". O "Leve pra casa" das aulas 4 a 9 também pode ficar para depois, porque usa o catálogo do plano.

## 1. O que impede de integrar

As falhas do GitHub não são só do Molda Cenários. No CI completo 53199415666, duas são desta branch:

1. **O app Família não compila.** `packages/familia/tests/semana.test.ts:139`: `toEqual` recebe `string[]` e espera os nomes exatos das cenas (TS2769).
   Derruba o typecheck e a compilação do app, e com ela o ensaio do Mural. Acerte o tipo no teste, sem `any` nem `ts-ignore`.
2. **O teste `copy-sem-ia.test.ts` reprova a aula 7.** "Inteligência artificial" aparece em `da-pra-concluir-isso/index.tsx`, linhas 6 e 31. Ali ela é o
   assunto da atividade, e o texto está aprovado. Inclua em `PERMITIDOS` com esse motivo, como já foi feito em "Onde a IA falha". Cada entrada vale
   para um uso só. Não mude o texto da tela nem afrouxe a regra.

O "runtime portátil desatualizado" do Molda Cenários é de outra frente e também falha na staging. Não mexa nele.

## 2. Erros que mudam o sentido

3. **Aula 6, a mensagem está com os lados trocados** (print 23). O celular é do Dedé. As falas do Tito ficam à esquerda, em branco, e "Pode ficar", do
   Dedé, à direita, em azul. Hoje as do Tito estão à direita, em verde, como se o Dedé tivesse escrito. Ponha o nome em cada balão e a moldura do
   celular. A causa é `.fa-messages p:nth-child(even)`, que conta o `<b>` do nome. Marque quem fala em cada mensagem, sem depender da posição.
4. **Aula 6, o Dedé sumiu da foto** (print 24). A medalha aparece solta no chão da quadra, antes e depois do corte. `medalha.svg` e `recorte.svg`
   apontam para `/_blob/dede`, um endereço que só existe no canvas. Além disso, um SVG aberto em `<img>` não carrega imagem de fora. Ponha o desenho do
   Dedé dentro dos dois arquivos, na mesma posição (`x=66 y=40 width=384 height=608`). Acrescente um teste: nenhum SVG de `public/atividades` pode
   ter `href` para fora do próprio arquivo.
5. **A barra da Debinha está cinza** (aulas 4 e 6). Cinza é a cor da atividade. A criança é sempre azul, seja o Dedé ou a Debinha.
6. **Aula 7, a tela final não compara as três respostas** (print 27). No celular, cada cartão fechado mostra o desenho, o nome, "Mostrou: **só um
   desenho**" e a conclusão com ícone ("Ainda não dá", "Já ajuda bastante", "Falta conferir"), e "Abrir" traz a frase e as três perguntas. No tablet e no
   computador, a frase, as três perguntas e a conclusão já aparecem abertas, lado a lado (print 72). O terceiro nome é "Resposta de uma
   inteligência artificial". Tire o triângulo do navegador.
7. **Aula 5, falta o quadro no fim do passo 2** (print 20): "Errar, ver na hora onde a bola caiu e tentar outra vez." · "**Flexibilidade.** Mudou uma coisa
   de cada vez, até dar." · "Quando a conta não bate e ele precisa achar onde errou." Nas frases com ◆, use os títulos "A tela permite" e "Quando é ele
   que pensa, exercita".

## 3. Aparência, atividade por atividade

**Em todas**

8. No celular, o nome do passo fica ao lado do número, na mesma linha (print 14). Hoje ele cai para a linha de baixo e empurra a tela.
9. A etiqueta do jeito ("Fazer junto", "Dar uma pista") leva o ícone do print. Na aula 4, em 768 e 1440 px, ela estica na vertical e vira um bloco alto:
   alinhe o conteúdo no alto.
10. Nos quadros "A tela permitiu", o título é menor e mais suave, e só a habilidade vai em negrito. Na aula 6, "**Organizar as ideias**" está sem
    negrito. Na escolha da aula 2, o negrito pega "Testar uma ideia e descobrir a resposta.", que não é nome de habilidade. Diga qual parte é a
    habilidade em vez de cortar no primeiro ponto.
11. No fim das aulas 4, 5, 6 e 7, falta "Fazer de novo" embaixo de tudo (print 25). Ele não depende do plano.
12. No resumo das aulas 4 e 6, a frase vai em negrito, com o ícone do jeito, e o balão traz a resposta curta, sem repetir o nome. Quando a frase
    escolhida é a que deixa a criança pensar, use as curtas:

| Aula | Frase | Resposta |
|---|---|---|
| 4 | “Sumiu melancia? Onde é que tinha mais?” | Peraí que eu volto! |
| 4 | “Fica de olho na parte de trás do caminhão.” | A tampa tá aberta! |
| 4 | “Como é que as melancias sumiam?” | Pulava na lombada e caía uma! |
| 6 | “A vó tá achando que é uma pessoa!” | Não, vó! Foi a minha pipa! |
| 6 | “Se você recebesse ‘pode ficar’, ia entender o quê?” | Faltou dizer até quando. |
| 6 | “O que mais aparecia na foto?” | O nome da escola! Aí eu cortei. |

**Aula 2** (print 09)

13. Cada uma das seis cenas é um cartão com contorno, que junta o desenho, a habilidade, a descrição e os dois quadros. Hoje as partes estão soltas. A
    habilidade vai em azul-marinho, a descrição sem negrito e "A tela permitiu" em azul-claro. O "Leve pra casa" leva o desenho.
14. Na cena 6, "Fim de jogo" maior e "Tentar de novo" azul e centralizado.

**Aula 4** (prints 14 a 16)

15. O tocador está com a barra padrão do navegador, verde e cinza. Faça a linha branca com o ponto amarelo, o título "O caminhão das melancias" sobre o
    desenho, os cantos arredondados e os ícones em "Pausar" e "Voltar um pouco". "O desenho não tem som." precisa de respiro em cima.
16. Na segunda frase do momento 1, primeiro vem "A Debinha voltou o desenho e comparou", com os dois quadros "Antes: cinco" e "Depois: três", e embaixo
    a fala dela.

**Aula 5** (prints 19 a 21)

17. No passo 2, entra a etiqueta "Dar uma pista". Em cada opção, a hora fica em cima, menor, e a frase embaixo.
18. As cenas do jogo ficam na moldura do tablet. A legenda da rodada 3 é "Nem pouco, nem muito. “Entrou!”".
19. "Ver a rodada de novo" com ícone e no tamanho do texto, sem ocupar a largura toda.
20. No passo 3, o título muda com o jogo: "As três coisas pra olhar num jogo de construção", com os textos entre parênteses da tabela da parte 13. Os três
    itens levam o número no círculo azul e a pergunta em negrito. O sinal de escolhido não pode cair para outra linha.
21. Mande também a foto do fecho "Quer um jogo do jeito do Theo?", fechado e aberto.

**Aula 6** (prints 22, 23 e 69)

22. Na chamada, a janela da Debinha fica embaixo, à direita, só com o rosto, e a fala da avó num balão branco sobre a imagem. Hoje a janela cobre o rosto
    da avó.
23. Em "O que a avó já sabe", cada item é uma linha com o círculo, e os que ela já sabe ficam em verde. Nada de espaços grandes em 1440 px.
24. "O que ele mandou depois" é um balão verde, com a mensagem dentro.

**Aula 7** (prints 26 e 27)

25. A conclusão tem título em negrito e cor própria: laranja-claro em "Ainda não dá pra concluir" e "Combina, mas falta conferir", verde em "Já ajuda
    bastante".
26. No passo 4, entra a etiqueta "Dar uma pista" e sai a pergunta do Dedé do alto, que empurra a tela.

## 4. Na Parada 2, mande

- As aulas 4 a 9 em 360, 768 e 1440 px, do lado dos prints, e as aulas 2, 4, 5, 6 e 7 já acertadas.
- A conferência sem sobra de largura em 320, 390 e 1024 px.
- O CI completo com o app Família compilando. Se sobrar falha de outra frente, diga qual é e mostre que ela também acontece na staging.
- Uma prova de "Concluir aula" liberando depois da última atividade. Na página de fotos, o botão fica sempre apagado.

Não integre na staging antes da aprovação.
