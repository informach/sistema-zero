# Consentimentos familiares por finalidade

Este registro acompanha P1-02/P1-03; não libera a nova oferta nem conclui a fase1. Fonte de runtime: `@sistemazero/core/consents` e o repositório Auth. Os contratos documentais continuam sendo requisitos, sem importação pelo runtime.

## Responsabilidade e decisão

Guarda atual, membro financeiro e aceite são fatos distintos. A assinatura, a chave operacional do Members, o ingresso de uma oficina ou o papel de uma instituição não consentem em nome da criança. Cada decisão registra perfil, autor real, finalidade, contexto, versão esperada, prova e versão da guarda, texto/política, hash, momento e substituição.

Uma negativa vigente prevalece sobre o aceite de outro responsável. Retirar o autor da guarda invalida seus aceites para novas operações; não apaga suas negativas durante uma disputa. Somente o autor pode retirar explicitamente a decisão própria, com referência e sequência atuais. Uma negativa pode ser reafirmada; um aceite não a substitui diretamente. Retirada não ressuscita um aceite antigo. A resolução supervisionada de responsabilidade será implementada com sua trilha própria; não há atalho por escola, suporte, compra ou proprietário antigo.

## Exemplos de resolução

| Situação | Resultado familiar |
|---|---|
| Nenhuma decisão registrada | Pendente de aceite |
| Responsável atual aceita o texto publicado da finalidade/contexto | Consentimento atual, sujeito às demais regras da operação |
| Outro responsável registra negativa | Negado, mesmo com primeiro aceite |
| Autor da negativa perde a guarda | A negativa permanece |
| Autor retira sua negativa e outro aceite atual permanece | O outro aceite pode valer |
| Autor retira seu único aceite | Pendente; aceite antigo não reaparece |
| Texto publicado muda ou prova/versão de guarda muda | Novo aceite necessário |
| Texto é retirado, está em rascunho ou seu hash diverge | Indisponível para autorização positiva |
| Voz foi aceita, câmera não | Voz não autoriza câmera |
| Negativa geral de câmera e aceite para uma sessão | A negativa geral prevalece |
| Custódia em recuperação | Sem novo aceite opcional; negativa e retirada próprias continuam possíveis com guarda válida |

## Persistência e concorrência

`consent_policies` guarda versões de texto; só uma versão publicada por finalidade e espécie de contexto. Não há política real publicada ou texto aprovado automaticamente neste bloco. A gestão de revisão/publicação registra a atuação do admin autenticado e atual, o hash revisado e a troca esperada da versão publicada. Um recibo gerado pelo servidor fica ligado por FK à política, ao texto, ao operador e ao momento. A API não aceita referência de aprovação declarada pelo cliente como prova. A qualidade/aprovação institucional do conteúdo e a homologação humana continuam sendo etapas de publicação; o recibo registra o ato autenticado, não comprova que alguém compreendeu o texto.

`profile_consent_decisions` preserva o snapshot por FK composta, sem reescrever o texto aceito. Sequência e substituição pertencem ao mesmo autor/perfil/finalidade/contexto. A mesma operação repete o recibo; outra decisão com a mesma chave conflita. Concorrência do mesmo autor exige versão; escritas de autores distintos conservam a negativa. Decisão e auditoria confirmam juntas ou fazem rollback juntas. A prova e a sessão recente são verificadas novamente antes da gravação. Os repositórios expõem somente inserção e leitura; a qualificação do papel runtime/RLS e da retenção continua em P1-20.

A migration0035 foi gerada oficialmente. Uma consulta SSH na staging, explicitamente READ ONLY, confirmou zero linhas na tabela antes da expansão obrigatória de policy_id. Não há consentimentos produtivos a converter neste levantamento. Dado inesperado deve bloquear a migration, nunca receber política/aceite inventado. Revalidar esse preflight antes da aplicação e da implantação produtiva.

## Integração ainda obrigatória

