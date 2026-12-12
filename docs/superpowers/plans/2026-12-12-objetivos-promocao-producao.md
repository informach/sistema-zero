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

- [x] Comparar arquivos de runtime, Core/Studio, leitores Members, BFFs/Admin,
  manifestos/geradores e migrações com produção, mantendo a origem de cada mudança.
- [x] Identificar a base anterior aos objetivos e as integrações posteriores que
  alteram as mesmas interfaces. Separar dependência funcional de mera ancestralidade Git.
- [x] Conferir estado real de produção por leitura: aplicações, executor, bindings,
  perfil/SDK e referências editoriais. Não exportar credenciais nem projetos de alunos.
- [x] Definir o menor pacote sustentável. Se uma separação exigir adaptar o motor ao
  modelo antigo de aulas/permissões, registrar essa diferença e qualificar a adaptação
  antes de considerá-la candidata. Não promover Família/Escola por consequência silenciosa.

## 3. Candidata, compatibilidade e PR

Arquivos: fontes identificadas no inventário, testes afetados e descrição do PR.

- [x] Montar a candidata sobre main com a lista explícita de mudanças e dependências.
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

### Compatibilidade e ativação Python — achados adicionais

- Ensaios sobre a main fixada já chegaram a 357/407 commits diretos. As resoluções
  são por blob e hunk revisado, preservando as permissões e a progressão de produção.
  Esse resultado ainda não passou por tipos/testes; os arquivos gerados são
  explicitamente adiados para regeneração remota antes da qualificação.
- Os journals efetivamente aplicados em produção têm 179 entradas Members e 28
  Auth. Não substituir seus journals pelos da staging: a frente de objetivos não
  exige migração própria e há migrations exclusivas de main.
- O perfil público ativo é idêntico nos dois ambientes: `python-browser`, release
  `2026-11-28-cenarios-1`, manifesto `cd2b449386dfcc7975b29faac0a378f8ce8c4daf222ce02e6de334e721a4a07e`.
  Os 129 arquivos de execução são iguais. Os digests diferentes de configuração
  descrevem origens/históricos diferentes, não dois SDKs ativos diferentes.
- Os catálogos ativos de ambos os ambientes não anunciam nenhum compilador com
  os quatro recursos requeridos pelo novo serviço de análise. A implantação do
  código e dos namespaces em staging não comprova o funcionamento hospedado.
  Acrescentar um perfil privado de compilação, somente `execute`, sem blocos,
  categorias ou modelos de autoria; conservar integralmente o perfil público.
  Provar que esse perfil não vira uma opção no editor clássico ou Pro.
- O artefato qualificado do run 48962284911 contém a distribuição de compilação
  `a85f29329ddcabbfe707fc0c1374801cedd82db0d0692263b9d44d934491a92c`.
  Ela é distinta do fingerprint do SDK original usado nos ensaios. Extração e
  revisão de metadados são remotas; a imagem não é baixada nesta máquina.
- Após ativar o catálogo privado, exigir uma prova hospedada com projeto sintético
  usando o SDK público original, nomes livres e referência protegida, incluindo
  caso incorreto e encerramento. Não usar projetos de crianças nessa prova.

### Troca coordenada de credencial

Uma leitura de configuração imprimiu indevidamente a credencial interna do
executor. O recibo local foi sanitizado; nenhum valor foi versionado ou enviado
ao GitHub. O incidente está registrado fora do repositório, sem o valor.
A troca é pendência obrigatória antes do aceite de produção.

1. Qualificar suporte temporário a duas chaves somente no Worker. Manter a chave
   primária atual durante a transição. O retorno aos hosts fixos tenta a segunda
   apenas após 401, no mesmo endereço e prazo, sem seguir redirecionamentos.
2. Gerar nova chave sem imprimir/registrar seu valor; instalar como chave de
   transição do Worker. Inventariar todos os serviços que usam a chave antiga
   comparando em memória, sem exportar valores.
3. Atualizar as chaves primárias dos serviços na onda canônica. Acompanhar a
   retirada de todos os predecessores; os dois conjuntos funcionam nesse período.
