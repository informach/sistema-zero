# Cursos arquivados

Cursos feitos no processo anterior e pastas de níveis que não existem mais (Mestre, Gênio e Lenda). Eles saíram da pasta da faixa, mas os arquivos continuam completos: os cursos já gravados seguem publicados com o mesmo nome, e os geradores e testes leem as fontes daqui.

Os cursos atuais da Faísca estão em [faisca/](../faisca/README.md).

## Os cursos que estavam na Faísca

Promessa do posto: **Eu faço o jogo lembrar e decidir.** Gênero: aventura de coleta e decisão, em blocos com Jogo 2D e Jogo 3D.

| Papel | Curso | Estado da autoria local |
| --- | --- | --- |
| Curso da trilha 2D | [A Chave do Farol](desafio-primeiro-jogo/README.md) | Aulas e materiais |
| Curso da trilha 3D | [A Ilha do Farol](a-ilha-do-farol/README.md) | Aulas e materiais |
| Missão 2D e 3D | [O Jardim Secreto](o-jardim-secreto/README.md) | Aulas e materiais; revisado no padrão da trilha em 23/11/2026; mídia/publicação pendentes |
| Extra | [Cadê Todo Mundo?](cade-todo-mundo/README.md) | Aulas e materiais |
| Extra | [Meu primeiro desenho no Pinta](meu-primeiro-desenho-no-pinta/README.md) | Aula e materiais; revisado no padrão da trilha em 23/11/2026; mídia/publicação pendentes |
| Poder (2D e 3D) | [Moedas no caminho](poder-moedas-no-caminho/README.md) | Aulas e materiais; revisado no padrão da trilha em 23/11/2026; mídia/publicação pendentes |
| Poder (2D e 3D) | [O segredo da cabana](poder-o-segredo-da-cabana/README.md) | Aulas e materiais; revisado no padrão da trilha em 23/11/2026; mídia/publicação pendentes |
| Poder (2D e 3D) | [A ponte apressada](poder-a-ponte-apressada/README.md) | Aulas e materiais; revisado no padrão da trilha em 23/11/2026; mídia/publicação pendentes |
| Poder (2D e 3D) | [O baú dos símbolos](poder-o-bau-dos-simbolos/README.md) | Aulas e materiais; revisado no padrão da trilha em 23/11/2026; mídia/publicação pendentes |

Depois dos dois cursos da trilha, missão, Poderes e extras abrem juntos. Promoção exige os dois cursos, a missão nas duas dimensões e um Poder distinto aplicado. O Jardim não exige um Poder nem o Cadê como pré-requisito. Existência de arquivos locais não comprova publicação.

**Revisão de 23/11/2026:** a missão, o extra do Pinta e os quatro Poderes seguem o padrão do Cadê, da Chave do Farol e da Ilha (falas, estrutura com o envio na última construção, Na tela com os verbos do palco, recados, Debinha e Dedé). O gerador comum dos Poderes e do Jardim é `qa/poder-gerador.ts`; as peças comuns dos roteiros estão em `qa/faisca-comum.ts`; o teste `qa/faisca-padrao.test.ts` confere todos.

**Partes longas divididas (24/11/2026):** antes da gravação dos Poderes, as partes com mais de 900 palavras de fala viraram duas (a pergunta com o então; o senão, os avisos e o envio). Nenhuma parte dos quatro Poderes passa de 870 palavras. Detalhes em cada README.

