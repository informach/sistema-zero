# Objetivos por lógica — preparação da promoção para produção

Execução inline, com `writing-plans` e `executing-plans`, sem subagentes.
Desenho aprovado pela Helena em 12/12: preparar uma candidata própria, revisar
dependências e migrações, corrigir a ordem do produtor de missões, qualificar no
GitHub e promover pelo controlador canônico. Nenhuma aprovação de outras frentes
é presumida por compartilharem a staging.

**Objetivo:** entregar uma candidata revisável e qualificada para os objetivos
JS/Python, preservando os direitos de acesso, projetos e progresso existentes.

**Arquitetura:** fixar o código já qualificado em staging, separar o inventário de
dependências do pacote final e manter um único controlador de produção. Quando
selecionado, o produtor Arquipélago deve estar saudável com o predecessor retirado
antes do Members novo. Members → Auth → aplicativos mantém a barreira canônica.
O executor promove a imagem efetivamente qualificada; o catálogo recebe somente
um plano próprio para os dados reais de produção, caso uma atualização seja necessária.

**Tecnologias:** Git, GitHub Actions, Bun 1.3.11, controlador Node/TypeScript,
Railway e Worker/Containers Cloudflare.

**Especificação:** sequência aprovada na conversa; contratos operacionais em
`.railway/README.md`; evidência da implementação em
`2026-12-06-objetivos-semanticos.md`.

## Restrições globais

- Testes, tipos, compilação, geração, navegador e containers somente no GitHub.
  Localmente: Git, revisão, formatação pontual e leitura operacional limitada.
- Worktree isolada `D:/sz-objectives-production-20261212`, branch
  `ops/objectives-production-preflight-20261212`, base fixada em `1091ae23d9`.
- Código funcional qualificado `0c71fe7ff6`; produção `main` observada em
  `16a89d7913`. A staging remota continua avançando por outras frentes.
- Preservar a ordem de autorização, revisão, isolamento e limpeza do avaliador.
  Não reinstalar o grader nominal antigo nem adivinhar o resultado do aluno.
- Nenhum deploy, merge em main, migração ou atualização editorial é efeito do
  inventário. O pacote final exige qualificação e plano próprios antes de promoção.
- Não reaplicar o SQL da staging em produção. IDs, versões e conteúdo podem diferir.
- Resultado desconhecido de POST não é repetido. ACKs conhecidos continuam sendo
  acompanhados; falha de retirada do produtor impede ativar Members/Auth/apps.
- Meta de 15 s para os cinco objetivos 3D ainda não atingida: mediana nativa 29.926 ms.

## 1. Controlador de produção: produtor antes do consumidor

Arquivos: `scripts/ci/production-release.mjs`,
`scripts/ci/production-release.test.ts`,
`.github/workflows/objectives-production-preflight.yml`, `.railway/README.md`.

Interface preservada: `runProductionRelease(input, ports)`. A seleção explícita
continua usando `services`; nenhum novo destino, segredo ou flag de liberação.

- [x] Acrescentar regressões da ordem: retirada de Arquipélago antes de POST Members,
  Auth antes de Admin, um único POST por serviço independentemente da ordem do CSV.
- [x] Acrescentar contraprovas: retirada/ACK desconhecido/prazo do produtor impedem
  POST Members/Auth/Admin; falha posterior do backend impede aplicativos.
- [x] Executar regressões no GitHub contra a fonte anterior e conferir a falha real.
- [x] Extrair a operação existente de disparar/acompanhar fase para uma função local
  única. Executar a fase Arquipélago antes de `runKidsJourneyRollout`; removê-lo da
  lista posterior. Conservar os 175 min totais e os 60 min por fase de aplicativos.
- [x] Executar os testes completos do controlador, portas de produção e contrato
  YAML no GitHub; conferir Biome pontual e diff antes do commit.

## 2. Inventário próprio e decisões de dependência

Arquivos: relatório nesta pasta e recibos operacionais em diretório externo no D:.
Fontes: commits `main`, candidata fixada e fontes dos deployments ativos.

- [ ] Comparar arquivos de runtime, Core/Studio, leitores Members, BFFs/Admin,
  manifestos/geradores e migrações com produção, mantendo a origem de cada mudança.
