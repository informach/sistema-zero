# Etapa 2: laboratório do Multiplayer no editor (06/12/2026)

Branch `feat/multiplayer-etapa2-editor-20261206`, criada a partir da staging local `74fc31710c`. Worktree em `D:/sz-mp-extensao-20261205`. Não houve push para a staging, PR nem deploy.

## Decisões dela que esta etapa segue

1. O kernel WASM qualificado fica **versionado no repositório**, com o hash no nome. O CI confere que ele é igual ao do build reproduzível, e os apps o servem numa rota fixa.
2. As regras dos motores JavaScript são compiladas **no navegador**. O Python fica para a Etapa 4, por uma rota no studio-runtime.
3. Durante a construção, a extensão aparece **só para a equipe** (superadmin, admin e staff), no mesmo molde da galeria de exemplos.

## O que entrou

| Commit | O quê |
| --- | --- |
| `a9a1f0f8dc` | Kernel em `packages/multiplayer-sim/kernel/multiplayer_sim-<hash>.wasm` com `committed-kernel`. O `sync-kernel.mjs` copia o kernel para o `public/multiplayer` dos apps e recusa caminho fora do `public`, hash diferente do lock e mais de um arquivo. No CI, `scripts/multiplayer/committed-kernel.ts` confere a igualdade com o build. |
| `8c772cb2bf`, `594d7ff9d8`, `a03207d20b` | O compilador de regras roda sem Node: SHA-256 do Core, sem `Buffer`, e `ServerPythonParser` e `ServerPythonSyntaxError` num arquivo leve. O teste `compiler/browser-graph.test.ts` percorre o grafo e recusa módulos do Node, globais do Node e o `server.ts`, inclusive quando importado só por tipo. |
| `f9d4dff9ec` | A prop `multiplayerLab` fica fixa por instância, como `showExamples`. Kids e Família derivam o valor do papel da conta, e o playground liga com `?multiplayer-lab=1`. A loja oferece o complemento oculto só com o laboratório ligado e o perfil permitindo. |
| `b5c159cd85` | Correção herdada da integração: o registro Multiplayer do documento e o esquema do manifesto entram no grupo `studio-document-validation`. O modo Blocos estava em 21 arquivos, acima do teto de 20. O teto cru do modo Ponte foi para o mesmo do modo Blocos (medição no teste). |
| `7d7c0578b5`, `e55142f3ff` | Aba "Quatro jogadores" e o anfitrião `editorHost/`, detalhados na seção seguinte. O segundo commit traz as correções da revisão. |
| `ade4659ba7` | E2e `multiplayer-editor-lab.spec.ts` no Chromium, no Firefox e no WebKit. |

## Como o laboratório funciona

- **Quando a aba aparece:** só com `multiplayerLab` e o Multiplayer instalado. O painel é baixado sob demanda e não entra no pacote inicial.
- **Kernel:** vem de `/multiplayer/multiplayer_sim-<hash>.wasm` e é conferido pelo SHA-256 antes de qualquer sala abrir.
- **Compilação:** a primeira participação compila as regras do **snapshot gravado** (a fábrica da prévia faz o flush e salva antes) e abre a sala local num Worker. As outras três conferem que as fontes são as mesmas.
- **Descritor do motor:** declara a versão **instalada** no projeto, porque o compilador exige igualdade, e o hash do runtime que a prévia injeta. Ainda não é o inventário aprovado da publicação (MP-26/27).
- **Aparência das réplicas:** sai do catálogo de entidades das regras. O tamanho vem do primeiro colisor, e a cor distingue mundo, outros jogadores e o próprio jogador.
- **Quadros:** quatro quadros `srcdoc` só com `allow-scripts`, como a prévia, cada um com a sua execução e a ponte ligada por `bindLoadedMultiplayerFrame`.
- **Revogação:**
  - pausar, continuar, recomeçar e encerrar passam pela sala, e o recomeço revoga as execuções pela própria sala;
  - trocar de projeto, mudar as fontes, perder a autoria (observador) ou fechar a janela encerram a partida;
  - nada da sala vai para o documento.

## Motores

Só o **Jogo 2D em JavaScript** abre as quatro telas. Os demais motores e o Python mostram a frase de que ainda não abrem no editor (Etapas 3 e 4).

## Provas locais (um arquivo por processo)

| Arquivo | Resultado |
| --- | --- |
| `editorHost/labInputs.test.ts` | 5 pass |
| `editorHost/labSession.test.ts` | 12 pass |
| `editorHost/labCompile.test.ts` | 3 pass |
| `components/layout/ClassicDock.test.tsx` | 27 pass |
| `compiler/*.test.ts` (5 arquivos) | 1, 38, 6, 1 e 6 pass |
| `multiplayer/extension.test.ts` | 7 pass |
| `simulator/panel.test.tsx` | 6 pass |
| `core/i18n/index.test.ts` | 7 pass |
| `projects/__tests__/initialBundleBudget.test.ts` | 1 pass |
| `scripts/ci/multiplayer-kernel.test.ts` | 8 pass |