**Blocos (regra da dona, 29/10/2026):** antes de pedir um bloco novo, conferir o catálogo INTEIRO
da extensão (todos os `blockCatalog*.ts`, a paleta e os degraus em `blockly/blockLevels.ts`). Se o
bloco existe num degrau acima, a proposta é descê-lo para o iniciante; bloco novo só quando ele
realmente não existe. No Jogo 2D, todo `sz_g2d_*` já é `iniciante-2d` (o `initialCore.ts` é só o
recorte editorial de entrada); no Jogo 3D, o iniciante é o conjunto `INICIANTE_3D_G3D`.
Como cada Poder vem nas duas dimensões, comparar também 2D com 3D: quando a mesma ideia tem bloco
num lado e não no outro, a escolha dela é alinhar (29/10/2026: o evento "Quando começar a encostar
em algum do grupo" ganhou o par no Jogo 2D).

## Os cursos que estavam no Construtor

Registro histórico dos dois cursos-base, da missão, dos cinco Poderes e dos três extras. Para a produção atual, consulte [Construtor](../construtor/README.md).

Gênero do posto: tiro espacial. Organização conforme a [Jornada do Criador](../../jornada-do-criador.md). A trilha começa pela Nave 2D e depois transfere as regras para a Patrulha 3D.

| Papel | Curso | Autoria local |
| --- | --- | --- |
| Curso da trilha 2D | [Nave Contra Asteroides](nave-contra-asteroides/README.md) | Nove aulas reescritas, projetos progressivos, manifestos, roteiros, vozes em texto, critérios e caderno visual |
| Curso da trilha 3D | [Patrulha Espacial](patrulha-espacial/README.md) | Cinco aulas completas, projetos progressivos, manifestos, roteiros, vozes em texto, critérios e caderno visual |
| Missão 2D e 3D | [A Estação de Reciclagem](estacao-de-reciclagem/README.md) | Duas aulas (missão do posto, sem montar no vídeo), projetos por etapa, manifestos, roteiros, vozes em texto, critérios, capas e caderno visual; mídia e publicação pendentes |
| Extra | [O Jogo do Meu Jeito](o-jogo-do-meu-jeito/README.md) | Reescrito em 29/11/2026: oito aulas dentro da plataforma, com a nave e a pedra desenhadas no Pinta (Aulas 2 a 5) e levadas ao jogo no Estúdio pelas vagas de arte (Aulas 1, 6, 7 e 8), experiências com cenas novas, quizzes de previsão, manifestos, roteiros, vozes em texto e objetivos; caderno, mídia e publicação pendentes |
| Extra | [A Tartaruga](a-tartaruga/README.md) | Primeiro curso em Python (Turtle, blocos com o Python ao lado): duas aulas, projetos, manifestos, roteiros, vozes em texto, objetivos Python e caderno visual; mídia e publicação pendentes |
| Extra | [Minha primeira peça](minha-primeira-peca/README.md) | Primeiro contato com o Molda (trilha 3D): duas aulas, o bloco de Molda com a vaga de arte da peça, a peça num jogo 3D preparado, manifestos, roteiros, vozes em texto, objetivos e caderno visual; mídia e publicação pendentes |

Depois dos dois cursos da trilha, missão, Poderes e extras abrem juntos. Promoção exige os dois cursos, a missão nas duas dimensões e dois Poderes distintos aplicados. A missão não exige um Poder nem um extra. Poderes e demais extras continuam com o estado indicado no currículo. Existência de arquivos locais não comprova publicação.

## Fronteira de aprendizagem

No Faísca, a criança faz mudanças pequenas em um projeto com muitas partes preparadas. No Construtor, cria os sistemas centrais da partida: grupos, tiros, relógio de criação, movimento dos objetos, encontros, retirada, pontos, vidas e condições de vitória/derrota. Cada conquista tem uma entrada própria, montagem, teste e solução de referência.

Telas de início e resultado, estado inicial, comando de começar e mecanismo de reinício permanecem preparados. A criança aplica a guarda **Se jogando** nas regras novas e verifica o reinício completo. A construção de toda a arquitetura de telas e estados fica para a reautoria futura do Inventor, que começará sem blocos.

A personalização é de aparência. A arte vem do Blender ([docs/design/construtor-espaco-blender](../../design/construtor-espaco-blender/README.md)): cada categoria (nave, asteroide, laser e cenário) tem quatro variações com a mesma caixa, e trocar a variação não muda as regras. No 2D, as quatro opções de cada elemento vão embutidas no projeto (naves, asteroides e lasers em vetor, projetados dos modelos 3D; fundos 800 × 480 que são os próprios cenários 3D, em WebP). No 3D, a criança escolhe o modelo no bloco **Criar o objeto … com o modelo …**; as 16 peças vêm da biblioteca de modelos dos cursos. A revisão de 27/11/2026 está em [revisao-2026-11-27.md](revisao-2026-11-27.md).

## Materiais para produção

- [Pacote completo dos cursos](entregas/cursos-base-construtor-2026-11-24.zip) e [45 projetos progressivos](entregas/projetos-progressivos-construtor-2026-11-24.zip).
- [Integridade dos pacotes](entregas/arquivos.json) e [conferência dos dois cadernos](../../aulas-interativas-tecnico/qa/relatorios/construtor-base-cadernos.json).
- [Cadastro, módulos e ordem do Nave](nave-contra-asteroides/modulos.md).
- [Cadastro, módulos e ordem da Patrulha](patrulha-espacial/modulos.md).
- [Caderno visual da Nave](nave-contra-asteroides/passo-a-passo-do-projeto.pdf) e [da Patrulha](patrulha-espacial/passo-a-passo-do-projeto.pdf).
- [Contrato e evidências da produção](producao-cursos-base-2026-11-24.md).
- [Estudo e proposta aprovados](proposta-cursos-base-2026-11-24.md).
- [Seis protótipos aprovados](prototipos-base/README.md), conservados como referência.

O pacote contém textos completos para gerar voz no ElevenLabs, inclusive professora e personagens, e roteiros de gravação; não contém áudios sintetizados ou vídeos gravados. Os manifestos têm moldes de mídia. A anexação dos arquivos, a conferência no palco de gravação, a importação no Admin e a publicação são etapas de produção posteriores. Nenhuma delas é declarada executada por esta autoria.

[Chefao com resistencia](poder-chefao-com-resistencia/README.md) · [Escudo temporario](poder-escudo-temporario/README.md) · [Inimigo que atira](poder-inimigo-que-atira/README.md) · [Tiro triplo](poder-tiro-triplo/README.md) · [Troca de arma](poder-troca-de-arma/README.md)

## Níveis que não existem mais

[Mestre](mestre/README.md) · [Gênio](genio/README.md) · [Lenda](lenda/README.md)

[Todas as faixas](../README.md)