- [ ] Identificar a base anterior aos objetivos e as integrações posteriores que
  alteram as mesmas interfaces. Separar dependência funcional de mera ancestralidade Git.
- [ ] Conferir estado real de produção por leitura: aplicações, executor, bindings,
  perfil/SDK e referências editoriais. Não exportar credenciais nem projetos de alunos.
- [ ] Definir o menor pacote sustentável. Se uma separação exigir adaptar o motor ao
  modelo antigo de aulas/permissões, registrar essa diferença e qualificar a adaptação
  antes de considerá-la candidata. Não promover Família/Escola por consequência silenciosa.

## 3. Candidata, compatibilidade e PR

Arquivos: fontes identificadas no inventário, testes afetados e descrição do PR.

- [ ] Montar a candidata sobre main com a lista explícita de mudanças e dependências.
- [ ] Qualificar a troca executor/backend/produtor com protocolos anteriores e novos,
  incluindo tratamento de indisponibilidade, retirada e ausência de gravação indevida.
- [ ] Executar CI completo e qualificação da imagem exata no GitHub; gerar plano
  próprio de infraestrutura e conferência de migrações por ambiente.
- [ ] Abrir PR para main com escopo, provas, ordem de implantação e limites reais.
  Registrar qualquer dependência que exceda a autorização desta frente antes do merge.

## 4. Publicação e aceite

- [ ] Conferir plano aprovado, SHA, configuração e ausência de deploy concorrente.
- [ ] Publicar imagem qualificada e serviços na ordem comprovada, com recibos e
  retirada dos predecessores. Não anunciar conteúdos ou liberar ferramentas por essa operação.
- [ ] Aplicar apenas eventual plano editorial próprio de produção, com backup/CAS
  e comparação dos campos públicos; preservar matrículas, conclusões e recompensas.
- [ ] Conferir criação/verificação/salvamento/reabertura, acessos por curso e equipe,
  Kids/adulto, Python/JS, erros e tempos medidos. Registrar evidência e atualizar este plano.

## Estado observado na preparação

Leitura Railway de produção: todos os serviços retornados saudáveis, nenhuma
operação pendente. Members/Auth ativos na fonte `c2daf84abf`; Admin/Kids/adulto
na fonte `1425773742`. Esses deployments não substituem o inventário de main.
Nenhuma mutação de produção realizada nesta preparação.

### Evidências de 12/12 — preparação

- RED da ordem: 49007250731, quatro falhas novas e 91 testes existentes aprovados.
  GREEN da ordem: 49007509056, 95 aprovados.
- RED do prazo externo: 49007714504, seis falhas novas. GREEN 49007929228:
  116 testes aprovados, nenhuma falha, além do inventário. A barreira compartilhada
  aceita prazo externo finito e nunca amplia seu teto de 140 min; produção limita
  esse prazo aos 175 min da onda completa.
- Inventário Git 49007929228: 14.146 arquivos divergentes; 393 tocados diretamente
  pela frente. Desses, 53 já divergiam antes e 59 também receberam integrações.
  Nenhuma migration foi alterada diretamente pela frente. O delta completo tem
  154 entradas novas no journal Members e 33 no Auth; dois identificadores de
  migrations da main estão ausentes no journal staging. Esses números descrevem
  fontes Git, não migrações efetivamente pendentes no banco.
- Ensaio 49008321769: oito commits diretos aplicados sobre main antes do primeiro
  conflito em `ac396ebc4`. Os dois conflitos são contexto anterior de Família/skills,
  não novas exigências da gramática de identificadores. Resolução revisada em
  `scripts/release/objectives-backport-resolutions.json`, fixada aos blobs anteriores
  exatos e aos quatro ajustes semânticos originais. Novo ensaio em andamento;
  nenhum arquivo de produção foi substituído por esse resultado.
- Worker de produção observado às 18:11 UTC: versão única
  `19ab5cd7-d050-47c7-8026-8f2cbdc013fc`, 100% do tráfego. Ainda sem os namespaces
  privados de análise de fonte e curadoria SDK. A promoção precisa acrescentá-los
  com a imagem qualificada, conservando os demais bindings e valores do ambiente.