`POST /auth/internal/consent-state` exige token interno, recusa headers X-Auth-* públicos e devolve apenas seleção, estado, motivo, referências de decisões e validade curta. Não devolve nomes, e-mails, prova bruta ou financeiro. Cada consumidor deve conferir a seleção e a validade, consultar novamente em nova operação e combinar a decisão com identidade, licença, contexto e política de execução. Não usar como token de licença nem como cache de autorização.

A escrita pública e os formulários de responsáveis aguardam integração. O controle operacional aiChat ligado não substitui o consentimento conversational_ai. Voz para recados, microfone, câmera, transmissão e gravação são finalidades separadas; ingressos não as aceitam. Aferição proporcional, publicação qualificada dos textos, resolução supervisionada e gates reais de mídia/publicação/IA permanecem obrigatórios antes da liberação.

Provas locais: Core13/35; AuthSQL83/367; verificação estática das migrations aprovada. Revisão independente do ledger sem novos achados. Tipos e CI global seguem no GitHub; esses resultados não são homologação completa da fase1.

## Gestão de versões e retirada

O admin cria uma versão em rascunho. O texto é normalizado em LF, recebe hash calculado no servidor e não é editado depois: correção gera outra versão. A publicação exige o hash exibido, confirmação explícita da revisão e o ID da versão atualmente publicada. O serviço revalida a conta administrativa atual, recusa suporte/perfil infantil e grava revisão, troca de versão e auditoria atomicamente. Replay confirma o recibo sem reativar versão já substituída. A FK rejeita revisão inventada, de outra política, de outro texto, operador ou momento.

A retirada administrativa exige motivo explícito e atinge aquela versão publicada. Ela suspende autorizações positivas dependentes da política; negativas familiares são preservadas. Retirada e publicação concorrentes usam a mesma cerca e não passam por cima uma da outra. Recibo e auditoria da retirada são duráveis; erro faz rollback integral. Para voltar a oferecer a finalidade, criar e revisar uma nova versão e obter os aceites atuais necessários.

As rotas administrativas são cinco caminhos explícitos com JWT/RBAC, conta atual admin/superadmin, limite de requisição e auditoria. Consulta interna de consentimento permanece fora do gateway público. Finalidade, contexto, ação, papel do ator e motivo não recebem valor implícito do primeiro item de uma enumeração. Somente paginação e filtros opcionais têm os padrões de consulta declarados.

Migrations0036_blue_domino e0037_dashing_spot geradas oficialmente. Preflight readonly em2026-11-30T06:20:59.605Z confirmou que políticas, revisões e retiradas ainda não existiam na staging, cujo Auth estava emf7e0da71. Não há publicação real a converter. Provas atualizadas: AuthSQL99/454, Core13/35, Gateway2/29 e revisão independente sem achados remanescentes. Interface e gates de uso da finalidade permanecem em construção.
## Gestão dos textos no Console

A administração acessa **Negócio → Autorizações**, no espaço Kids. A página usa os componentes e os tokens do Console. A seleção Kids organiza a tela; a autorização real continua sendo feita pelo Gateway e pelo Auth, com a função administrativa atual. A equipe sem essa função não recebe os formulários de publicação.

Cada rascunho identifica finalidade, aplicação, versão das regras e versão do texto. O conteúdo salvo é imutável: alterações criam outra versão. A revisão mostra o texto integral como texto literal, sem executar HTML. A publicação exige confirmação explícita da leitura e leva a identificação da versão atual que será substituída. Se outra pessoa publicar antes, a tela atualiza a informação e exige nova revisão. Uma retirada exige motivo e preserva texto, recibos e decisões anteriores.

As operações mantêm a identificação da tentativa após uma falha de transporte. A pessoa pode conferir o estado atual antes de repetir. Mudar de comunidade encerra as consultas e descarta os formulários daquele espaço. O BFF valida comandos e respostas, limita o tamanho dos pedidos, usa respostas sem cache e não aceita autoria administrativa declarada pelo navegador.

