# Recado: tudo o que falta para concluir o Jogo de Treino e a ferramenta "Criar um jogo"

Conferi a sua entrega aberta (PR #847, branch `qa/visual-dos-jogos`) usando a ferramenta de verdade e montando jogos no Estúdio com o motor dela. O caminho inteiro funciona, os 128
textos de dificuldade e os textos de depois do jogo batem com o pedido, e os dez tipos estão bonitos. Este recado fecha os três pedidos anteriores: são onze acertos e o fechamento.
Depois dele, a extensão e a ferramenta estão concluídas.

**Faça tudo nesta mesma entrega, antes de juntar na staging.** As fotos estão em `Downloads/Conferencia-Criar-um-jogo/`.

Não mude regra de jogo, nome de bloco, código gerado nem projeto já salvo. É acerto de tela, mais os textos escritos aqui.

---

## Parte 1. Estúdio

### 1. O desenho da pergunta sai cortado (o mais importante)

Foto `1-desenho-cortado-digitar.png` e `2-desenho-cortado-reta.png`.

Quando o jogo usa "Mostrar com…" e a resposta não é "tocando na resposta", o desenho fica numa faixa baixa e a criança não vê a pergunta inteira. O relógio aparece sem os
ponteiros, a balança sem os pratos e o quadro de dez só com a primeira fileira. O exemplo "Dá dez", da galeria, sai assim.

Quantos dos 16 desenhos ficam cortados, medindo a altura do desenho contra a caixa dele:

| Jeito de responder | 1013 × 720 | 390 × 700 |
|---|---|---|
| digitando o número | 14 | 16 |
| pondo na reta | 13 | 15 |
| completando a sequência | 13 | 15 |
| montando com peças | 13 | 15 |
| verdadeiro ou falso | 7 | 4 |
| tocando na resposta | 0 | 1 (roleta, 2%) |

Em 1440 × 860, "digitando o número" ainda corta 14 e "verdadeiro ou falso" corta 7. Ordenar, caixas, caminho e história não cortam nada.

A caixa tem rolagem por dentro, mas ninguém percebe. Causa provável: as alturas fixas em `place(stage, …)`, em `visual/classic.ts`.

O que fazer:

- O desenho aparece **inteiro, sem rolagem**, em qualquer jeito de responder. Ele cresce ou encolhe para caber, com os números ainda legíveis (15 px ou mais).
- Em "digitando o número", o desenho pode sair do monitor e ir para o cartão claro, como em "tocando na resposta". O monitor fica só com o número digitado.
- Em "pondo na reta", sobra espaço embaixo da reta. Use esse espaço.
- As fotos `peca-*` só usaram "tocando na resposta", por isso isso passou. Crie um teste que reprova desenho cortado: 16 desenhos × os jeitos de responder que os mostram × 390,
  1013 e 1440 de largura. Sem rolagem e sem nada fora da caixa.

### 2. As cinco peças novas ficaram simples demais

Foto `3-cinco-pecas-simples.png`.

"Lembrar a lista", "Espalhar na cena", "Vale tocar em", "Ajustar a força" e "Passar o aparelho" funcionam, mas não receberam o visual novo. Aparecem cartões pequenos soltos no meio
do cenário, o personagem vira um retratinho numa faixa branca grande, e o salto é só "Alvo: 7 · Marcas:" com uma régua. Faltou no meu pedido anterior, que falava só dos dez tipos.

Elas precisam ficar no mesmo nível dos outros. Os tabuleiros da Família já fazem isso (`lista`, `todos`, `aviao`, `pousa`, `pista`). Aproveite o desenho deles:

- **Todas:** personagem grande com balão, como nos dez tipos, e o tabuleiro ocupando o espaço do cenário.
- **Lembrar a lista:** as coisas no ar, com o nome embaixo, e a caixa do cenário no chão. Quando o tempo acaba, elas somem dentro da caixa.
- **Espalhar na cena:** as coisas num tabuleiro arrumado, com a contagem do que já achou ("2 de 4"). O que procurar fica no balão.
- **Vale tocar em:** a coisa atravessa o cenário, e embaixo fica um botão grande "Agora!".
- **Ajustar a força:** o personagem corre e salta no chão do cenário, o alvo é desenhado, e cada tentativa deixa uma marca no chão.
- **Passar o aparelho:** um cartão grande com o segredo e o botão "Já dei a pista". Depois, a tela de passagem e as opções em cartões grandes.

Modo calmo, movimento reduzido, teclado e leitor de tela continuam valendo.

**Peso:** o motor já usou 85,5 KB dos 90 KB a mais. O teto continua o mesmo. Reaproveite os desenhos que já estão no motor. Se ainda assim passar, carregue essa parte só quando o jogo usar uma
das cinco peças.

### 3. As capas dos exemplos estão com a letra errada

Foto `4-capas-com-letra-errada.png`.

As onze capas saíram com letra de jornal. No jogo de verdade a letra está certa. Em `scripts/qa/treino-visual.ts`, a parte dos exemplos usa `family:"Baloo 2"` sem aspas em volta do
nome, e o navegador recusa nome de fonte com número solto. Use `GAME_UI_FONTS.baloo2.family`.

Refaça as capas **depois** dos pontos 1 e 2. No exemplo "Conto ou não conto?", dê um desenho para cada escolha da primeira cena, porque hoje são dois cartões só com texto.

---

## Parte 2. A ferramenta "Criar um jogo"

### 4. O sinal de escolhido aparece como "u2713"

Foto `5-sinal-u2713.png`. Na tela em que a criança monta o jogo, a bolinha verde mostra o código no lugar do ✓. Está assim na staging também. No CSS da Família, `content:"\u2713"` tem que
ser `content:"\2713"`.

### 5. "A regra mudou!" e "A regra secreta": a cor do desenho engana

Foto `6-cor-que-engana.png`. O jogo pede "Separa por cor." Aparece uma nuvem azul num cartão laranja, e a resposta certa é "Laranja". A criança responde "Azul" com razão.

- A cor tem que estar **na própria coisa**, como no print `JgRegra`, em que a mala é laranja. O cartão fica branco. Vale para as duas mesas, em todos os assuntos.
- O nome da caixa ("Azul", "Laranja", "Caixa A") está escuro sobre fundo escuro nos cenários de caixa de metal (mar, espaço). Ponha numa plaquinha branca, em todos os cenários.

### 6. A bandeira do caminho quase não aparece

Foto `7-bandeira-pequena.png`. "Passa primeiro pela bandeira", e a bandeira é um sinal de texto minúsculo. Desenhe uma bandeira do tamanho do lugar de chegada.

### 7. No tablet e no computador, as coisas ficam pequenas

Foto `8-coisas-pequenas.png`. Em "Só quando for", "Faz o contrário", "Eu e você", "A regra mudou!" e "A regra secreta", o personagem é grande, mas a coisa com que a criança joga fica
pequena num campo vazio. De 1013 px de largura para cima:

- a coisa principal com pelo menos 150 px;
- as carinhas com pelo menos 76 px e mais espaço entre elas;
- as caixas com pelo menos 220 px de largura.

### 8. Números soltos entre parênteses

Seis textos de dificuldade mostram na tela uma anotação que era só para você. Tire:

- `lista` 6: São 6 coisas, de trás pra frente.
- `lista` 7: São 8 coisas, de trás pra frente.
- `lista` 8: São 8 coisas, de trás pra frente, e a lista some mais rápido.
- `todos` 3: São poucas coisas, bem diferentes.
- `caminho` 3: O caminho é curto, e o primeiro passo já vem.
- `caminho` 4: Tem três coisas atrapalhando o caminho.

Os números continuam valendo no jogo. Só saem do texto.

### 9. A busca de assunto não acha o que a pessoa escreve

Busquei "gato", "peixe", "boneca" e "foguete", e a resposta foi "Nenhum assunto encontrado.", mesmo existindo Animais, Fundo do mar, Bonecos e casinha e Espaço.

- Procure também nas coisas de cada assunto (os nomes dos desenhos que ele já tem) e em apelidos comuns: cachorro, gato, peixe, tubarão, boneca, casinha, foguete, astronauta, bola, gol,
  videogame, Minecraft, Roblox, YouTube, vídeo, novela, pipa, massinha, bolo, maquiagem. Sem diferença de acento, de maiúscula e de plural.
- Não achou: "Não achei esse. Escolhe um parecido ou usa “Outro assunto”.", com o assunto "Outro assunto" logo embaixo para tocar.

### 10. Depois que o adulto joga, a pergunta é sobre a criança

A criança monta o jogo, o adulto joga, e no fim a tela pergunta "Como o Theo fez pra lembrar?". Quem jogou foi o adulto. O mesmo acontece quando alguém abre, pelos jogos guardados, um que a
criança montou.

Para jogo montado pela criança, no lugar da pergunta, mostre direto:

- **Título:** Você jogou o jogo que o Theo fez
- **A tela permitiu:** Montar um jogo tocando nos desenhos e ver alguém jogar na mesma hora.
- **Ele exercitou:** **Planejamento.** Pra montar, ele pensou no que ia ser fácil e no que ia ser difícil pra você.
- **Onde isso ajuda:** Num trabalho com várias etapas, pra saber por onde começar.
- **Botões:** "Jogar de novo" e "Passar pra ele mudar".

Nome, "ele" e "ela" se ajustam como no resto.

### 11. Futebol: quem conta passa a ser o Beto

O Bento está vestido de piloto e aparece no campo de futebol, que é um dos três primeiros assuntos da tela. Foi erro meu na tabela. Em Futebol, use o Beto. O resto da tabela fica igual.

---

## Parte 3. Fechamento

Faça nesta ordem. Só está concluído quando os oito itens estiverem prontos.

1. **Fotos dos acertos.** Os pontos 1, 2, 3, 5, 6 e 7 em 390, 1013 e 1440, com antes e depois, numa página só em Downloads.
2. **Arquivos gerados em dia:** `gen:family-training`, `gen-training-covers`, `gen-server-examples`, `check:pro-engine-copies`, `check:validation-profile` e os outros que o CI acusar.
3. **CI completo verde** na versão que vai entrar. Na versão `dc7ccb8505`, o CI parou com falha na parte do Estúdio (`ci-estudio`). O "CI focado" falha só porque a mudança passa de dez pacotes, e
   isso não conta.
4. **Juntar na `staging`** e esperar a Família, o Estúdio do Kids, o admin e o `studio-runtime` subirem com a versão nova.
5. **Conferir na staging, com um curso de teste:**
   - no admin, ligar "Criar um jogo" e escolher "Libera ao concluir";
   - na página do curso, ver a ferramenta fechada, concluir a aula, ver o presente e abrir;
   - no celular e no computador, fazer o caminho inteiro: cadastrar a criança, responder às três perguntas, jogar, responder como ela fez, "Jogar assim", "Passar pra ele mudar", o adulto jogar, sair,
     voltar e achar os jogos guardados;
   - repetir com uma menina, com uma criança de 4 anos e com uma de 15, e com um jogo de dois;
   - sem internet no meio do jogo;
   - no Estúdio, montar um jogo do zero com cada uma das cinco peças novas e um com o relógio e "digitando o número". Os seis têm que sair bonitos sem nenhum acerto.
6. **Projetos antigos:** abrir na staging um jogo salvo antes do visual novo e jogar até o fim.
7. **Limpeza:** apagar as branches `qa/criar-um-jogo` (já está inteira na staging) e `qa/visual-dos-jogos`, com os worktrees delas.
8. **Me contar em português, sem termo técnico:** o que ficou pronto, o endereço para ver cada coisa, o que foi testado com o resultado real e o que ficou de fora, se ficou.

**Não faça agora:** não ligue a ferramenta no curso de verdade, não publique curso ou aula, não mexa na produção e não comece as outras três ferramentas ("Ideia pra agora", "O que isso exercita?" e
"Plano Telas Aliadas") nem as atividades novas das aulas. Cada uma vem num pedido próprio.
