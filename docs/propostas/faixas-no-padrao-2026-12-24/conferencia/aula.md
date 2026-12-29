# Aula e gravar: conferência

Foram olhadas 327 telas: 27 da Faísca, 53 do Explorador (46 da aula e 7 de gravar), 50 do Construtor, 50 do Inventor, 49 do Arquiteto, 49 do Visionário e 49 do Realizador.

Nas linhas do app, K é `community-kids/src/components/kids`, S é `member-shell/src/components`, COPY é `member-shell/src/lib/lesson-copy.ts` e PLAYER é `community-kids/src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx`. Tudo dentro de `packages`. "Só na proposta" quer dizer que o app não mostra hoje; o motivo está em `mudancas/t7-aula.md`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Alto da aula | três estrelas | partes e moedas | nome, partes e moedas | nome, partes e moedas | nome, partes e +10 XP | nome e parte só na proposta | nome e parte só na proposta | PLAYER:572-650, K/faisca/faisca-aula.tsx, K/explorador/explorador-aula.tsx:53-130, K/arquiteto/arquiteto-aula.tsx:25-80 |
| Ouvir | sim | sim | só o desenho | só o desenho | não | não | não | S/studio/section-project-check.tsx:145 |
| "Como fazer" no alto | não | não | não | não | sim | só na proposta | só na proposta | K/arquiteto/arquiteto-aula.tsx:77 |
| Falta ver o vídeo | sim | sim | sim | sim | sim | sim | sim | S/lesson-video-gate.tsx |
| Quanto do vídeo já viu | barra | barra | barra e % | barra e % | barra e % | barra e % | barra e % | S/lesson-section-status.tsx:90-107 |
| Quiz | figuras | previsão, com "Antes de rodar" e "Depois de rodar" | abertura, revisão, fim e pausa | igual | igual | igual | igual | S/prediction-quiz.tsx:300-760, S/lesson-ui/quiz.tsx:180-420 |
| Meta do quiz | não | não | em acertos, só na proposta | 60% | 60% | 60% | 60% | S/lesson-ui/quiz.tsx:237 |
| "Verificar projeto", azul | sim | sim | sim | sim | sim | sim | sim | COPY:408 |
| Faixa de resposta no pé | sim | sim | sim | sim | só na proposta | só na proposta | só na proposta | PLAYER:652-680, K/faisca/faisca-aula.tsx:98-158 |
| Seu plano | não | passos | tabela | investigação | não | não | não | PLAYER:607-650 |
| Previsão, conferência e diário | não | não | lista de conferência | diário | não | não | não | K/construtor/construtor-aula.tsx:95-190, K/inventor/inventor-aula.tsx:200-456 |
| Recomeçar, Expandir e "Enviar meu projeto" | sim | sim | sim | sim | sim | sim | sim | S/studio/studio-block.tsx:1545-1575, COPY:439 |
| "Enviar meu desenho" e "Enviar meu modelo" | sim | sim | sim | sim | sim | sim | sim | COPY:471 e 482 |
| Pergunta no envio | "Como foi montar o seu jogo?" | a mesma, na staging | recado | recado | recado e casos de teste | recado | recado | S/studio/studio-block.tsx:1437 e 1809-1922 |
| Compartilhar depois do envio | última aula do curso | igual | igual | igual | igual | igual | igual | S/studio/studio-block.tsx:152 |
| Envio que falha | tentar de novo | igual | igual | igual | igual | igual | igual | S/studio/studio-block.tsx:1166 |
| "Chamar um adulto" | só na proposta | na ajuda; nos avisos, só na proposta | não | não | não | não | não | K/explorador/ajuda-da-aula.tsx |
| Pedir ajuda | escrever ou falar | quatro respostas | escrever ou falar | igual | igual | igual | igual | S/lesson-sections.tsx:1291-1375 |
| Materiais: passo a passo e livro | sim | sim | sim | sim | sim | sim | sim | S/lesson-ui/blocks.tsx:118-290 |
| Certificado com número | sim | sim | sim | sim | sim | sim | sim | S/certificate-block.tsx:40-255 |
| Aula trancada | volta ao curso | vai para a aula que falta | volta ao curso | igual | igual | igual | igual | K/kids-locked-lesson.tsx |
| "O que você fez" no fim | sim | não | casos que batem | investigação | sim | só na proposta | só na proposta | PLAYER:818-850, K/arquiteto/arquiteto-aula.tsx:180-200 |
| Escrever no fim | não | "Conte o que você mudou" | "O que você aprendeu a fazer?" | "Conte o que você aprendeu" | não | não | não | K/explorador/explorador-aula.tsx:455-600, K/inventor/inventor-aula.tsx:520-600 |
| "Ver meu jogo" no fim | sim | sim | sim | sim | sim | não | não | K/ver-meu-jogo.tsx |
| Avaliar o curso | cinco passos | respostas de tocar | cinco passos | igual | igual | igual | igual | S/lesson-ui/course-rating-flow.tsx, S/lesson-ui/avaliar-curso-explorador.tsx |
| Confirmar a saída da aula | não | não | não | não | não | não | não | não existe |