As provas de navegador usam a interface e o CSS reais com transporte controlado, em cinco larguras, incluindo tablet e celular. Elas verificam retomada após perda de resposta, conflito de publicação, confirmação de leitura, motivo de retirada e troca de comunidade. São complementares às provas SQL do Auth e não qualificam textos reais nem os consumidores de consentimento ainda em integração. Nenhum texto foi publicado automaticamente pelo desenvolvimento.

Prova visual aprovada no GitHub `46369657312`, SHA `f5d9cf53e142b5e445419fc24c738af12b0b44bf`. As capturas foram baixadas e inspecionadas. A primeira execução revelou nomes acessíveis inadequados nos seletores; os rótulos foram separados dos controles. Depois da inspeção, os filtros da lista também passaram a ocupar a largura disponível no celular. Essa última alteração volta ao mesmo workflow na próxima execução.

## Consulta pelo responsável

`ParentConsentReview` retorna o texto atualmente publicado, a última decisão do próprio responsável, o estado efetivo e a indicação de uma negativa geral aplicável ao contexto. Não retorna nome, conta, prova ou recibo de outro responsável, nem o operador que publicou o texto. A leitura exige sessão parental e guarda atuais com `manage_consents`; ser financiador não concede esse acesso.

Quando muda o texto publicado, a decisão própria continua referenciando a versão realmente aceita ou negada. Isso permite retirar explicitamente uma negativa antiga sem confundi-la com o texto novo. Sem política publicada ou durante recuperação de custódia, a consulta não inventa autorização positiva. Uma negativa geral pode bloquear a oficina mesmo sem decisão específica para aquela sessão.

Uma sessão parental antiga ainda pode ler suas decisões. A resposta sinaliza a necessidade de nova autenticação e desabilita a possibilidade de novo aceite até essa etapa; o registro revalida a recência no servidor. Consulta e registro conferem a sessão e a guarda atuais, e o registro mantém CAS, idempotência e auditoria existentes.

A factory HTTP parental usa os campos do Core como Standard Schema Zod estrito: campos de autoria ou perfil no corpo são recusados, em vez de serem descartados silenciosamente pela normalização do Elysia. O perfil vem do caminho e o autor da sessão verificada. A factory ainda não foi registrada no servidor público; sua entrada depende da integração dos leitores e consumidores da fase. Provas deste recorte: Auth SQL107/497, Core15/53 e revisão independente sem achados. Não é qualificação completa de P1-02/P1-03.

## Preparação da interface parental

`ParentConsentCard` usa as peças atuais da área dos pais: cartão, títulos, botões e selo de estado. Cada instância pertence a um perfil, finalidade e contexto. Trocar esse escopo encerra suas consultas e tentativas visuais. A decisão própria aparece separada do estado efetivo; um aceite próprio não é anunciado como autorização efetiva se houver negativa de outro responsável.

O aceite exige leitura explícita do texto atual. A negativa e a retirada são ações distintas; a retirada usa a política da decisão própria, inclusive se ela deixou de estar publicada. Uma negativa geral aplicável à oficina oferece revisão do contexto geral e retorno à atividade. Alteração concorrente de texto ou decisão provoca nova consulta e retira a marca de leitura. Falha de transporte conserva a identificação da tentativa para reenvio.

A factory `createParentConsentRoutes`, no member-shell, compara a sessão do documento com a sessão autenticada, recusa contexto infantil, suporte e perfil híbrido, confere comandos e recibos e não usa a lista financeira de perfis como autorização. Escrita de outra origem é recusada. Respostas são privadas, sem cache e sem texto de erro arbitrário vindo de outro serviço. Falta de autorização, necessidade de novo login e indisponibilidade do backend permanecem distintas.

