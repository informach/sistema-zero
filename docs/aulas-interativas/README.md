# Aulas interativas

As [formações de Computação para famílias e educadores](../aulas-interativas-tecnico/computacao/formacoes.md) têm percursos próprios, oficinas por etapa escolar e simulados de mediação.

A [conferência de staging de 20/12/2026](../qa/2026-12-20-catalogos-kids-familia.md) distingue as revisões publicadas das etapas nas trilhas e das aulas que ainda aguardam gravação.

O preparatório de **educação financeira** tem [índice de revisão](../aulas-interativas-tecnico/educacao-financeira/index.html) e [projeto e materiais](../aulas-interativas-tecnico/educacao-financeira/README.md). Reúne cursos em vídeo por faixa, roteiros de gravação, apostilas ilustradas em HTML/PDF/Word, bibliotecas básica, intermediária e avançada, experiências e avaliações. O perfil Realizador atende estudantes de 18 anos ou mais. Responsáveis e educadores têm pastas próprias. OLITEF é a referência interna do preparatório. A autoria revisada e o estado da integração estão no [relatório de revisão](../aulas-interativas-tecnico/educacao-financeira/revisao/REVISAO-COMPLETA.md). Os vídeos aguardam definição do apresentador e gravação.

O preparatório de **matemática olímpica** reúne cursos, bibliotecas interativas e materiais de apoio por perfil. [Abrir a preparação Canguru, OBMEP e Mirim](../aulas-interativas-tecnico/matematica-olimpica/README.md).

Cada curso fica na pasta da sua faixa. São sete faixas, mais os pais e os professores.

```text
faisca/ · explorador/ · construtor/ · inventor/ · arquiteto/ · visionario/ · realizador/ · pais/ · professores/
  <curso ou área>/      roteiros, manifestos e materiais do curso
  bibliotecas/<área>/   as atividades de treino da faixa
arquivados/             cursos do processo anterior
```

| Pasta | Cursos |
| --- | --- |
| [Faísca](faisca/README.md) | Computação, Matemática olímpica, Educação financeira e [Criação de Jogos](faisca/criacao-de-jogos/README.md) |
| [Explorador](explorador/README.md) | Computação, Matemática olímpica, Educação financeira e [Criação de Jogos](explorador/criacao-de-jogos/README.md) |
| [Construtor](construtor/README.md) | Computação, Matemática olímpica e Educação financeira. [Jogos arquivados](arquivados/README.md#os-cursos-que-estavam-no-construtor) |
| [Inventor](inventor/README.md) | Computação, Matemática olímpica, Educação financeira e Corre, Dino! |
| [Arquiteto](arquiteto/README.md) | Computação, Matemática olímpica e Educação financeira |
| [Visionário](visionario/README.md) | Computação, Matemática olímpica e Educação financeira |
| [Realizador](realizador/README.md) | Computação, Matemática olímpica e Educação financeira |
| [Pais](pais/README.md) | Educação financeira, Computação, Matemática e os cursos para pais |
| [Professores](professores/README.md) | Educação financeira, Computação e Matemática olímpica |
| [Arquivados](arquivados/README.md) | Cursos do processo anterior que estavam na Faísca e níveis que não existem mais |

Curso novo entra na pasta da faixa dele; nada fica solto aqui. O que serve a várias faixas ao mesmo tempo (geradores, pesquisa, catálogos, conferências e a biblioteca de peças) fica em `docs/aulas-interativas-tecnico/`. O acervo histórico continua em `docs/aulas-interativas-legado/`. Os nomes dos arquivos e os endereços dos cursos na plataforma não mudam com a pasta.

| Curso | Aulas | Materiais e roteiros | Passo a passo do projeto |
| --- | --- | --- | --- |
| Cadê Todo Mundo? | 3 | [Abrir](arquivados/cade-todo-mundo/README.md) | [PDF](arquivados/cade-todo-mundo/passo-a-passo-do-projeto.pdf) |
| A Chave do Farol | 4 | [Abrir](arquivados/desafio-primeiro-jogo/README.md) | [PDF](arquivados/desafio-primeiro-jogo/passo-a-passo-do-projeto.pdf) |
| A Ilha do Farol | 3 | [Abrir](arquivados/a-ilha-do-farol/README.md) | [PDF](arquivados/a-ilha-do-farol/passo-a-passo-do-projeto.pdf) |
| Nave Contra Asteroides (arquivo) | 9 | [Abrir](arquivados/nave-contra-asteroides/README.md) | [PDF](arquivados/nave-contra-asteroides/passo-a-passo-do-projeto.pdf) |
| Patrulha Espacial (arquivo) | 5 | [Abrir](arquivados/patrulha-espacial/README.md) | [PDF](arquivados/patrulha-espacial/passo-a-passo-do-projeto.pdf) |
| A Estação de Reciclagem (missão do Construtor) (arquivo) | 2 | [Abrir](arquivados/estacao-de-reciclagem/README.md) | [PDF](arquivados/estacao-de-reciclagem/passo-a-passo-do-projeto.pdf) |
| Corre, Dino! | 13 | [Abrir](inventor/corre-dino/README.md) | [PDF](inventor/corre-dino/passo-a-passo-do-projeto.pdf) |
| O Jogo do Meu Jeito (arquivo) | 8 | [Abrir](arquivados/o-jogo-do-meu-jeito/README.md) | [PDF](arquivados/o-jogo-do-meu-jeito/passo-a-passo-do-projeto.pdf) |
| Transformando o vilão em aliado (para pais) | 7 | [Abrir](pais/transformando-o-vilao-em-aliado/README.md) | [Apostila](pais/transformando-o-vilao-em-aliado/apostila.pdf) |
| Como ajudar seu filho autista a lidar com frustrações e evitar crises (para pais, bônus) | 5 | [Abrir](pais/como-ajudar-seu-filho-autista-nas-frustracoes/README.md) | [Apostila](pais/como-ajudar-seu-filho-autista-nas-frustracoes/apostila.pdf) |
| Tecnologia para aprender a vida toda (para pais) | 8 | [Abrir](pais/tecnologia-para-aprender-a-vida-toda/README.md) | [Apostila](pais/tecnologia-para-aprender-a-vida-toda/apostila.pdf) |

Nos cursos de criação da tabela acima, cada aula inclui os seguintes itens.

- `.md`: proposta e orientações pedagógicas.
- `.manifesto.json`: conteúdo para importar no Admin.
- `.roteiro.md`: produção, notas de tela e substituições kids com personagem, frase exata e âncoras.
- `.elevenlabs.txt`: professora, aula inteira, somente falas, tags e pausas. Selecione tudo e copie.
- `.debinha.elevenlabs.txt` ou `.dede.elevenlabs.txt`: somente falas do personagem, quando houver intervenção.
- `.edicao.json`: ordem dos clipes e índice de substituições, derivados do roteiro.

Os slugs dos cursos adultos continuam com `-adulto` no Admin; as aulas conservam seus `lessonSlug`. Na importação, confira o destino e use **Vincular ao destino aberto** para a mesma aula do curso correspondente. Preserve mídias publicadas: os manifestos locais contêm moldes de vídeo/material, não os anexos remotos. O PDF é o mesmo nos dois públicos; o vídeo kids pode ter a montagem com personagens.

Veja [apoio técnico](../aulas-interativas-tecnico/README.md), [contrato de voz](../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md) e [estado da implementação](../continuity/2026-10-21-unificacao-aulas-plataforma/README.md).
