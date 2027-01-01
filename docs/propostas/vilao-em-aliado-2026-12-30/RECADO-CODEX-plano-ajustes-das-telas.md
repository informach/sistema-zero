# Recado: ajustes das telas do Plano Telas Aliadas (passo 5)

A organização das telas está aprovada. Antes de começar o passo 6, corrija os pontos abaixo. Não precisa parar de novo: mande as
fotos refeitas junto com a entrega do passo 6.

As regras do pedido original continuam valendo, inclusive a lista de arquivos em que você não mexe. O cabeçalho se resolve no seu
`plan.css`, sem mudar `tool-header.tsx`.

## 1. Defeitos que precisam sair

1. **"Conversar" passa da borda do botão**, em "A semana", em 768 e 1440 px. A palavra tem que caber inteira, com folga dos dois lados,
   nos cinco usos. A prova não pegou: ela precisa comparar a largura do texto com a do botão.
2. **O título "Hoje é terça" fica coberto** pelos botões do tipo de dia, em 768 px, no dia sem poder parar. Quando "Sem poder parar" ocupa
   duas linhas, a caixa cresce para cima. O título e os botões precisam estar um embaixo do outro, sem sobrepor.
3. **O cenário se repete embaixo**, em "Hoje", em 768 px. Aparece um pedaço da janela e do quadro outra vez. A causa é a posição
   `left -20px` junto com `cover`, sem `no-repeat`.
4. **No dia com tempo, falta a tela na cena**, nos três tamanhos de "Hoje". No desenho, os dois estão com o tablet na mão. No celular, o
   adulto também some atrás do menino: os dois precisam aparecer.
5. **No computador, o abajur da cozinha fica em cima da cabeça do adulto** e parece um chapéu. Mude a posição.
6. **O botão do filho fica sozinho numa linha, entre dois riscos**, em "Hoje" e "A semana", no tablet e no computador. Ele vai ao lado do
   nome da ferramenta, com "Ouvir" junto, como nos prints 22, 23, 25 e 27. "Ouvir" também sumiu dessas telas.
7. **A caixa amarela encosta no cabeçalho**, em "Os dias", nos três tamanhos. Deixe o mesmo espaço que existe entre as outras caixas.
8. **"Já" e "Ainda não" não mostram qual foi escolhido.** Use a mesma marca dos interesses: fundo claro, borda azul e o sinal de certo.

## 2. O que ficou diferente do desenho

1. **O desenho de cada assunto está errado em 51 dos 85.** "Blocos e encaixes" aparece com um robô e "Casas e decoração" com uma almofada,
   porque a tela usa `theme.hero`, que é o personagem do jogo. Use o desenho com o nome da chave do assunto (`theme.key`). Os 85 existem em
   `drawings.json`, e são os mesmos dos prints.
2. **A frase de apresentação não muda.** "Marque os dias que você consegue. O plano monta a semana." é só de "Os dias". Em "Hoje" e "A
   semana", no computador, é "A semana pronta, com o que você contou nas aulas."
3. No tablet e no computador, a terceira aba é **"O que já fizeram"**. "Já fizeram" é só do celular.
4. No tablet e no computador, falta "Como você tá hoje? Se mudou, é só trocar.", embaixo de "Hoje é terça".
5. "Deu certo", "Ele não quis" e "Não deu tempo" usam os desenhos coloridos dos prints, e não o ícone de linha.
6. No tablet e no computador, "Montar a semana" tem o tamanho do texto, e não a largura toda.

## 3. O dia sem poder parar está incompleto

1. **Quando o uso é Jogar, mostre a lista para escolher**, como nos prints 03 e 29: até dois jogos guardados em "Criar um jogo" e a sugestão da
   idade. Hoje aparece um só, e a pessoa não sabe que existem outros. Nos outros usos, uma atividade e "Outra atividade" está bom.
2. **Falta o quadro "A tela permite, Ele exercita, Onde isso ajuda".** Ele aparece nos três tipos de dia. Os textos deste dia estão na parte
   4 deste recado. "Onde isso ajuda" sai de `noDiaADia`, pela habilidade. No jogo guardado, a habilidade é a do próprio jogo.
