# Construtor(a)

[Curso de Computação • Estação da Mata](computacao/roteiros/README.md) • 14 aulas para 9 e 10 anos, com [28 práticas em sequência](computacao/nativo/modulos.md) e [as 19 habilidades anuais do 4º e do 5º ano](computacao/roteiros/BNCC.md).

[Computação • Básico](bibliotecas/computacao/README.md) • Feira das Invenções para 9 e 10 anos, com seis atividades em três rodadas e sete habilidades da BNCC Computação.

[Computação • Intermediário](bibliotecas/computacao/README.md#intermediário--oficina-da-feira) • Oficina da Feira para 9 e 10 anos, com dez atividades, 30 rodadas e onze habilidades nos três eixos.

[Computação • Avançado](bibliotecas/computacao/README.md#avançado--feira-em-cena) • Feira em Cena para 9 e 10 anos, com dez atividades, 30 rodadas e dez habilidades nos três eixos.

[Educação financeira](educacao-financeira/README.md): curso em vídeo para 9 a 10 anos, com relações entre imagens, tabelas e contas, três bibliotecas de prática e simulado.

O preparatório de **matemática olímpica** reúne cursos, bibliotecas interativas e materiais de apoio por perfil. [Abrir a preparação Canguru, OBMEP e Mirim](matematica-olimpica/README.md).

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

[Todos os postos](../README.md)
