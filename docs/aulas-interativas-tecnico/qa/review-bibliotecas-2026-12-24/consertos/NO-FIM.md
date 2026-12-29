# Para fazer uma vez só, depois da rodada 5 (antes de subir)
- producao/conferir-editorial.py: aceitar `kind == 'choice'` (confere a `answer` nas `choices`) e ler os enunciados novos de calendário e quadrado mágico.
- producao/finalizar.py: refazer vozes/zappy (catálogo e textos) de todas as faixas.
- activity-labs/{client,engine}/reasoning/probability.ts: "R" de vermelha vira "V" (mat-inventor).
- Missão Saber (prática, snapshot/teaching): 432 alternativas genéricas, só se as missões estiverem publicadas.
- contentVersion: conferido em 25/12, não precisa subir. A importação compara o conteúdo; só a versão menor que a última importada vira conflito (ver `docs/operations/publicar-bibliotecas.md`).
- Provas do Arquiteto: pedidos 1#7, 1#11, 1#31, 1#32, 1#39, 1#40 (mat-arquiteto) → rodada 4.
- Ordem ao publicar: deploy do Kids primeiro, importar e publicar logo depois (o `tipo` de várias etapas mudou; a tela recusa tipo diferente do publicado). Vale na staging e depois na produção.
- Não rodar `producao/gerar_conteudo.py`: traria o texto antigo.
- FEITO em 24/12: activity-labs (urna em "vermelha/azul", tabela-verdade, passos), `parte-certa` no members, "Treinar" de finanças.
- FEITO: meta da prova de finanças (arquiteto-financeira#7, visionario-financeira#8), migração 0351.
- Títulos que precisam mudar (visionario#31, realizador#25): manifesto e lista de títulos do mapa juntos.
- FEITO em 25/12: Caderno da família (Faísca e Explorador) e Caderno de desafios com Resoluções (Construtor ao Realizador), a partir dos jogos de hoje. 37 perguntas de número tinham a unidade da pergunta antiga ao lado do campo: corrigidas, e `conferir-editorial.py` agora reprova isso.
- Apostilas dos cursos de Matemática: a do Explorador é de antes das 32 aulas; as de pais e professores têm quase todas as páginas com texto antigo. Não são desta revisão.
- Os cadernos de prova impressos (`cadernos-de-prova`, `correcao-comentada`) são das provas v1, que não estão na plataforma.

## Para a sessão do desenho (junto com o aviso de "telas prontas")
- FEITO em 25/12: na Matemática do Construtor ao Realizador (`public/mat-construtor/comum.js` e `tela.css`), quando o jogo é mais alto que o quadro, os espaços e o desenho encolhem antes dos controles; se ainda sobrar algo, aparece a sombra com o botão "Mais embaixo" (`#maisEmbaixo`; no celular, só a sombra).
- Marcas "Tem isto / Falta isto" coladas umas nas outras (Visionário avançado 22.3, Básico 10.2).
- Matemática ganhou o botão "Ver exemplo" ao lado da Dica (Inventor pronto; Visionário, Arquiteto e Construtor em seguida). Computação também ("Ver exemplo" nas seis faixas; na Faísca, "Veja como joga").
- Avisar a usuária: a frente fin-maiores sugeriu atualizar packages/core/CLAUDE.md (linhas 144 e 191: orientarArquiteto devolve engano e passo; recados da segunda pergunta em *-enganos.json). Só com o ok dela.
- ORDEM DE PUBLICAÇÃO dos simulados: primeiro no ar members, Kids, Família e Admin com o campo `trainingGame`; só depois importar e publicar os simulados novos (o esquema da correção é estrito: um app antigo recusaria a correção inteira).
- `packages/community-kids/CLAUDE.md` cita `catalogo-*.ts` e `jogosDoRealizadorBasico()` nas linhas 107, 167, 186 e 207: esses arquivos saíram (agora é `jogosDeMatematica` em `simulado-treino.ts`). Juntar com o ok da usuária.
- Título de jogo de Matemática que mudar: mapa, manifesto e `JOGOS_DE_MATEMATICA` (core) juntos; o teste `jogos-de-matematica.test.ts` confere.
- SEGUNDA PROVA de Computação (1#34): a do Construtor está escrita (…-segunda-prova.json), mas a criança ainda não chega nela. Decisão: virar segunda variante da MESMA atividade (biblioteca à parte viraria obrigatória na trilha). Falta a tela: `activity-sheet.tsx` (as cascas só abrem com 1 variante; depois da entrega só há "Ver o resultado"), rota/api de trocar variante e a variante no cartão da tentativa (`ActivityAttemptCardSchema`). O servidor já tem `variantSuccessor`.
- PRÓXIMO PASSO da Computação: liberar o agente `computacao` para Inventor → Arquiteto → Visionário → Realizador (20 questões, 4 trechos de 5, segunda prova) e pedir a tela da segunda prova primeiro.
- NOMES fora da família: o acervo da Missão Saber (docs/aulas-interativas/<faixa>/bibliotecas/missao-saber e packages/core/src/missao-saber/snapshot) e os `curso-editorial.json` ainda têm Lia e outros. Os cursos em vídeo não são desta revisão; o acervo entra junto com a decisão da Missão Saber prática.
- PUBLICAR NA STAGING: 3.965 atividades em 190 arquivos (122 bibliotecas), a lista sai de `arquivos-para-publicar.py`; quem publica é `publicar-bibliotecas.mjs` (roda no Node, com uma aba própria no Chrome logado no Admin; `SO_PREVIA=1` só confere). Umas 3 horas e meia, pelo limite de 20 publicações por minuto. Começar pelas bibliotecas cujo mapa espera atividades novas: Computação, Matemática do Arquiteto e do Visionário, finanças do Realizador e do Visionário.
- FEITO em 25/12: Matemática do Construtor, do Arquiteto e do Realizador guardadas. Pedido ao mat-visionario: `quantifierChoices` (arquiteto 2#23) e ponto de milhar (realizador #22).
- FEITO em 25/12: Faísca e Explorador (Matemática, finanças, provas) e Computação da Faísca guardadas.
- NOMES sem artigo ("Debinha", não "a Debinha"): é o padrão das faixas maiores; Faísca, Explorador e a Computação ainda misturam. Não é erro; trocar em bloco refaz a voz de centenas de frases. Decidir com a usuária.
- Painel "Para o adulto" (Faísca, Explorador e aulas): cerca de 130 textos sugerem uma brincadeira extra com objetos de casa. É opcional, a criança não depende dele para jogar e nenhum ponto da revisão pede a troca. Contar à usuária.

## Para a sessão do desenho: o que mudou nas telas da Faísca e do Explorador
- Faísca: os três desafios são uma pergunta por vez com três cartas; gráfico, relógio, calendário, vasilha com copos, pista "à direita", parede de dez, cartão com três alternativas e o 7.3 têm quadro novo.
- Explorador: palpite no B1.1, sapo que volta no B2.2, nomes das faixas no B4, fila com Dedé no A4, álbum de 24 no A18, roleta, vidro, pistas, termômetro, figuras sobrepostas e cinco caixas nas provas.
- Provas do Explorador: em tela deitada e baixa, os botões ficam ao lado do balão do Zappy; na correção, valor em reais vai em linha.
- Rosto e corpo oficiais (flat 2D) de Debinha, Dedé, Helena, Júlio e Zappy em todos os jogos da Faísca, nas provas do Explorador e na Computação da Faísca: `rostos-da-familia.ts` (member-shell) e `ilhas.js` (`friend`, `inteira`). Quem gera os arquivos é `scripts/cursos/estudio/ilustra-das-atividades.ts`.
- FEITO em 25/12 (a usuária pediu para não deixar nada): cartão de desafio da Faísca e do Explorador com "Testar" e "Ouvir" em coluna ao lado da figura (tela deitada) ou numa linha (tablet em pé e celular), sem a etiqueta "Cartão de desafio"; no brinquedo, "Voltar ao cartão" na mesma coluna. Botão e letra desfazem a escala do palco pela variável `--fg-escala` (`faisca-game-stage.tsx`, `faixa-aula.css`). Peças do Explorador maiores e botões do desenhar ao lado da folha. Em tela de até 700 px de altura, Zappy, balão e margens encolhem um pouco.
- FEITO em 25/12: no resultado do simulado do Explorador, em tela baixa (1000×650), as questões ficam dez por linha; “Ver a correção” e “Fazer de novo” cabem na tela. As respostas do “Trem que se repete” usam as mesmas figuras dos vagões (`explorador/trem-figuras.tsx`).
