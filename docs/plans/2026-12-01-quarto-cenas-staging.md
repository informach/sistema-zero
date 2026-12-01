# Quarto, cenas e paridade de código — 01/12/2026

## Escopo e regras

Concluir a revisão e publicar o quarto/editor existente e os troféus; retirar as cenas comprovadamente sem uso; manter a staging com todo o código da produção. Arquipélago V2 e publicação de cursos continuam nas etapas de conteúdo. Campanhas, certificados, Jornada4 e distribuição Python são preservados.

Builds, instalações, compiladores, testes, renderização e geração de modelos executam somente no GitHub. O checkout principal permanece preservado com54 commits locais da outra frente e alterações editoriais/certificados. A integração limpa está em C:/Users/tocha/projects/sistema-zero-staging-parity; não publicar os54 commits por acidente ao usar o checkout principal.

## Concluído: R2 e arte

- Catálogo fonte2ef1fcd8857938b4a82e75e32626a77a91fc72fb, byte a byte idêntico; SHA-256 ce7fa06ccdd919addd692a1b288fb654504251c5782f7a9b51e6a3f873c0c63d.
- Workflow46705622416 aprovado:6.693 arquivos por bucket, dez novos enviados em cada um (9GLB+1WebP), hashes dos novos conferidos por GET; sem sobrescrever ou excluir objetos.
- Buckets privados testes-privado e comunidade-sistema-zero-privado. Oito troféus menores e vitrine vazia; cinco outras peças tiveram metadados de apoio atualizados.
- Artes-3D integrado à main pelo PR1, merge3f9f28ce47ad8220c1f233e22b8c01e6605fac54; commit de origem3b870ed773f71399ddcf5796cb588453f18a47bb preservado.
- Secrets temporários, chave de deploy temporária e cópias privadas removidos. Credenciais permanentes do serviço não foram revogadas.

## Concluído: paridade de código na staging

PR311 integrado em30e620cb44a0235244012026ef2c50c57d13033f, preservando a ponta concorrente fab39d4f4. O código da candidata de produção edb66a8c8 é ancestral desse merge. Certificados/autoria/modelos da produção e todo o quarto revisado estão na staging; isso confirma código, não deploy.

Foram preservados os serviços extraídos e a linhagem oficial de migrations de Famílias/Escolas. A conciliação corrigiu declarações duplicadas de rotas, fixtures de modelos e sessão e restaurou o seletor das cenas no harness.

Provas:46740802558 aprovou Core/Members tipados,3.070 testes Members e3.502 Shell; skips opt-in SQL registrados à parte. O único erro de tipos restante, em um fixture que aceita UUID inválido, foi corrigido e conferido em46742357543 (Shell tipado e4 testes). Contratos/estilo da mudança de orçamento do CI aprovados em46741711700. Navegador:28 ensaios promovidos aprovados em46732880238. O CI canônico da staging30e620cb é46743608865 e permanece sujeito às alterações/deploys da outra frente.

## Em andamento: promoção do quarto

PR310 integrado à main em63db485727d292951e28558aabe705788960b3ce às21:49UTC, árvore755fd20e8cbf8e635daa5ec9b35134a6ffdf99b4 idêntica à candidata edb66a8c8d67a2f2e0e6249736dfb79a39347138. CI integral46741231348 aprovado nos17 grupos de validação; plano Railway46741231263 aprovado e vazio. Onda canônica Members/Auth46753133796 aprovada, barreira publicada na Jornada4. Members85c6e52c e Auth7c06dd86 saudáveis; predecessores retirados pelo controlador.

A revisão conserva todas as instâncias existentes, inclusive troféus repetidos antigos, e recusa novas cópias contra a revisão persistida. Corrigidos: referencial e atributos do arraste, câmera com dois toques, limpeza de listeners ao retirar a peça, cancelamento de troféu pendente, troca de área/peça, limite real de parede, altura de peça apoiada, escolha do troféu no quarto atual e desfazer vitrine+troféu em um só gesto.

Provas remotas:178 testes e seis consumidores tipados, com build do cliente (46720918526); cinco percursos de navegador antes/depois,120 assets privados verificados e nenhuma escrita no R2 (46725290978);583 testes de regressão e controle de CI/CD (46726157899). A leitura inicial de produção encontrou10 casas/218 instâncias; será repetida após o backend, sem escrever dados.