## 2. Corrigido

**Faísca** (`../faisca-uniformizacao-2026-12-24/gen/p7-aula.mjs`)
- AulaEstudio: "Ver se deu certo", verde, voltou a ser "Verificar projeto", azul, como nos vídeos gravados. Entraram os Objetivos do projeto com Ouvir, e a foto do Estúdio aparece inteira.
- ProjetoFalta: era uma página à parte com "Voltar ao jogo". Agora a criança continua no Estúdio e a dica aparece na faixa amarela do pé, com "Tentar de novo".
- AulaVideoAntes: o vídeo fica ao lado da atividade fechada, com a barra de quanto já viu.
- AulaBreve: saiu "Ver outra aula", que não existe; entrou o texto do app.
- AulaMaterial: "Desenho para pintar" não existe; entraram "Passo a passo do projeto" e "Material do curso".
- AulaCertificado: "Baixar certificado (PDF)" e "Concluir aula". O caso do nome que falta confirmar ficou na nota.
- AulaEntregaNao, AulaAjuda, AulaAjudaFoi, AulaFim, AvaliarFoi e todos os "Para seguir": texto do app. AulaLista ganhou "Avalie este curso".
- Avaliar: três cores fora da paleta trocadas. AulaMural: o mesmo ícone das outras faixas.

**Explorador ao Realizador** (`gen/t7-aula.mjs` e `gen/t7-aula-dados.mjs`)
- "Para seguir:" com o texto do app em cada caso, nas seis.
- AulaVideoAntes e AulaBreve refeitas como no app, nas seis.
- Alto da aula: moedas no Construtor e no Inventor; "+10 XP" no lugar de "+50 XP" no Arquiteto.
- Quiz, QuizQuase, QuizRevisao e QuizC do Explorador: "Antes de rodar", "Depois de rodar", "Você achou" e "Aconteceu".
- QuizFim: "+27 XP", que é a conta do app para 67%, e os textos do app, do Construtor em diante.
- AulaEstudio, ProjetoFalta, ProjetoIsso e AulaGuardando: "Verificar projeto" sempre à vista e "N de M cumpridos".
- ProjetoFalta e ProjetoIsso: Lista de conferência no Construtor e diário no Inventor, que faltavam.
- AulaPlano: o plano passou a usar os objetivos da parte; no Inventor, os quatro passos da Investigação.
- AulaEnviar, AulaEnviarIgual, AulaEnviou, AulaEntregaNao, DuasVersoes, AulaRecomecar, AulaTrazer e AulaMaterial: textos do app. "Casos de teste" só no Arquiteto.
- AulaCertificado, AulaCertificadoNome e AulaCertificadoFalta: textos do app, e "Concluir aula" desligado enquanto o certificado não sai.
- AulaAjudaFoi, AulaAjudaNao, AulaLista e AulaTrancada: textos do app; "Avalie este curso" na lista.
- AulaFim, AulaFimC e AulaFimMural: "+10 XP" e "+5 moedas", campo de escrever no Explorador, "Conte o que você aprendeu" no Inventor, "Ver meu jogo" no Arquiteto.
- AulaMural: "Copiar link de jogar" e "Jogar meu jogo", com um amarelo só. Conferi o mesmo em AulaEnviou, nas seis.
- Avaliar, AvaliarPorque, AvaliarFoi e AvaliarLink: textos do app, estrelas com contraste e um amarelo só.

