# Limpeza de cenas sem uso — plano e estado atual

A staging avançou para 65b216fb7 com o acompanhamento parental da outra frente. A inconsistência [profileId]/[id] que impedia iniciar o Next foi corrigida por essa própria frente; nenhuma correção duplicada foi publicada. Paridade novamente aprovada. Foi preservado o orçamento de 120s exclusivamente no beforeAll de migração do fixture avatar da staging, necessário ao histórico adicional dela; asserções, proteção de clientes e runtime permanecem iguais. Essa adaptação de staging foi revisada e congelada no verificador, sem alterar a candidata de produção.

## Estado

A candidata final do PR312 é b9e8dd2bc5402f82765064cdba61e8d4bbba98cc. CI oficial [46801183949](https://github.com/informach/sistema-zero/actions/runs/46801183949) aprovado nos 17 grupos; plano Railway [46801183956](https://github.com/informach/sistema-zero/actions/runs/46801183956) aprovado, vazio e sem alterações destrutivas. A limpeza e a correção CORS ainda não foram publicadas.

Todo o código funcional correspondente já está na staging. A correção dos três fixtures de banco foi integrada pelo PR316, merge 21589713cf5025287d6db9eb66d66b6e3666fd05, preservando os fixtures adicionais da frente de Famílias. A implantação da staging ainda pode estar atrás de sua branch. O checkout limpo de integração é C:/Users/tocha/projects/sistema-zero-staging-parity; os 54 commits e o WIP do checkout compartilhado permanecem preservados.

## Escopo concluído no código

- [x] Conferir todos os 84 manifestos atuais da staging, incluindo as oito cenas novas de Meu Jeito e suas 24 previsões.
- [x] Consultar aulas ativas/arquivadas, rascunhos/revisões, tentativas/progresso e snapshots dos dois ambientes; conexão readonly, SELECT limitado a três segundos e recusa de truncamento, sem dados de identidade de alunos.
- [x] Preservar copy-vs-original e lives por uso real. Retirar 29 cenas e três quizzes sem vínculo, 50 comandos e seis conexões exclusivos, seletores/DTOs/motor e componentes privados sem consumidores.
- [x] Manter 52 cenas e 67 previsões. Preservar leitores dos estados já guardados e controles compartilhados ainda usados. Remover geradores, prévia Jardim e autoria antigos substituídos, sem aliases, stubs ou flags que reabram a versão retirada.
- [x] Atualizar as provas genéricas Kids para cenas mantidas, conservando verificações de HUD, toque, controles acessíveis e relógio; retirar somente provas exclusivas das cenas aposentadas.
- [x] Sincronizar fontes/roteiros/derivados dos dois cursos e o inventário derivado do repertório. Manter 63 manifestos produtivos; nenhuma importação ou publicação de curso.
- [x] Integrar o mesmo código à staging, preservando Famílias/Escolas, seus fixtures adicionais e o corpus editorial maior.
- [ ] Concluir CI oficial final, promoção canônica e aceite publicado da limpeza e CORS.
- [ ] Registrar recibos finais e sincronizar documentação remota.

## IDs retirados

Cenas: aim, axis-z, camera, camera-3d, circle-collision, contact, cooldown, delta-time, diagonal, enemy-type, entity-state, fill-stroke, frames, group-loop, hold-vs-press, mesh, motion-amount, onion-skin, pick-ray, pixel-vector, pool, published-copy, same-rules-new-skin, shading, sheet-vs-sprite, symmetry, tilemap, two-clocks e unique-names.

Quizzes: jardim-height, jardim-memory e jardim-view.

## Qualificação

- R2: [46705622416](https://github.com/informach/sistema-zero/actions/runs/46705622416), catálogo idêntico e hashes dos arquivos novos verificados.
- Quarto: [46720918526](https://github.com/informach/sistema-zero/actions/runs/46720918526), 178 testes, seis consumidores tipados e build; [46725290978](https://github.com/informach/sistema-zero/actions/runs/46725290978), cinco percursos e 120 assets privados, sem escrita.
- Kids: [46768137826](https://github.com/informach/sistema-zero/actions/runs/46768137826), tipos, 1.723 testes e estilo.
- Autoria: [46788204728](https://github.com/informach/sistema-zero/actions/runs/46788204728), 1.022 testes Docs, 3.545 Core, 1.369 Blockly, tipos Studio, 51 manifestos sem avisos, 305 clipes/63 aulas sem erro e estilo integral.
- Staging/autoria: [46787666381](https://github.com/informach/sistema-zero/actions/runs/46787666381), 1.232 testes; prévia antiga Jardim retirada pelo PR315.
- Repertório: [46789418710](https://github.com/informach/sistema-zero/actions/runs/46789418710), 2.870 testes Arquipélago, tipos/build e navegador com IndexedDB, conflito, duas abas, física e construção. Somente a fonte Meu Jeito mudou; 128 atividades preservadas.
- CORS: [46764390386](https://github.com/informach/sistema-zero/actions/runs/46764390386), Comunidade → Kids → Comunidade → Kids com cache normal e R2 real: quatro GET200, conteúdo idêntico, origem correta, URLs distintas entre aplicativos e estáveis dentro de cada aplicativo; nenhuma escrita.
- Banco Members: [46799385324](https://github.com/informach/sistema-zero/actions/runs/46799385324), estilo/tipos e 572 testes reais aprovados. Três suítes agora possuem bancos descartáveis separados; restauração usa a posição livre5 com índice único real. Proteção contra clientes conectados e asserções preservadas; nenhum runtime alterado. A prova complementar [46801182652](https://github.com/informach/sistema-zero/actions/runs/46801182652) passou em toda a seção SQL canônica: Fiscal, Payments, Messaging, entregas Python, Members, Pensa, Referrals, preço anual, separação comercial, Helpdesk, Marketing e Auth; zero falhas. Todos os pré-requisitos foram conservados e o Chromium exato do Pensa foi instalado no runner. Não substitui o CI oficial.

O CI anterior 46790493784 passou nos 16 grupos especializados e nas suítes gerais anteriores ao banco, mas falhou em dois fixtures SQL; por isso não foi promovido. A candidata final altera quatro fixtures e metadados, sem mudança adicional de runtime. A nova rodada integral é obrigatória; a prova SQL complementar não a substitui.

Última consulta readonly: 297/304 cursos em produção/staging, zero referências aos IDs retirados, nenhuma escrita ou alteração de cargas/metadados. O recibo current-usage-gate.json será renovado antes da promoção.

## Próximos passos

1. Exigir o CI oficial integral na candidata exata; prova SQL complementar já aprovada; conferir paridade com a staging atual e repetir as consultas readonly de uso.
2. Fazer merge normal do PR312, exigindo a árvore aprovada. Publicar Members/Auth pelo controlador canônico e conferir Jornada4 e preservação das casas, sem escrever dados.
3. Publicar Arquipélago API, Gateway, Kids, Comunidade e Admin pelo mesmo controlador; aguardar saúde e retirada dos predecessores.
4. Repetir o aceite publicado Comunidade/Construir e Kids/Meu quarto com cache normal, sem comprar, posicionar ou salvar peças; verificar modelos carregados e erros de console.
5. Registrar os recibos finais e sincronizar estes documentos com a staging por integração normal, preservando as frentes concorrentes. Não considerar o aceite Kids concluído antes dessa repetição.

## Restrições e referências

Nenhum processo pesado local; execução somente no GitHub. Checkout compartilhado, aba Pinta com trabalho não salvo, campanhas, certificados, Jornada4 e distribuição Python preservados. Nenhuma migração SQL de produto, edição ou publicação de cursos nesta entrega. Code-only: os leitores históricos necessários à continuidade de dados guardados não são uma segunda interface de autoria.

Auditoria: ../../.audits/architectural-analysis-2026-12-01-cenas-manifestos.md. Recibo público: ../qa/scene-cleanup-20261201/candidate-qualification.json. Política completa de uso: ../qa/scene-cleanup-20261201/usage-policy.json. Dados privados: .cache/scene-cleanup-20261201 e .cache/morada-trofeus-20261201.