O teste de hidratação foi dividido por cena, conservando41.888 asserções e cinco segundos por caso (86 testes em46733818825). O lote Chromium3 atingiu o orçamento global de30min após136/166 casos aprovados, com cerca de9min de preparo e nenhuma asserção falhada. O job passa a40min; prazos individuais/cobertura/gates preservados,403 contratos aprovados em46740779899. A rodada antiga foi encerrada como substituída após a nova ficar registrada.

Aceite readonly pós-backend às22:00UTC:10 casas e218 instâncias; zero instâncias removidas, atributos preenchidos alterados, casas inválidas ou rejeições de salvamento sem mudança. Fingerprint persistido01c89f3c16839764682bf2308f49a93d idêntico ao inicial, nenhuma escrita. O primeiro probe estrito sinalizou18 diferenças; eram apenas materials={} omitidos. A função reconciliadora anterior d31741126 e a nova63db485727 têm corpo idêntico desconsiderando comentários/espaços. O recibo qualificado registra explicitamente as18 normalizações vazias; posições, rotações, materiais preenchidos, apoios, comportamento e IDs continuam integralmente comparados.

Onda46755049086 aprovada: Arquipélago API seguido de Kids, Comunidade e Admin, todos saudáveis e predecessores retirados pelo controlador. Fonte63db485727. Aceite de navegador: o Construir da Comunidade abriu e selecionou a vitrine nova, sem colocar peças, com zero erros de console; avisos de depreciação Three/physics e trilhas Luz do avatar registrados. A aba de teste foi fechada após o percurso para não manter o jogo rodando.

**Aceite Kids pendente por cache CORS, identificado após a implantação.** Ao abrir Meu quarto depois da Comunidade no mesmo navegador, modelos/texturas redirecionados ao R2 reaproveitaram respostas com Access-Control-Allow-Origin da Comunidade. O probe padrão falhou com TypeError; o mesmo GET com cache=no-store retornou200. Isso é diagnóstico, não a solução adotada. A correção integra a origem à query antes da assinatura e mantém estabilidade dentro de cada app, sem abrir o bucket ou alterar permissões CORS. A revisão cors=1 dos endereços autenticados invalida os302 antigos guardados no browser. Avatar usa o mesmo emissor e recebe a mesma correção.

Prova inicial com o R2 real46760035873 aprovada: URLs distintas, GET200 e Allow-Origin correto para os dois domínios, Vary:Origin e nenhuma escrita. A candidata combinada com a limpeza usa a produção63db485727 como base e será qualificada por consumidores em runners separados e navegador; operador8b62abf58. Secret temporário MORADA_CORS_R2_AUTH_20261201 removido após a qualificação; credenciais permanentes preservadas. Não considerar o quarto integralmente aceito antes de repetir o Kids após a correção.

## Em andamento: limpeza de cenas

Fonte editorial analisada:84 manifestos atuais da staging984273ef. Retirar29 cenas nativas,3 quizzes e seus50 comandos exclusivos. Manter52 cenas (50 previstas+copy-vs-original e lives por uso real),67 previsões, as8 cenas novas do Meu Jeito e suas24 previsões.

A candidata de produção conserva seus63 manifestos, atualizando somente8 do Meu Jeito e a aula2 do Jardim, que citavam cenas retiradas. Os21 manifestos novos e as demais alterações editoriais permanecem na staging; nenhum curso será importado/publicado por esta execução. O inventário completo84 continua sendo a base da decisão de preservar/remover.

Retirada de módulos, ações, catálogos e controles em C:/Users/tocha/projects/sistema-zero-cenas-limpeza. O leitor conserva os campos necessários dos estados já guardados, sem manter os recursos antigos na autoria. A rodada46749554644 aprovou os quatro consumidores em tipos,28 percursos de navegador,3.480 testes Core,3.005 Shell e2.512 Members. Admin teve1.115 testes aprovados e uma expectativa antiga: a opção selecionada é shield:45, não um campo numérico value=45. A correção confere diretamente o HTML real renderizado pelo componente. O relógio preciso do Farol permanece, pois tem consumidor ativo; o helper antigo sem função foi retirado.

A revisão posterior encontrou schemas HTTP antigos ainda declarados, dois comandos retirados em declarações mistas e seis conexões exclusivas com tratadores no motor. A retirada foi estendida a essas entradas, com sete provas HTTP de rejeição e uma prova de que toda conexão ainda tem cena consumidora. Qualificação46757646284, operadorbeacf1d44: quatro consumidores em tipos,10.120 testes (3.480 Core,3.005 Shell,2.519 Members,1.116 Admin) e28 percursos de navegador aprovados. O workflow ficou vermelho somente por duas listas JSON que precisavam de formatação; correção aplicada. Skips opt-in:805 Members,4 Shell,1 Admin. Declarações privadas sem consumidores também estão sendo retiradas, preservando leitores de estados guardados.

