# Objetivos por lógica — promoção para produção

Autorizado pela Helena em 12/12/2026. Execução inline, sem subagentes.
Checkpoint de desligamento, pedido pela Helena em 13/12, 05:08 UTC: trabalho
interrompido após salvar e integrar a candidata. Publicação retida até terminar
a qualificação; nenhum deploy de produção foi iniciado nesta etapa.
O SDK imutável de produção foi enviado ao R2 e ao bucket de qualificação,
sem ativação dos seletores de produção. Exigir ainda recibo próprio do envio
da distribuição integral de staging antes de selecionar seu catálogo.
**Nenhum aplicativo ou Worker de produção publicado por esta onda até este checkpoint.**

## Retomada após o desligamento

Não reiniciar o levantamento nem repetir testes já concluídos. Consultar primeiro
os resultados dos workflows abaixo: eles continuam no GitHub sem este computador.
O CI de staging pode concluir sua onda automática de aplicativos; conferir seu
recibo. Isso não publica o Worker nem ativa a política Python nova.

| Fonte ou prova | Estado no desligamento |
| --- | --- |
| Main atual | `7615936275d2624e5bcfe1278810a6abf332cab8`; PR350/351 integrados |
| Candidata do PR352 | `5348e5f0bcad94a41a180f7a0d80d746f1e78c1b`; código enviado nas branches `fix/python-runtime-transfer-20261213` e `fix/runtime-input-frames-20261213` |
| Código integrado em staging local/remota | `bc87c99e8aa13212f9f4b4669aa454eb39326c82`; o commit de desligamento posterior altera somente este documento |
| CI integral da candidata | [49069441094](https://github.com/informach/sistema-zero/actions/runs/49069441094), em execução |
| Plano Railway da candidata | [49069441039](https://github.com/informach/sistema-zero/actions/runs/49069441039), aprovado |
| Imagem nativa da candidata | [49069436359](https://github.com/informach/sistema-zero/actions/runs/49069436359), em execução |
| Imagem nativa integral de staging | [49069710075](https://github.com/informach/sistema-zero/actions/runs/49069710075), em execução, origem `bc87c99e8a…` |
| CI do código de staging | [49069710067](https://github.com/informach/sistema-zero/actions/runs/49069710067), pendente/em execução; consultar também o CI do commit documental mais recente |
| Regressão de entrada final | [49069278693](https://github.com/informach/sistema-zero/actions/runs/49069278693), 22 testes / 240 expectativas / zero falhas |
| Mesma regressão em staging | [49069708763](https://github.com/informach/sistema-zero/actions/runs/49069708763), consultar o resultado final |
| Montagem adaptativa anterior | [49069052621](https://github.com/informach/sistema-zero/actions/runs/49069052621), aprovada: dez corretas, três renomeadas e três de cada controle negativo |
| Diagnóstico da montagem definitiva | [49069432019](https://github.com/informach/sistema-zero/actions/runs/49069432019), em execução; não substitui a imagem nem a matriz oficial |

Perfis definitivos: produção `e2a6c9fd37ab0ecd6247d5694f232ef7633eace7289a90a9477760159d534bd4`;
staging `4ba7cd336efdecb932cddbd1622e91982d219fb56458ff8c7896fb5f350c5b8e`.
Geração somente no GitHub: produção `49069280877`, staging `49069372520`.

Próximos passos obrigatórios:

1. Ler os resultados e os recibos dos runs, sem baixar as imagens para esta máquina.
   Se falharem, corrigir a causa; não reutilizar matrizes reprovadas ou montagem diagnóstica.
2. Quando cada imagem passar, executar `objectives-gameplay-diagnostics.yml` nela,
   `native_image=true`, `qualification=true`: vinte amostras corretas e três por
   controle, 32 no total. Vincular cada amostra ao ID exato da sua imagem.
3. Exigir CI integral e plano do PR352, fazer merge commit sem bypass e conferir
   igualdade de árvore. Confirmar que staging conserva o mesmo código e as outras frentes.
4. Recriar somente as credenciais operacionais temporárias necessárias pelo CLI,
   sem imprimir valores. As cópias do GitHub foram removidas para o desligamento;
   não há publicação Cloudflare em andamento. A chave nova e o backup da antiga
   continuam cifrados pelo Windows no diretório externo abaixo. A chave de staging
   deve ser relida das variáveis atuais; o OAuth Cloudflare precisa estar vigente.
5. Qualificar a main nova num Worker temporário próprio pelo operador canônico,
   com prova hospedada fria aprovada. As tentativas anteriores falharam; o sucesso
   diagnóstico aquecido não é aceite. Os dois Workers reprovados e suas quatro
   aplicações foram removidos com propriedade/versão verificadas.
6. Só então seguir a sequência de publicação e rotação abaixo: Worker compatível,
   oito variáveis em cinco consumidores com `skip-deploys`, onda canônica dos seis
   serviços, ativação BB/hosts e onda Members/Auth; prova hospedada, chave nova
   primária, remoção da transitória e recusa comprovada da antiga. Rotação ainda
   não iniciada: não declarar concluída a promoção sem fechá-la.
7. Em staging usar a imagem integral e o SDK `a0ab…` / manifesto `b874…` / política
   FB, preservando o restante da plataforma. Conferir envio R2 antes do seletor,
   Worker, prova hospedada e ativação conjunta de política/hosts. A nova onda
   Members/Auth deve usar CI completo; não repetir só o job de deploy.
8. Registrar recibos reais no plano, integrar a ancestralidade final de main em
   staging sem trocar arquivos mais novos, atualizar staging local e remover os
   recursos e secrets temporários próprios. Não publicar cursos ou editar progresso.

Estado detalhado e recibos operacionais sem valores de credenciais:
`D:/sistema-zero-backups/objectives-20261212/production-preparation/state.json`.
Nesse diretório estão `secure-cli.ps1`, `runtime-ops.ps1`, os planos de variáveis,
os inventários readonly e os arquivos `.clixml` cifrados. Nunca versionar os
arquivos de credenciais, imprimir `variable list`, cabeçalhos ou autenticação do Wrangler.
As evidências baixadas pequenas estão em
`D:/sz-objectives-production-candidate-20261212/output/production-preflight/`.

Worktrees próprias: candidata em `D:/sz-objectives-production-candidate-20261212`;
integração em `D:/sz-objectives-stage-transfer-20261213`; plano em
`D:/sz-objectives-stage-production-sync-20261213`; staging local em
`C:/Users/tocha/projects/sistema-zero-staging`. A pasta raiz
`C:/Users/tocha/projects/sistema-zero` contém trabalho de outra frente: não
resetar, trocar branch ou incluir seus arquivos neste pacote.

Nenhum teste, build, Docker ou navegador pesado deve rodar localmente. Somente
Git, arquivos exatos e consultas operacionais leves. Não há processo local desta
frente necessário para os workflows continuarem após desligar.

## Pacote e continuidade

Candidata: `release/objectives-semantic-production-20261212`, reconstruída sobre
main `16a89d791394995343b71daf4e5e147369e3d9bf`. PR de revisão:
https://github.com/informach/sistema-zero/pull/350, mesclado em
`16cc7f338b894e55aa072d82c7436b0ab3d806c2`. Árvore idêntica à origem aprovada
`773bad6eacfe2281801dda23e4a8dcb93e112fc8`.

O avaliador semântico único atende aulas e missões atuais e a autoria futura.
Aceita nomes livres com lógica coerente, usa referências privadas, observa a
instância realmente executada e cancela contextos invalidados. Não altera cursos,
projetos, progresso, permissões ou conteúdo editorial durante a publicação.

Os 407 commits diretos foram conciliados. Dez arquivos exclusivos da biblioteca
Família, ausentes na main, permanecem em staging. Nenhuma migration adicionada ou
alterada: produção conserva o bootstrap V1 da Jornada e suas 179 migrations Members.
Não copiar o journal de staging. Não promover o restante da plataforma Família.

Preservados os contratos do executor que já existiam na staging: documentos Python
com COEP próprio para Firefox; espera pelos modelos 3D da Cena Viva; valor real
observado na coluna “Aconteceu” do Construtor. As partes de interface das outras
frentes continuam em staging. A ordem canônica exige o produtor Arquipélago
saudável e o predecessor retirado antes do Members, seguido de Auth e aplicativos.

Testes, tipos, geração, imagens e navegadores somente no GitHub. Nesta máquina,
somente Git, arquivos exatos, formatação pontual e consultas operacionais leves.

## Evidências

- Reconstrução 49019205544: 407/407, `APPLIED_NOT_QUALIFIED`.
- Controlador isolado 49018546479: 120 testes aprovados.
- Auditoria readonly de produção: 70 seções / 506 critérios JavaScript, publicados
  e em rascunho, sem referências privadas ausentes. Zero seções com objetivos
  Python em 20:50 UTC. Nenhum projeto ou progresso de aluno foi lido.
- Registro de módulos: reprodução determinística reprovada em CPython real no
  run 49023944675; correção com 36 testes aprovados em 49024572766 e na integração
  staging 49025624497. Ausência durante inicialização é pendência, nunca prova de
  função inexistente. Funções já definidas podem ser observadas em programas longos.
- Candidata `3b875a2120`: sete pacotes com tipos aprovados, PostgreSQL real, geração,
  contratos e configuração no run 49027044308.
- **Imagem integral aprovada: 49027044042**, origem
  `3b875a2120d4697605f5ea3748e974219120f4e9`. SDK original, curadoria, referências
  privadas, controles negativos, Turtle, Pygame, Raylib, saúde, encerramento e
  objetivos Three passaram. Imagens reprovadas anteriores não serão usadas.
- Timeout sem testemunho da instância é inconclusivo: não sintetizar objetivo
  incorreto. As contraprovas exigem causa exata, fase `observe`, ausência de
  veredito e retirada confirmada do container, tanto para programa sem resposta
  quanto para módulo ainda inicializando. O prazo de dois segundos foi mantido.
- Imagem final de produção 49045491622 aprovada, ID
  `sha256:6513c89b5a90c301b57010dae5a5e0d34f8dfeb7f469ccee81bf084af20db249`;
  perfil `d8735f6b160ea997a4fd8b4e851922a46a1117352b8a38651479d9e330b2ca9e`.
- Matriz oficial final 49051926777 aprovada: vinte amostras corretas e três por
  controle (32 ao todo), vinculadas ao ID exato da imagem. A rodada anterior
  49048242043 registrou um timeout técnico na navegação correta; não é prova de
  erro do aluno e não grava reprovação/progresso. Não foi reproduzido em três
  ensaios instrumentados iniciais nem em vinte adicionais (49051450113), e a
  repetição oficial completa passou sem alterar código, regras ou orçamentos.
  Preservar todos os recibos; não afirmar causa determinada para a falha isolada.
- CI integral final 49045497073 e plano Railway 49045497145 aprovados na mesma
  origem final. Qualificação adicional 49045492591 e ferramentas 49045494000
  aprovadas. Python 3.14.2 está fixado também no segundo setup antes do Studio.
- Imagem integral própria de staging 49044117872 e gameplay 49046614556 aprovados.
  Compatibilidade do SDK público novo nessa imagem aprovada em 49047860825;
  bytes reais do SDK histórico ativo, nas duas imagens finais, em 49048329490.
- Ferramentas Node de publicação/prova hospedada aprovadas em 49028984268.
  São separadas da tipagem Worker. Verificações parciais não qualificam a aplicação.
- CI integral anterior apontou só formatação em `projectCheckAuthoring.ts`: duas
  linhas em branco excedentes removidas. Exigir nova tentativa final completa do
  PR e plano Railway da mesma origem, incluindo os catálogos finais.

## Python: uma release ativa, histórico imutável

Não será ativado o compilador privado adicional ensaiado na branch de operações:
isso isoladamente não supriria as sondas de execução ausentes no SDK público
anterior. Os planos privados não foram enviados ao R2 nem ativados; seu catálogo
intermediário foi removido da candidata.

O plano público final foi preparado no GitHub a partir da imagem aprovada e dos
metadados reais fixados em `scripts/release/objectives-python-baselines/`.
Preparação 49029646626: nenhum upload ou seletor ativado.

| Artefato | Identidade |
| --- | --- |
| Release | `python-browser / 2026-12-12-objectives-1` |
| Manifesto | `9953da8f014c19df4dd430ef5605d9bba2f08eddd45bc128bd1669fd342e9f30` |
| Distribuição (131 arquivos) | `540986555ddb5849f6772a2269068173d9d9a0ebd19beb7426fb7ee993e40867` |
| Worker produção | `aec26452b668081eb54a4905bcbba4c6af8012e43616af0fbcc73b6431139615` |
| Política Members produção | `bb8c02a98830e40a13f3f2fe819b8eca62b9d4c22d04e07fe3966adca1c98188` |

Staging usa sua distribuição integral própria, já preparada pela outra frente e
preservada na integração. Não selecionar o antigo plano reduzido EF/EB nessa staging.

| Artefato de staging | Identidade |
| --- | --- |
| SDK qualificado | run `49040482173`, origem `0d087ab34b296ac773c79c094acdb6938197814d` |
| Distribuição | `a0ab217cc42052ae44b6a758a6cdba1c747cd2e78b350176bea9bcb5b34c4888` |
| Manifesto | `b874614b18aa03e1b0b6de520395440b6c3549982810cc20e7cc8285ab2c10c8` |
| Worker | `ed5bd7f7fbfaaf04e4de9ea9423a0874d3fb315a2f74e7f7be7c573d9e9ab03d` |
| Política Members | `fb64348b44f6c0e23b840829e9345e1474482b4d7594d3531122e1b4c3d4dafc` |

Conserva as sete capacidades anteriores, as origens e JavaScript como padrão.
Produção mantém as três releases históricas; staging mantém as oito. Só a ativa
anterior passa a `retired`. Seus bytes e identidades permanecem legíveis/executáveis
para projetos salvos. Não trocar silenciosamente o SDK de um projeto antigo.
A compatibilidade de leitura não reintroduz o avaliador antigo.

Os seletores Members são hashes dos arquivos formatados, não do JSON semântico.
Não formatar nem editar um catálogo depois de fixar o hash. O publicador recompõe
integralmente o plano antes de conectar ao R2; sobe SDK e `complete.json` antes do
catálogo. O deploy confere bytes e marcador remotos antes de mudar o seletor.
Origens, histórico, secrets, buckets e namespaces anteriores não podem derivar.

## Ordem operacional obrigatória

### Publicador R2: Node obrigatório

As primeiras rodadas de upload 49053256287 e homologação 49053258694 foram
canceladas na abertura do proxy R2, antes de publicar o Worker temporário. Os
seletores continuam nas versões anteriores. Não considerar esses uploads completos.
A inspeção remota não encontrou o marcador nem os arquivos iniciais consultados.

Diagnóstico somente leitura 49054564099: a inicialização do Wrangler em Bun não
terminou no limite de 30 segundos; a mesma leitura em Node conectou, conferiu o
SHA do catálogo existente e encerrou o proxy. Correção PR351, origem
`0b3bec568ad3b860bc10f6bb96f4bf892b512133`: ambos os workflows canônicos empacotam
o publicador para Node24, com Wrangler externo. O conector rejeita Bun antes da
conexão; a preparação continua usando o mesmo Biome, por processo compatível com
Node e Bun, com saída e tempo limitados. Não trocar checksums R2 nativos por ETag.

Qualificação sem publicação 49054970030 aprovada: planos, marcador, SDK e políticas
formatadas conservaram exatamente todos os hashes anteriores; testes de integridade,
imutabilidade e limpeza e tipos operacionais passaram. CI completo 49054974756
e plano Railway 49054975980 são os gates da correção antes do novo merge e upload.
Integração staging local/remota em `cd73b44276`, CI 49055009428. O CI/deploy anterior
49046041169, origem `7ef1fc1c1b`, terminou aprovado.

Após a prova de staging, a ativação FB/hosts deve usar `skip-deploys` e uma nova
rodada completa do CI no mesmo SHA, com `services=members,auth`. Não repetir apenas
o job de deploy: a validação da origem e o cálculo de baseline exigem evidências
coerentes da tentativa e a repetição parcial pode invalidar futuras consultas.
Sobrepor essa rodada às ondas de aplicativos de produção, sem mudar source de
staging durante a qualificação do Worker. Integrar a ancestralidade final de main
e o recibo documental após as operações, preservando os arquivos já idênticos.

### Executor e sequência de publicação

#### Gargalo de transporte encontrado na prova fria

As rodadas oficiais isoladas `49059450110` e `49061631445` falharam no prazo do
chamador, aproximadamente 150 segundos. A prova sintética aquecida `49060731659`
passou, mas levou 134.598 e 126.892 ms para os casos correto e incorreto. Duas
amostras não estimam p95. Nenhuma dessas tentativas autoriza publicação. Não houve
gravação de progresso de aluno. Ambos os Workers temporários e suas quatro
aplicações foram removidos com proprietário e versão conferidos; buckets
compartilhados e SDKs históricos foram preservados.

A preparação copiava sequencialmente mais de cem arquivos imutáveis por R2 e RPC,
repetindo esse custo na análise, curadoria e execução. A reprodução determinística
do orçamento de transporte falha no código anterior (`49063978525`). O PR352
transfere apenas SDKs independentes em grupos de até três arquivos e 16 MiB;
arquivos do projeto continuam sequenciais. Preserva bytes, SHA-256, autorização,
cancelamento e encerramento. A falha aguarda os demais escritos do grupo e não
permite iniciar a tarefa. O prazo de 150 segundos não foi aumentado.

Prova verde `49064501270`: 39 testes, 1.212 expectativas, zero falhas; tipos de
testes e ferramentas operacionais aprovados. Perfil regenerado no GitHub em
`49064503682`; os demais gerados mantiveram os bytes. Impacto/confiança/esforço
da intervenção: 5 × 4 / 2 = 10. Ainda exigir nova imagem, matriz de 32 controles e
prova fria real antes de ativar. As imagens anteriores conservam somente seu
valor histórico e a prova dos bytes imutáveis do SDK.

Produção candidata `a13ec29bf0009c7c55940dd00df1f2644331c43a`, PR352,
CI `49065040509`, plano `49065040589`, imagem `49065038389` aprovada com ID
`sha256:0ed3bf1efc0689ccfea3d8c89e3c60deefc0d9decaa6efd181f201536b9c367c`.
Os 78 recibos nativos preservam o SDK `540986…`, sem encerramento pendente.
Matriz intermediária `49067190875` reprovada conforme a seção seguinte. Integração staging
local/remota `3423b2746607e087183db4e0217ab462dd46c4ea`, geração própria
`49065086615`, 39 testes e tipos aprovados em `49065208382`, CI `49065238977` cancelado para não qualificar código superado,
imagem `49065239078`. A outra frente foi
preservada, inclusive o SDK integral, a publicação automática antes do seletor
e a classificação sanitizada de falhas operacionais. Provas ainda em execução
neste checkpoint não são declaradas aprovadas.

#### Entrada perdida entre quadros: publicação retida

A matriz intermediária `49067190875` reprovou o correto (aproximação sem regador
indisponível por prazo) e o renomeado (um toque de 80 ms sem deslocamento). Os
três controles negativos passaram. A imagem nativa `0ed3…` conserva sua prova
de SDK, mas não autoriza a publicação da nova entrada.

O rastreamento sintético `49067813561` produziu 12 tentativas: onze passaram e
outra reproduziu um toque perdido no renomeado. Não reproduziu o timeout de
navegação oficial; não atribuir a ele uma causa confirmada apenas por este ensaio.
O defeito de pulsos menores que um quadro foi reproduzido deterministicamente:
toque em `49068012164`, navegação com quadros de 250 ms em `49068264713`.

Para a ação de tecla, o executor mantém a tecla real até um quadro nativo
observado pelo CDP isolado e pelo menos a duração mínima da ação. A navegação
usa o deslocamento que já lê: quando um pulso não moveu o personagem, aumenta
somente esse pulso, ainda no teto original de 600 ms e no mesmo prazo da rota.
Não escreve posições ou respostas no jogo nem aumenta a tolerância de contato.
Ausência de quadro é indisponibilidade técnica, nunca um veredito pedagógico.

A montagem diagnóstica inicial `49068465293` mostrou que exigir um quadro extra
em cada pulso de aproximação adicionava viagens CDP e esgotava o prazo. Esse
ensaio não é qualificação e não foi publicado. A navegação candidata foi
ajustada para aproveitar a leitura existente, sem uma viagem de pintura extra.

Verificação inicial `49068264713`: 22 testes, 243 expectativas, zero falhas,
incluindo reprodução vermelha da navegação anterior, entrada, falhas, limpeza e
composição da imagem. A revisão adaptativa inicial `ed244a5cf5` chegou ao alvo,
mas o teste de orçamento `49068982919` detectou 250 ms excedentes. A revisão
final preserva também a velocidade medida no trecho contínuo: descartá-la
forçava novos pulsos sem medida na reta final. Prova vermelha anterior e verde
final `49069278693`: 22 testes, 240 expectativas, zero falhas; mesma janela
sintética de 5.000 ms e teto de 600 ms.

Candidata definitiva `5348e5f0bcad94a41a180f7a0d80d746f1e78c1b`, perfil gerado em
`49069280877`, nova imagem `49069436359` em execução. O diagnóstico anterior
`49069052621` já aprovou nomes livres e todos os controles negativos; as dez
amostras corretas ainda estão em execução neste checkpoint. A montagem final
também recebe diagnóstico próprio. Esses overlays não substituem imagem,
matriz oficial de 32 amostras, CI integral nem a prova hospedada fria.

A imagem `49068529344` foi cancelada antes de qualificar a montagem intermediária.
Os CIs superados `49065040509` e `49068638303` foram cancelados para liberar os
executores remotos. Produção permanece sem mudança de Worker ou aplicativos;
somente ativos imutáveis inativos foram publicados no R2.

A aproximação 3D também deve encerrar ao observar contato real com o alvo na
última perna da rota. Exigir uma coordenada mais precisa fazia o executor oscilar
quando a leitura era lenta, até esgotar o prazo apesar do contato correto. A
correção recebida de staging em `6eb0db4ebf` e seu teste de latência entram na
candidata. Requalificar a imagem e a matriz gameplay após gerar o novo perfil;
não publicar a imagem anterior sobre esta alteração. Staging recebeu ainda o
perfil `0d087ab34b` e tem sua própria rodada nativa `49044117872`.

O SDK imutável pode conservar sua qualificação anterior quando seus bytes não
mudam. Nesse caso, baixar o artefato original do SDK, verificar sua origem e
conferir que a imagem nova qualificou exatamente o mesmo hash de distribuição.
Não reidentificar como antiga uma cópia produzida por outro run. A imagem segue
exigindo sua própria qualificação nova, perfil e gameplay; o teste hospedado
confere a combinação real. Esta distinção evita republicar SDK idêntico como uma
segunda release só porque mudou o executor de navegação JavaScript.

1. Exigir imagem, matriz oficial de 32 amostras e CI/plano da candidata definitiva
   `5348e5f0bc…`. PR350/351 estão integrados; PR352 precisa de seu próprio aceite
   e merge commit com igualdade de árvore. Imagens e matrizes anteriores não
   qualificam este novo código; o run 49027044042 permanece como prova do SDK.
2. Integrar em staging local/remoto os arquivos de política, descritores, scripts
   e correções; preservar Família, Multiplayer e as demais frentes. Esperar o CI
   de staging instalar o novo arquivo de política antes de selecioná-lo.
3. No workflow main aprovado, subir os bytes imutáveis aos dois buckets R2.
   Isso ainda não ativa o seletor. Conferir recibos e hashes.
4. A staging contém contratos de Multiplayer ainda ausentes em main: não publicar
   a imagem reduzida de main sobre seu Worker compartilhado. Qualificar a candidata
   de produção em Worker temporário, pelo mesmo workflow e operador canônicos,
   com namespaces novos, apenas buckets de staging, sem rotas ou tarefas agendadas,
   quatro instâncias Pro e uma ThreeD no máximo. Conferir bindings, imagem imutável
   e prova hospedada real. Produção exige recibo desse run aprovado da mesma main,
   com no máximo quatro horas, versão ainda ativa e ambas as imagens inalteradas.
   Revalidar imediatamente antes da mutação. A alternativa anterior de conferir
   a mesma imagem no Worker compartilhado permanece para releases compatíveis.
   A staging recebe sua própria imagem integral, incluindo Multiplayer, após seu
   CI e gameplay. A rodada nativa dessa imagem é 49044117872 e o gameplay
   49046614556, ambos aprovados. O operador aquece as duas aplicações pelo endpoint
   autenticado existente, antes de exigir instâncias saudáveis: um ambiente novo
   pode estar em escala zero. Não enviar projetos, repetir POST ambíguo ou seguir
   redirecionamentos com a credencial. No ambiente temporário, fazer isso depois
   de liberar as leases da prova Python para respeitar o teto de quatro instâncias.
   Credenciais temporárias do GitHub são separadas por ambiente e removidas ao fim.
5. Em produção, preparar a chave transitória do Worker, publicar Worker compatível
   e conferir saúde. Atualizar as chaves primárias dos cinco consumidores com
   `skip-deploys`; manter o catálogo Members atual durante a primeira onda.
6. Publicar a onda canônica explícita de seis serviços: Arquipélago, Members, Auth,
   Admin, comunidade adulta e Kids. Conferir todos os aplicativos novos e retirada
   dos predecessores antes de ativar o catálogo Python novo. Os clientes antigos
   não reconhecem todos os recursos novos: não antecipar essa ativação.
7. Selecionar juntos política Members e hosts novos, com `skip-deploys`, e executar
   a onda canônica Members/Auth na mesma main aprovada para carregar o catálogo.
   Conferir descoberta, projetos existentes e criação na release nova.
8. Provar o transporte hospedado de produção e fluxos/autorização dos aplicativos;
   concluir a rotação e registrar IDs, hashes e resultados. Apagar exclusivamente
   o Worker temporário e suas duas aplicações após conferir nome, proprietário e
   versão do recibo; preservar SDKs históricos e o ambiente compartilhado.
   Qualificação simulada
   e duas amostras funcionais não são uma promessa de desempenho em todo aparelho.

A prova hospedada usa os serviços canônicos e o Worker/R2 reais, com projetos e
referências sintéticos. Confere solução correta renomeada, contraprova incorreta,
referência nunca executada, encerramento, limpeza e bytes dos SDKs anteriores.
Seu recibo declara que não qualifica login HTTP/SQL do Members. Autenticação,
permissões e navegação permanecem requisitos próprios do CI e do aceite publicado.
Não usar projetos de crianças, criar matrículas ou publicar aulas para testar.

## Credencial interna: troca obrigatória

Uma leitura operacional anterior imprimiu indevidamente a credencial do executor.
Recibo sanitizado; nenhum valor versionado ou enviado ao GitHub. Inventário em
memória: oito variáveis em cinco serviços de produção (Members, Auth, Admin,
comunidade adulta, Kids). Os oito serviços de staging consultados não compartilham
essa chave. A chave nova está preparada em arquivo local cifrado pelo Windows;
nenhuma configuração remota foi alterada.

O Worker aceita duas chaves só durante a transição. Retornos a hosts fixos tentam a
segunda apenas após 401, no mesmo endereço e prazo, sem redirecionamento. Manter a
primária antiga até retirar todos os consumidores anteriores. Depois tornar a nova
primária, remover `INTERNAL_TOKEN_NEXT` e provar antiga recusada/nova aceita sem
dados de alunos. Remover também os secrets temporários do GitHub ao terminar.
Não deixar duas chaves configuradas nem dois avaliadores.

## Aceite ainda pendente

O problema da versão Python dos runners foi corrigido. A correção operacional
Node foi aprovada por CI `49054974756`, plano `49054975980`, PR351 integrado em
`7615936275d2624e5bcfe1278810a6abf332cab8`. Upload de produção `49059447283`
aprovado: 131 arquivos, 27.534.198 bytes, hashes exatos. É publicação de ativos
inativos, não ativação de aplicativos ou Worker. A correção de transporte PR352
aguarda a qualificação e a prova fria acima. Não tratar jobs iniciados como
conclusão nem confundir upload com ativação.

A sincronização automática 49053233162 recusou a divergência de staging sem
sobrescrever commits. A integração explícita preserva os 36 arquivos conflitantes
da staging, que já continham a solução semântica e as extensões mais novas de
Família, Multiplayer, formato V2, modelos e CI paralelo. Os 228 arquivos novos do
pacote de produto já existiam na staging; os únicos arquivos novos de runtime
com bytes diferentes eram gerados com o contexto Multiplayer, já qualificados
na imagem própria. Não substituir por versões reduzidas de produção. A resolução
não altera nenhum arquivo de aplicativo/runtime: acrescenta somente o workflow
de qualificação exclusivo da candidata de produção e este checkpoint documental.
O merge registra a ancestralidade de main sem squash e deixa o CI de staging
conferir novamente o resultado.

- [x] Reconstrução, auditoria readonly e correção de inicialização.
- [x] SDKs e planos públicos preparados, revisados e qualificados.
- [x] Reprodução vermelha e regressões verdes de transporte e entrada.
- [x] PR350/351 integrados; ativos imutáveis de produção enviados sem ativação.
- [ ] Imagens completas e matrizes finais de 32 controles dos dois ambientes.
- [ ] CI/plano e merge do PR352; integração e CI da staging final.
- [ ] Operador isolado qualificado com recibo hospedado.
- [ ] Integração/deploy de staging com políticas finais e prova hospedada.
- [ ] Merge, uploads R2 e publicação canônica de produção.
- [ ] Ativação após clientes novos, rotação, aceite e recibos finais.

Recibos sem segredos: `D:/sistema-zero-backups/objectives-20261212/production-preparation/`.
Não declarar conclusão enquanto qualquer pendência existir.
