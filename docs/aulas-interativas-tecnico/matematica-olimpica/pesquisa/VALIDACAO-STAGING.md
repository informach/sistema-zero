# Cadastro e testes iniciais em staging: 12/12/2026

**Registro da primeira etapa.** O estado atual está em [Matemática publicada em staging](PUBLICACAO-STAGING.md). Os números e impedimentos abaixo documentam o cadastro inicial, anterior à autorização de publicação.

**Claim:** preparação matemática cadastrada em rascunho, organizada nas sete faixas da matriz e disponível para teste interativo da equipe no Admin. Pais/responsáveis e professores/educadores têm cursos e trilhas separados.

**Executed:** 12/12/2026. Horários de conferência e URLs reais estão em [cadastro-staging.json](cadastro-staging.json) e [teste-staging.json](teste-staging.json).

**Verdict: PASS para cadastro e teste da equipe em staging.** O CI integral do monorepo continua seguindo seu fluxo; não é apresentado como aprovado. A implantação manual foi expressamente autorizada pelo usuário nesta conversa.

## Resultado e acesso

Abrir a [matriz de trilhas](https://admin-staging-f8fe.up.railway.app/admin/faixas/matriz), linha **Matemática**, e escolher a faixa. Nos itens, os links **Abrir curso e aulas** e **Testar atividades da biblioteca** levam ao conteúdo correto. Dentro da biblioteca, **Testar atividade** abre os controles; é possível escolher a etapa e usar **Conferir esta etapa** ou **Reiniciar teste**.

| Cadastro conferido | Quantidade |
|---|---:|
| Cursos de alunos / mediação | 7 / 2 |
| Aulas / partes de vídeo planejadas | 253 / 1.214 |
| Bibliotecas de prática / avaliações | 21 / 16 |
| Atividades de prática / provas completas | 2.812 / 16 |
| Prévias editoriais prontas e atuais | 2.828 |
| Anexos de apoio associados aos cursos | 32 |
| Trilhas de alunos / mediação | 7 / 2 |

As bibliotecas foram importadas em 107 arquivos, conservando as identidades do acervo. As oficinas avulsas já presentes nas bibliotecas não foram duplicadas. Os simulados compartilhados conservam as mesmas referências; a escolha da prova depende da escolaridade/matrícula. Faísca tem formação de base, sem simulado competitivo obrigatório.

Cada curso tem `publicacao-staging.json`; cada faixa de aluno tem `bibliotecas/cadastro-staging.json`. Esses recibos contêm os IDs reais e os acessos. As capas são públicas; os apoios são objetos privados, conferidos por hash após o envio. Resoluções reservadas não foram anexadas como consulta pública antes das provas.

## Command, exit code e output summary

Comandos executados na worktree `sistema-zero-matematica-staging-20261212`, salvo o diretório de pacote indicado. Logs operacionais ficam em `.cache/matematica-staging/`.

| Verificação | Command | Exit code / Output summary |
|---|---|---|
| Cadastro retomável | `bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/cadastrar-staging.ts <ação>`: `area`, `courses`, `materials`, `libraries`, `previews`, `tracks`, `audit` | 0 nas etapas concluídas e retomadas; recibos confirmam 9 cursos, 253 aulas, 107 importações e 9 trilhas |
| Versões reais das bibliotecas | Mesmo script, ação `native-audit` | 0; 37 bibliotecas, nenhuma prévia desatualizada entre as 2.828 |
| Emissão dos recibos | `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/registrar-cadastro.py` | 0; confere contagens e prontidão antes de escrever os recibos |
| Regressões do Admin | Em `packages/admin`: `bun --no-env-file test tests/activity-try.test.ts tests/activity-interaction-editor.test.tsx tests/activity-manifests-ui.test.ts` | 0; 14 testes, nenhum reprovado |
| Contratos e fonte matemática | `bun --no-env-file test docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts` | 0; 4 testes, 4.412 verificações, nenhum reprovado |
| TypeScript Admin | Em `packages/admin`: `bun node_modules/typescript/bin/tsc --noEmit --pretty false` | 0 após corrigir a declaração de módulo da fixture; log `types-admin-test-corrigido.log` |
| Biome integral | `bun run ci --diagnostic-level=error --max-diagnostics=10` | 0; 27.429 arquivos sem erro; log `biome-delivery.log` |
| Navegador real | `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/conferir-cadastro-staging.py` | 0; 19 verificações, nenhum erro JavaScript de página |

## Automated Coverage

**Support detected:** sim: Bun, testes isolados de interface e Playwright. O workflow `.github/workflows/ci.yml` continua sendo o gate completo de build, banco, E2E e deploy automático.

**Specs adicionados:** `packages/admin/tests/activity-try.test.ts`, com fixtures de handlers e bundle. Cobrem a recusa da leitura não autorizada, projeção sem solução/proveniência, conferência pela definição salva, versão antiga, etapa de outra variante, gabarito no comando, estado inválido, excesso de bytes e rascunho arquivado. O grafo de 503 módulos do cliente foi conferido sem avaliador nem catálogo privado. A avaliação acontece exclusivamente no servidor; o modo de teste não recebe dependência de escrita de tentativa ou progresso.

**Required flows:** cadastro/importação (`existing-e2e`, APIs reais de autoria), matriz e navegação para biblioteca (`existing-e2e` no script de staging), conferência de respostas/representações (`existing-e2e` real), publicação e progressão de aluno (`blocked` para esta entrega: rascunhos, mídia final e revisão editorial pendentes).

## Browser Evidence

**Dev server URL:** ambiente remoto `https://admin-staging-f8fe.up.railway.app`, após implantação manual. Nenhum mock foi usado na rodada real.

**Flows tested count:** 19 verificações: matriz com sete trilhas; os nove cursos com as contagens corretas de aulas; navegação da trilha à biblioteca; resposta numérica incorreta e correta; alternativa correta; justificativa registrada para análise humana; cinco peças na mesma fila; reinício após recarregar a página; laboratório; etapas do simulado; acesso anônimo recusado com 401.

**Viewports tested:** 1.440×1.000 e 390×844. Os nove cursos e o painel de peças foram conferidos sem transbordamento horizontal da página. A matriz conserva a rolagem interna prevista para tabelas em telas estreitas.

**Authentication method:** sessão real da equipe, em Chrome já autenticado no Admin. A consulta anônima usou um contexto de requisição separado, sem cookies. Não foram criados alunos nem gravadas tentativas.

**Screenshot paths:** `.cache/matematica-staging/ui/matriz.png`, `<perfil>-curso.png`, `<perfil>-curso-mobile.png`, `biblioteca.png`, `numero-conferido.png`, `pecas-mobile.png` e `laboratorio.png`, na worktree da execução. As capturas são evidências locais; o relatório de navegação versionado é [teste-staging.json](teste-staging.json).

**Performance:** o relatório registra tempo observado até os controles de cada caso ficarem disponíveis, em navegação real. Houve também uma rodada anterior ao ajuste do reinício. Sem limitação artificial de CPU/rede e com cache de navegador, esses dados não são um benchmark controlado nem prova universal de desempenho.

## Implantação e limites

Members e Auth foram implantados na ordem da barreira canônica, com verificação de prontidão e retirada das versões anteriores, no SHA `d12435b886e6dafbce33063e56cc891ac08095f9`. Kids e Família receberam esse mesmo código. O modo de teste final do Admin foi implantado a partir de `bac3dc8e8d60b334667bd3359e97f84a0f833ece`, deployment `c9fd3f46-a982-4a7b-9343-df9ec554aca1`; a versão anterior do Admin foi retirada. O relatório de navegador final foi executado depois dessa implantação.

**Warnings:** as primeiras tentativas de importação encontraram o contrato anterior do serviço; foram retomadas depois da implantação. Uma perda de vínculo da chave operacional interrompeu lotes; o acesso foi restabelecido com a mesma chave da máquina e os recibos impediram duplicações. A fixture de bundle recebeu a declaração de módulo necessária ao TypeScript. Esses incidentes foram resolvidos; os logs históricos não são apresentados como resultados finais.

**Errors:** nenhum erro pendente encontrado nas verificações desta entrega. O resultado integral do CI remoto ainda depende da fila e não é substituído por essas verificações.

**Blocked flows:** vídeos finais e voz ElevenLabs definitiva ainda não foram produzidos; o avatar continua entre Helena e Júlio. Não houve matrícula, ensaio com estudantes, aprovação editorial por outra pessoa ou publicação para alunos. O teste da equipe confere etapas isoladas e não reproduz licença, tentativa persistida, premiação, cronômetro ou nota oficial. A aplicação real do simulado mantém a política reservada do player.