A candidata integrada inclui a correção CORS descoberta no aceite. Em46761450174, os quatro consumidores passaram em tipos; Core3.545, Members2.524 e Admin1.116 testes aprovados. Shell3.016 aprovados e uma expectativa antiga da URL da miniatura, corrigida para a revisão CORS e repetida com19 testes aprovados em46762990532. O estilo integral passou. O navegador não começou por tentar resolver Playwright na raiz; repetição exclusiva46762226988 usa o workspace instalado e a mesma fonte qualificada. Não repetir os compiladores e suítes já aprovados por essa falha de preparo do navegador.

Tipos/suítes usam runners separados de16GB, com um compilador por runner, reduzindo a espera sem processos pesados locais. O CI integral e o plano de produção da árvore final continuam obrigatórios. Rodadas anteriores com tipos/expectativas falhados não são contadas como aprovação integral; a checagem estreita46757091434 foi encerrada como substituída, sem deploy.

Consulta readonly repetida às22:15UTC em produção e staging:297/304 cursos, zero referências aos32 IDs retirados, nenhuma mudança nos metadados/cargas comparados, nenhuma escrita e nenhuma truncagem. Produção já está no backend63db485727; staging implantada ainda é d560c24ac, embora a branch tenha avançado. Recibo local current-usage-gate.json. Sem PR/deploy desta candidata parcial e sem edição/publicação de cursos.

Antes da promoção: concluir tipos/suítes dos quatro consumidores e navegador na fonte final; repetir consultas readonly com recusa de truncamento; CI integral e plano Railway; integrar o mesmo código na staging; controlador de produção e aceites. Plano específico:2026-12-01-limpeza-de-cenas.md. Dados e artefatos privados em .cache/scene-cleanup-20261201 e .cache/morada-trofeus-20261201.

## Atualização: candidata integrada e bloqueio restante do CI

PR312, candidata bac923e7b0ad2d968717310e1acc4b609a571253, reúne limpeza e correção CORS sobre a produção63db485727. O mesmo código já foi integrado à staging pelo PR313, merge71f5c5c716f05013baffc1b0177b7b9f383a5002; avanços posteriores da outra frente devem ser preservados. O plano Railway46764119711 passou vazio.

Prova de navegador real46764390386 aprovada: Comunidade → Kids → Comunidade → Kids, cache habilitado, GET200 nos quatro acessos, conteúdo idêntico (3.588 bytes), origem correta, assinaturas distintas entre apps e estáveis no mesmo app. Nenhuma escrita no R2. O ensaio confirma a correção candidata, ainda pendente de promoção. O secret temporário foi excluído.

CI canônico46764119675 bloqueado por fixtures de cenas retiradas nos testes Kids: falha em typecheck-2 e, por consequência, no build usado pelo E2E Kids; o agregado ci foi barrado pelo gate de tipos. A cobertura genérica de HUD, acessibilidade dos controles, toque e relógio está sendo migrada para cenas mantidas. Apenas testes exclusivos das cenas retiradas serão eliminados. Qualificação completa Kids46766961719 executa no GitHub: tipos, suíte e estilo. Sem processos pesados locais, reintrodução de cenas ou redução dos gates. Após a correção: novo CI integral, paridade com a staging atual, promoção canônica e repetição do aceite no navegador publicado.


### Cobertura Kids atualizada

Qualificação46768137826 aprovada: tipos Kids, suíte completa1.723 testes/9.659 asserções e estilo integral. A rodada46766961719 tinha1.722 aprovados e uma contagem antiga de conexões: agora o teste exige exatamente13, contando duplicatas entre cenas, e continua verificando todos os controles abertos/fechados e seus motivos acessíveis. Fixtures genéricos de HUD, escolha de valor, slider, indicador de tempo e tamanho de toque usam cenas mantidas. Testes exclusivos das cenas retiradas e o módulo de testes inteiramente aposentado foram removidos. Sem aliases, reabertura dos IDs antigos ou exclusões de gates.

O CI integral anterior46764119675 terminou com os14 demais grupos aprovados; typecheck-2 e E2E Kids falharam pelos fixtures retirados e o agregado ci foi barrado pelo gate de tipos. A nova candidata corrige esses fixtures e precisa passar uma rodada integral nova antes da promoção. A prova CORS de navegador46764390386 passou; o aceite publicado ainda será repetido após o deploy.