## CI

Run `47636733600` no ref `qa/multiplayer-etapa2-20261206-c`. O ref tem o produto até `a03207d20b` mais um commit de orquestração que nunca entra na integração. Esse commit faz duas coisas no `ci.yml`, só no ref:

- o passo dos pacotes web e serviços continua com erro, para a suíte do Estúdio não ser pulada;
- o portão dos grupos de tipos é dado como aprovado, e cada grupo é lido job a job.

**Verdes:**

| Área | Jobs ou passos |
| --- | --- |
| Tipos | `typecheck-1`, `typecheck-2`, `typecheck-3` |
| Multiplayer | `multiplayer-kernel` e o passo "Multiplayer (kernel, regras, cliente e paridade)" |
| Estúdio | "Testes do Studio com CPU disponível…" (a suíte inteira, com `initialBundleBudget` e os testes novos), "Cenários 3D" (`check:scene3d-runtime`), "Verificar IR gerada", "Conferir bootstrap portátil do Multiplayer" |
| Lint e serviços | `biome ci`, "Testes dos pacotes web e serviços" |
| E2e do Estúdio | `studio-e2e-chromium-1/2/3`, `studio-e2e-firefox` e `studio-e2e-webkit`, sem retry |
| Outros jobs | `studio-python-extensions`, `studio-storage-macos`, `arquipelago`, `molda-cenarios-e2e`, `desktop-windows`, `members-image` |

Os dois casos de `multiplayer-editor-lab.spec.ts` passaram nos três navegadores:

| Navegador | Abrir, pausar, recomeçar e encerrar | Sem a liberação do host |
| --- | --- | --- |
| Chromium | 7,7 s | 1,3 s |
| Firefox | 8,4 s | 2,4 s |
| WebKit | 8,5 s | 2,5 s |

**Reprovados, todos de outras frentes e já presentes na staging local `74fc31710c`:**

- `typecheck-0`: `members/tests/db/school-acceptance.test.ts` importa um nome inexistente do Core. A frente Escola corrigiu em `fa0c39e5fc`.
- `community-kids-e2e`: o ensaio `escola-k5-mural`, com o BFF falso recebendo os argumentos fora de ordem. Os outros 316 testes passaram. Também corrigido pela Escola em `fa0c39e5fc`.
- "Testes DB members (Postgres real)": `certificates_issued.institution_origin_sha256` não existe no banco migrado. O schema declara a coluna, mas nenhuma migration aplicada a cria. A frente Escola foi avisada.

## Revisão independente

Um agente revisou o intervalo `74fc31710c..ade4659ba7` e encontrou 8 achados.

**Corrigidos em `e55142f3ff`:**

- O Worker da sala ficava vivo quando a janela fechava durante a abertura.
- Duplo clique em Pausar, ou Recomeçar durante a pausa, derrubava a partida.
- Uma montagem revogada antes do `load` ficava pendente.
- Faltava conferir o sinal antes de ligar o relógio.
- A troca de fontes comparava formas diferentes do projeto.
- O kernel não era copiado no `next dev`, e kernels antigos ficavam no `public`.

**Registrados, sem mudança nesta etapa:**

- **Achado 3, regra de produto, decisão dela.** Com o laboratório, a equipe consegue instalar a extensão oculta num projeto nos apps. Um projeto assim que for publicado, remixado ou virar modelo de aula mostra a extensão e os blocos de regra ao aluno, porque um projeto que já declara a extensão sempre a mostra. A prévia do aluno continua recusando `mp.*`, e a aba das quatro telas continua fechada para ele.
- **Achado 5.** O hash do projeto no compilador deixou de ser incremental: monta o JSON canônico inteiro e calcula o SHA-256 em JS. Isso pesa só em projetos com materiais muito grandes. Fica para quando o compilador rodar no servidor (Etapas 6 e 7).
- **Achado 8.** O painel está em português, como o simulador. O Estúdio não expõe o idioma por um hook.

## Fora desta etapa

- **Fora do escopo:**
  - online (MP-17 a 25);
  - publicação (MP-26 a 28);
  - motores além do Jogo 2D (Etapa 3);
  - Python (Etapa 4);
  - financeiro Família (MP-09 a 13, que continua na branch de integração antiga).
- **Erro de tipo de outra frente**, já na staging local e fora deste lote: `packages/members/tests/db/school-acceptance.test.ts` importa `SchoolLearningScopeAuthority`, que não existe em `@sistemazero/core/learning-identity` (Escola).