**Gravar, Explorador** (`gen/t7b-gravar.mjs`)
- "N de M cumpridos", "Dica:" e a frase do desafio extra como no app; o fundo do desafio extra entrou na paleta.

Medida final: nenhum contraste fraco, botão pequeno, letra pequena nem janela fora da régua. A conferência de função antes da hora não acusa nada nesta área.

## 3. Ficou, com motivo

- **Explorador sem porcentagem do vídeo:** é assim no app.
- **Meta do quiz em acertos no Construtor:** o app diz 60%. A mudança está justificada em `mudancas/t7-aula.md`.
- **Faixa de resposta no pé do Arquiteto em diante, "Como fazer" e "O que você fez" no Visionário e no Realizador:** também justificados lá.
- **Faísca com figuras** na ajuda, na avaliação, nas duas versões e na aula trancada: quem ainda não lê escolhe tocando. A base entrou na parte 4 de `mudancas/t7-aula.md`.
- **Rodar verde com bandeira no Explorador e azul com triângulo do Construtor em diante:** é a regra das faixas.
- **"Continuar" verde no fim da aula, até o Inventor:** é o botão do app.
- **"Próxima parte" cinza:** a parte ainda não terminou.
- **Compartilhar fica fora da barra antes do envio:** no app o botão aparece desligado; aqui ele só entra depois.
- **Sem prancha própria:** enviar desenho e enviar modelo (muda só o nome do botão), fim do quiz do Explorador, baú do módulo, conquista e teto de moedas do dia (ficam nas notas).
- **GravaGavetas e GravaMenus** saem com "SEM FONTE" na montagem: são só fotos, sem título.

## 4. Peça comum e dúvida

Peça comum, para o coordenador:
- `gen/telas.mjs:133` (`topoAula`): só põe moedas no Explorador e escreve "+50 XP" do Arquiteto em diante. O certo é moedas até o Inventor, "+10 XP" no Arquiteto e nada depois. Hoje `t7-aula.mjs:36` corrige por fora.
- `gen/telas.mjs:56` (`PESSOA`): a usuária Lia usa o rosto da Debinha, que não pode ser colega nem usuária. Trocar por um rosto de colega.
- `gen/estudio-explorador.mjs:33` (`acoesAula`): falta o botão "Vídeo", que o app mostra com o Estúdio expandido quando a parte tem vídeo (S/studio/studio-block.tsx:1509).
- Faísca, `gen/comum.mjs:41`: no celular a aula fica sem "Me ajuda". O app mostra o botão em qualquer largura (S/lesson-sections.tsx:1978). Pôr só o desenho.
- Faísca, `gen/moldura.mjs:19`: fundo `#f7f9fc` dos lugares vazios não está na paleta. Trocar por `#e9eef6`.
- Faísca, `gen/lib.mjs:26` e `31`: cantos de 26 e 20; a régua da faixa pede 22.
- Faísca, `gen/canvas.mjs:11`: AulaSair ("Quer parar a aula agora?") não existe no app, em nenhuma faixa. Proponho tirar a prancha e o nome da lista. Não tirei porque a lista não é minha.

Para a Helena decidir:
- **Número do certificado:** o app mostra em todas as faixas; `PADRAO.md:1525` diz que ele entra no Construtor. No Explorador deixei como no app; na Faísca a prancha não mostra o número.
- **Certificado na aula da Faísca:** o app tem "Baixar certificado (PDF)". Em Meus certificados, o padrão da Faísca é só "Mostrar", e um adulto cuida do papel (`PADRAO.md:1523`). Deixei o do app na aula. Quer o mesmo "Mostrar" nos dois lugares?
- **"Me ajuda" ou "Preciso de ajuda" na Faísca:** a aula do app diz "Preciso de ajuda". A proposta usa "Me ajuda", como no Explorador. Deixei "Me ajuda".