3. **"Treino de hoje" fala de outra coisa.** Na foto, a atividade é mandar um áudio, e o treino fala de mandar foto. Use a habilidade que a
   pessoa marcou, com o texto de "quando ele contar depois" (`@treinar`), e escreva o nome dela no título, como nos outros dias.
4. **"Deixe pronto uma busca" está errado em português.** Em toda tela, "Deixe pronto" vira uma linha pequena em cima, e a atividade vem
   embaixo, como nos prints 22 e 25.

## 4. Textos

**"Treina" e "Ele exercita":** a habilidade no meio da frase começa com minúscula ("Treina orientação espacial e planejamento"). "Ele
exercita" termina com ponto.

**"O que ele fez?":** aprovado, com três trocas. Metade dos dias a pessoa não estava junto na hora, e a resposta precisa servir também nesses.

| Uso | As quatro opções |
|---|---|
| Assistir | Voltou o vídeo pra conferir · Me explicou do jeito dele · Fez uma pergunta nova · Me chamou pra ver |
| Jogar | Me mostrou uma jogada · **Tentou de outro jeito** · Me ensinou um truque · **Me contou onde travou** |
| Conversar | Escutou até o fim · Fez uma pergunta de volta · Explicou de outro jeito · Me contou o que a pessoa respondeu |
| Pesquisar | Fez uma pergunta nova · Mudou as palavras da busca · Comparou duas respostas · Me mostrou onde achou |
| Criar | **Fez do jeito dele** · Testou o que fez · Mudou uma parte e me mostrou · Me contou como teve a ideia |

**O quadro do dia sem poder parar:** acrescente esta parte no fim de `plano-geral.txt`, sem mudar as palavras, e leia dela no gerador.

```
# ── O quadro do dia sem poder parar.
# Linha: faixa|uso|a tela permite|habilidade
@permite
7|Assistir|Parar e voltar na parte que ele quiser ver de novo.|Atenção
7|Jogar|Testar, ver na hora no que deu e tentar de outro jeito.|Raciocínio lógico
7|Comunicar|Gravar, ouvir e gravar de novo antes de mandar.|Organização da fala
7|Pesquisar|Ouvir a mesma página quantas vezes ele quiser.|Interpretação
7|Criar|Desfazer, trocar a cor e continuar o mesmo desenho.|Criatividade
8|Assistir|Parar, voltar e ver de novo a parte que ele não entendeu.|Atenção
8|Jogar|Testar, ver na hora no que deu e tentar de outro jeito.|Planejamento
8|Comunicar|Gravar, ouvir e gravar de novo antes de mandar.|Organização da fala
8|Pesquisar|Abrir mais de uma resposta e comparar.|Avaliar informações
8|Criar|Testar, desfazer e mudar sem começar do zero.|Criatividade
12|Assistir|Parar, voltar e procurar na hora o que ele não entendeu.|Interpretação
12|Jogar|Testar uma estratégia, ver no que deu e mudar o plano.|Planejamento
12|Comunicar|Conversar e montar o trabalho junto, cada um na sua casa.|Perceber outro ponto de vista
12|Pesquisar|Abrir os dois modelos lado a lado e comparar.|Comparação
12|Criar|Seguir a aula e testar no projeto dele na mesma hora.|Planejamento
```

## 5. A página da foto

A página de teste (`tests/fixtures/plano.tsx`) põe o plano dentro de `PageBody`, e a página de verdade não. Por isso as fotos saíram com a
margem dobrada e um vão em cima, e o celular ficou mais apertado do que vai ser. Tire o `PageBody` e fotografe de novo. Em 360 px, os cinco usos
precisam ficar em 3 em cima e 2 embaixo, como nos prints 01 e 37.

Ponha no perfil de teste um curso com aulas e dois jogos guardados, para aparecerem "Rever esse pedaço" e a lista do dia sem poder parar.

## 6. O que mandar

- As 15 comparações refeitas.
- O dia sem poder parar com Jogar, com dois jogos guardados e "Já" marcado, em 360, 768 e 1440 px.
- "Hoje" com uma filha de 5 anos e com uma de 13, em 360 px.

O que está apagado ou ausente porque é dos próximos passos ("Mudar do meu jeito", "Como foi?", PDF, mandar a mensagem e lembrete) está certo
assim. Só não leve nada disso para a staging com botão que não funciona.