4. Tornar a nova chave a única chave do Worker e remover a de transição. Conferir
   que a antiga recebe 401 e a nova funciona. Verificar também staging se o
   inventário detectar compartilhamento da credencial entre ambientes.

Não manter duas chaves configuradas após a manutenção, nem dois avaliadores.

### Escopo confirmado e contraprovas adicionais

- O pacote de produção adapta o avaliador novo aos serviços de aulas e missões
  atuais da main. Dez arquivos exclusivos da biblioteca/execução Família estão
  ausentes na main e ficam fora deste pacote, por lista explícita fixada aos blobs
  da candidata. A integração completa deles permanece em staging. Não promover
  suas tabelas e permissões por dependência incidental de um commit de objetivos.
- Ensaio 49017757652: 368/407 commits aplicados antes da guarda de revisão privada.
  A resolução conserva essa guarda; não acrescenta o contexto `observados` de uma
  entrega diferente, inexistente na main. O ensaio não é qualificação do produto.
- Produção consultada às 19:40 UTC: 70 seções / 506 critérios com referências
  privadas, tanto publicados quanto em rascunho, zero referências ausentes.
  Consulta somente de leitura, sem projetos ou progresso de alunos.
- Contratos remotos 49017392518 passaram, incluindo promoção privada e rotação.
  Uma contraprova adicional em 49018054218 revelou a necessidade de um propósito
  explícito `source-analysis` na política. O servidor deve rejeitar essa identidade
  como ambiente de um projeto, além de ocultá-la na interface. A correção desse
  limite de autorização está em qualificação; os catálogos intermediários que
  ainda não continham esse propósito foram removidos, sem ativação remota.
- O inventário da chave exposta encontrou oito variáveis em cinco serviços de
  produção: Members, Auth, Admin, comunidade adulta e Kids. Nenhum dos oito
  serviços consultados em staging compartilha essa chave. O recibo guarda somente
  nomes de variáveis e serviços, sem valores. A troca continua pendente.
- Candidata efetivamente baseada na main criada em
  `release/objectives-semantic-production-20261212`, commit inicial `9e635394e1`.
  Contém apenas a ordem do produtor e o teto global, preservando a barreira de
  Jornada e os nove jobs exigidos pela main. Run 49018546479: 120 testes aprovados,
  nenhuma falha. Ainda não contém o pacote semântico reconstruído.
- Run 49018282068: a contraprova de identidade privada e os contratos de rotação
  passaram. Planos recalculados conservam todas as entradas anteriores. Políticas
  com propósito privado: produção `639278c0c07d605122dd113598bb92acdaf3c016384f9ef2b72d1f62f025d3c9`,
  staging `0fb664b010858ee797cd161dea35b997957f0302a7221db3a1d25bd932e5b4db`.
  O manifesto privado é `37cfafc9dd2752b7d6344f74d7b83542dae8f29fc7c0d6f2296977965c7468da`.
  Esses arquivos estão preparados; R2, seleção de catálogo e prova hospedada ainda
  não foram executados. Não considerar o Python hospedado aceito só por esses testes.
- Reconstrução final 49019205544: 407/407 commits, nenhum conflito pendente,
  `APPLIED_NOT_QUALIFIED`. Patch aplicado na candidata sobre main; dez arquivos
  exclusivos da biblioteca Família permanecem fora. Nenhuma migration adicionada
  ou alterada. A ordem do produtor no YAML foi conciliada preservando o bootstrap
  e os jobs atuais da main.
- A candidata reconhece a etiqueta de Multiplayer presente nos metadados imutáveis
  do compilador privado. Isso não publica o SDK de execução desse recurso: o perfil
  público continua igual, e a política recusa o compilador como ambiente de projeto.
  O carregamento do catálogo exato também será testado contra a candidata.
- Derivados intermediários ainda precisam de regeneração remota. Dois módulos
  gerados trazem espaços finais da geração anterior; não editar esses bytes à mão.
  Tipos, configuração privada e geração seguem para jobs próprios no GitHub antes
  da imagem e do CI completo. Não há aceite ou implantação de produção neste estado.