Atualização A7 (02/12/2026): rotas montadas no Auth/Gateway, factory composta no Kids (`/api/parents/children/:id/consents`) e o cartão aparece por finalidade na seção Autorizações da aba Limites (`tests/child-consents.test.tsx`). Sem texto publicado não há decisão; suporte não vê botões. A chave antiga da fala (`voiceInputEnabled`) segue como está até a decisão de corte da coordenação. No checkpoint anterior, cartão e factory ainda não estavam montados no fluxo público. O navegador usa componentes e CSS reais com transporte controlado e roda somente no GitHub. Sua aprovação não substitui os gates de política nos consumidores, nem a integração da guarda atual nos demais leitores. BFF11/83 e revisão independente sem novos achados. Prova visual aprovada no GitHub `46372214939`, SHA `191d1533228c3f843c93eb8cf5f1d51d1efa6428`; capturas de tablet e celular inspecionadas. O ajuste posterior de aparência do botão bloqueado e do cabeçalho estreito volta à mesma prova.

## Suporte: recusar ou retirar, nunca autorizar (A8, 02/12/2026; aceite da coordenação pendente)

Decisão da usuária para o cenário 5 da P1-02. Uma sessão de suporte em modo escrita (impersonação da conta do responsável, sem contexto Kids, perfil, desktop ou SID parental) pode ler a revisão e registrar `deny` ou `withdraw` em nome do responsável. `allow` é recusado em três camadas: a rota e o repositório (403 `CONSENT_SUPPORT_ALLOW_FORBIDDEN`) e o CHECK `profile_consent_decisions_support_never_allows_ck` (migration Auth `0050`). A revisão do suporte sempre traz `canAllow: false` e `reauthenticationRequired: true`: autorizar continua exigindo o login recente do próprio responsável.

O repositório não aceita o cabeçalho como prova. Ele confere, no mesmo SQL e de novo no instante da gravação, a família de impersonação viva (não revogada, não vencida, em escrita) do par alvo/operador e o operador ativo com papel `superadmin` ou `admin`. A guarda `manage_consents` do responsável continua obrigatória, assim como o CAS por autor e a idempotência. A decisão é gravada com o `userId` do responsável (a FK da autoridade é dele) e o operador em `support_actor_user_id`; a auditoria leva o mesmo operador em `impersonatorId`. O hash do pedido inclui o operador: o responsável não reaproveita o `requestId` do suporte.

O BFF do member-shell e a UI Kids continuam recusando o suporte. Expor a retirada pelo suporte no produto é decisão da coordenação. Provas: `tests/db/family-identity.test.ts` (três testes "suporte …" com SQL e HTTP reais) e `tests/integration/http-server.test.ts` (o caminho do suporte e as recusas de cabeçalho).

## Transporte de autoridade para os consumidores

Revisão da coordenação A7: os controles Members e as autorizações Auth são componentes irmãos
estáveis, com chave por perfil. A leitura pendente ou falha dos limites não impede abrir a
finalidade. Quando os limites chegam, não remontam o cartão nem apagam a marca de leitura ou a
tentativa em curso. Regressão inclui Members pendente, Auth respondendo e chegada tardia dos
controles. A prova visual integrada de cadastro/Limites está no workflow de interfaces.

O adapter `createConsentHttpGateway`, no Members, consulta o estado atual no Auth com credencial interna, seleção canônica e prazo limitado. Não envia identidade declarada pelo navegador nem guarda consentimento em cache por perfil, curso, instituição, ingresso ou SKU. Confere perfil, finalidade, contexto e validade após ler a resposta; resposta expirada, de outro contexto ou com dados extras é recusada. Negativa, pendência e indisponibilidade permanecem distintas de um aceite. Não há fallback por preferência operacional ou licença comercial.

Esse transporte ainda não está ligado aos consumidores. Ele será composto depois da autorização de identidade e junto às políticas parentais e pedagógicas específicas da operação. Sua preparação tem seis testes focados e 31 asserções; não equivale a liberar microfone, câmera, publicação ou IA.
