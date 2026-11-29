# Apoio técnico das aulas interativas

Os cursos têm uma única fonte editorial em [Aulas interativas](../aulas-interativas/README.md). Não há geração separada por público.

Desde 28/10/2026, os materiais ficam em `docs/aulas-interativas/<posto>/<curso>/`.
O posto vem do currículo da jornada; não é deduzido do nível técnico antigo do curso.
Cadê e os dois Faróis ficam em Faísca; Nave, Patrulha e Meu Jeito, em Construtor; Dino, em Inventor.
As demais pastas de posto têm índices de planejamento. O Jardim Secreto acrescenta duas aulas de missão, com autoria local e publicação pendente. Geradores e fontes comuns continuam nesta árvore
técnica; `qa/caminhos.ts` resolve os nomes preservados das aulas para os novos diretórios.
Os slugs, IDs e contratos de publicação não mudaram com a organização.

- [Bases do Construtor](../aulas-interativas/construtor/producao-cursos-base-2026-11-24.md): autoria completa de Nave Contra Asteroides e Patrulha Espacial, cadastros, projetos progressivos e produção.
- [Cadastro do Nave](modulos-nave-contra-asteroides.md) e [da Patrulha](modulos-patrulha-espacial.md).
- [A Ilha do Farol](modulos-a-ilha-do-farol.md): curso 3D do Faísca, três aulas sem certificado, comandos e contrato de troca das artes do Blender.
- [Conceito, investigação e construção](DESCOBERTA-GUIADA.md): vídeo conceitual, Zappy por etapa, previsão e objetivos observáveis.
- [Diretrizes pedagógicas](DIRETRIZES-PEDAGOGICAS.md): clareza, instrução completa e linguagem comum.
- [Voz ElevenLabs v4](DIRETRIZES-VOZ-ELEVENLABS.md), [formato do roteiro](ESPEC-ROTEIRO.md) e [Dedé/Debinha](AVATARES-NOS-VIDEOS.md). O **Na tela** e todas as tags da gravação automática pelo EdiAula estão na seção 9 do formato do roteiro; o padrão de referência é o Cadê Todo Mundo.
- [Briefing](BRIEFING.md), [manifesto](ESPEC-MANIFESTO.md), [plataforma](REFERENCIA-PLATAFORMA.md) e [blocos](REFERENCIA-BLOCOS-JOGO-2D.json).
- `qa/`: fontes editoriais, geradores, exportadores e testes.
- `recursos/`: fontes e geradores do Passo a passo do projeto.
- `cenas/`: especificações das experiências. `modulos-*.md` e relatórios datados preservam decisões históricas; os índices atuais estão nas pastas dos cursos.
- [Decisões da unificação](../plans/2026-10-21-unificacao-aulas-plataforma-design.md) e [continuidade](../continuity/2026-10-21-unificacao-aulas-plataforma/README.md).

## Gerar e verificar

Execute da raiz do repositório. Cadê e Farol têm roteiro de produção como fonte da fala. As bases do Construtor usam `qa/construtor-2d*.ts` e `qa/patrulha-espacial-*.ts`, unificadas por `construtor-base-gerador.ts`. Dino e Meu Jeito conservam `qa/*.conteudo.json`. Edite a fonte e regenere, sem corrigir só a saída. O antigo conteúdo JSON do Nave é histórico e não deve sobrescrever esta reautoria.

```powershell
bun docs/aulas-interativas-tecnico/qa/gerar-cade-todo-mundo.ts
bun docs/aulas-interativas-tecnico/qa/gerar-desafio-farol.ts
bun docs/aulas-interativas-tecnico/qa/gerar-construtor-bases.ts
bun docs/aulas-interativas-tecnico/qa/gerar-corre-dino.ts
bun docs/aulas-interativas-tecnico/qa/gerar-meu-jeito.ts
bun docs/aulas-interativas-tecnico/qa/gerar-falas-elevenlabs.ts
bun docs/aulas-interativas-tecnico/qa/gerar-falas-elevenlabs.ts --check
bun docs/aulas-interativas-tecnico/qa/validar-manifestos.ts
python -X utf8 docs/aulas-interativas-tecnico/validar-roteiros.py
bun test docs/aulas-interativas-tecnico/qa
bun docs/como-fazer/validar.ts
bun docs/como-fazer-adulto/validar.ts
```

O exportador `qa/exportar-projetos-finais.ts` atualiza `blocos.json` e `projeto-final.szproject.json` quando o projeto muda. Uma revisão de linguagem preserva esses projetos e os critérios de conclusão.

## Material comum

```powershell
bun docs/aulas-interativas-tecnico/recursos/cade-todo-mundo/gerar-caderno.ts
python docs/aulas-interativas-tecnico/recursos/desafio-farol/gerar-materiais.py
python docs/aulas-interativas-tecnico/recursos/nave-contra-asteroides/gerar-materiais.py
python docs/aulas-interativas-tecnico/recursos/corre-dino/gerar-materiais.py
```

O Jogo do Meu Jeito tem o pipeline próprio, com os prints do Pinta da aula: [recursos/meu-jeito](recursos/meu-jeito/README.md).

**Visual:** todo Passo a passo do projeto, novo ou refeito, segue a [receita do Passo a passo](recursos/caderno-visual/README.md), aprovada em 14/11/2026 no Cadê Todo Mundo? e no A Chave do Farol. Ela define a capa, as cores, os cards, os passos e os blocos desenhados como no Estúdio, e o texto fica num `caderno-conteudo.json`.

As saídas são `docs/aulas-interativas/<posto>/<curso>/passo-a-passo-do-projeto.pdf`. Os pipelines anteriores usam Bun, Python/Playwright e Chrome ou Edge; os dois novos cadernos do Construtor têm também o [pipeline WeasyPrint](recursos/construtor-base/README.md), com as mesmas fontes e receita visual. Os pipelines verificam fontes, imagens, cores e limites; revise visualmente os PDFs renderizados após mudanças. Não use os antigos argumentos `--adulto` ou o fluxo de traduções por trecho.

Na Aula 1 do Cadê Todo Mundo? e do A Chave do Farol, o passo a passo também mostra a plataforma: páginas "Conheça a plataforma" com prints reais da área das crianças, marcas numeradas e a legenda de cada controle, junto da parte em que a tela aparece. Fontes, captura e conferência em [recursos/guia-da-plataforma](recursos/guia-da-plataforma/README.md).

Importar é uma etapa separada: confira curso/aula de destino e preserve anexos existentes. O adaptador comum só altera `courseSlug` entre o curso canônico e seu correspondente adulto, mantendo aula, blocos, partes e critérios. A geração local não publica vídeos nem gera áudio pago.


## Ensaiar a exploração livre de Cadê e Farol

O ensaio usa os componentes e manifestos reais, na prévia de autoria. Não grava progresso de alunos. Execute na raiz:

```powershell
bun docs/aulas-interativas-tecnico/qa/exploracao/build.ts
node docs/aulas-interativas-tecnico/qa/exploracao/verify.mjs
```

O HTML fica em `.cache/experiencias-reais.html`. O verificador cobre as sete experiências, quiz, desfazer, reinício, liberdade de ordem, várias larguras e modo ampliado. Os objetivos de execução são qualificados separadamente em `packages/studio-runtime/tests/{cade-garden,farol}-browser.test.ts`, com `SZ_CHECK_CHROMIUM` apontando para o executável do Chromium/Chrome. Os dados de Antes dos protótipos ficam congelados, sem importar os manifestos novos.
