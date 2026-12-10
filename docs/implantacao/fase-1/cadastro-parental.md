# P1-02 — cadastro privado e ponte de propriedade antiga

Revisão complementar048: o editor canônico não oferece o arquivamento legado
que libera vaga e oculta globalmente o perfil. A proposta não concede esse
poder unilateral ao principal; revogar guardião, encerrar fonte, remover adulto
e pedir exclusão verificada da criança são operações distintas. Nenhuma política
global foi inventada. A ação antiga permanece somente para legado comprovado.
O diretório/navegação parental por guarda ainda precisa do corte048003;
qualificar o componente isolado não prova esse percurso real.

Preparação do Auth para a área dos responsáveis. Desde a A7 (02/12/2026) a factory está registrada no Auth e no Gateway e o Kids a usa na aba Perfil (seção "Editor canônico no Kids"). Nenhuma família real foi ativada por isso. A P1-02 continua aberta.

## Quem administra

Na revisão integral de 10/12/2026, a proposta Família (páginas 14–15 e 19) prevalece sobre a restrição anterior por papel: ambos os responsáveis com prova nominal atual e `organize_activities` podem ler e editar o cadastro. Comprar, administrar pagamentos ou ter sido dono da conta não concede essa permissão. O vínculo com escopo restrito continua restrito; sem organização autorizada, nome completo e nascimento não são devolvidos por esta API. A permissão é apresentada como “Organizar atividades, cadastro e aparelhos” no convite e no acompanhamento. As referências históricas ao principal não mudam.

O diretório mínimo de crianças continua separado: acompanhantes usam suas permissões de progresso, comunicação, atividades e consentimentos. Não precisam ganhar acesso ao cadastro privado para exercer essas permissões. Suporte não vira responsável por entrar com a identidade da família.

## Leitura e alteração

`GET /auth/parents/profiles/:id/details` lê o cadastro privado autorizado, as versões do cadastro e da própria relação de guarda. Exige sessão parental atual; conserva o menor prazo de sessão, guarda, prova e janela de dois segundos até devolver os dados. Em recuperação, o responsável pode corrigir o cadastro para regularizar; isso não libera estudo. Nomes legados são conservados na leitura, sem truncar para atender à régua das novas edições.

`PATCH` usa o schema Core diretamente na borda e aceita apenas nome completo, apelido público, nascimento, avatar e telefone do perfil. Edição vazia, campos extras, nome em branco ou data impossível recebem400. Voz, visibilidade pública, licenças e consentimentos seguem seus próprios fluxos; este comando não os liga. A validação real do agregado continua responsável por data futura, regras de idade, URL e efeitos da confirmação de identidade.

O pedido contém `requestId`, `expectedDetailsVersion` e `expectedGuardianVersion`. Conta → usuário → perfil → sessão são travados nessa ordem. A sessão real, login com menos de quinze minutos e guarda/prova/permissão atuais são conferidos dentro da transação. O cadastro é salvo por patch seletivo, com incremento de versão e auditoria do ator real. Expiração até o fim do SQL desfaz cadastro, versão, recibo e auditoria.

Duas edições partindo da mesma versão não se sobrescrevem: uma confirma e a outra recebe409. Repetir o mesmo pedido devolve seu recibo, sem gravar novamente; usar a chave com outro conteúdo conflita. Replay também exige autoridade e sessão atuais. Reautenticar não muda o hash do pedido. O recibo contém apenas pedido, perfil e versão confirmada; depois dele a interface deve reler o cadastro atual, pois outra edição pode ter ocorrido.

## Migração e preservação dos escritores

`0039_cheerful_rocket_raccoon` foi gerada pelo script oficial. Acrescenta `profiles.details_version` com default1 e CHECK positivo, além da tabela de recibos `profile_details_operations`. O índice é exclusivo da tabela criada na própria migração. Não há índice novo sobre tabela ativa, reescrita de0038, mudança de ID ou adaptação de saves de teste.

Recibos guardam hash do comando, perfil, autor histórico, versão e hora, sem cópia dos campos privados. O autor não possui FK que impeça remover seu login; a referência ao perfil acompanha sua purga. A remoção adultaV2 deve considerar esse novo registro histórico, além dos demais domínios, antes de cumprir retenção/regularização. Este bloco não implementa essa remoção.

Todos os caminhos de edição do repositório passam pela mesma persistência seletiva e pela versão. O conversor de linha e a trilha antiga de voz foram extraídos, mantendo os leitores por conta/IDs e o fluxo legado de consentimento. A nova edição privada não cria eventos de voz.

Antes de ativar custódias canônicas, confirmar implantação do Auth com0039, consumidores compatíveis e retirada dos escritores anteriores; depois integrar BFF, diretórios, edição, consentimentos, admissão e telas. Não rodar backfill enquanto a interface pública ainda usa a grade financeira. Rollback do código não apaga coluna ou recibos e não permite retornar a escritores que ignorem guarda/versão depois da ativação. Neste estágio a alteração é aditiva e nenhuma família real foi ativada por ela.

## Cerca dos fluxos antigos

Edição e arquivamento por proprietário financeiro recusam custódia explícita ou qualquer histórico de guardião, inclusive se alguém zerar a coluna de custódia. A conferência ocorre sob lock do perfil. Isso também vale quando o comprador ainda é principal: perfis canônicos devem usar o fluxo autorizado, sem uma segunda entrada por propriedade.

`listLegacyForSession` conserva apenas os perfis legados da conta ativa, sem custódia nem histórico. A seleção de irmãos antiga exige perfil próprio legado e retorna somente outros perfis desse escopo. Esses caminhos não descobrem crianças canônicas pela conta financeira. Leitores internos/administrativos por conta ou IDs permanecem modelos de dados e não constituem prova de autoridade.

Arquivar uma criança canônica ainda precisa integração própria. A [autoedição no estudo](autoedicao-estudo.md) tem API e interface Kids integradas e qualificadas no0228. Não reutilizar o arquivamento antigo, pois encerrar um cadastro não pode ignorar outros responsáveis e fontes de acesso. O modelo novo de irmãos do Arquipélago pertence à sua reconstrução; a ponte financeira antiga não autoriza a consulta canônica.

## Verificação

SQL completo169testes/752asserções. RED reproduziu edição e arquivamento indevidos pelo comprador, os leitores quebrados durante a extração e validação HTTP500; os cenários foram corrigidos. [Reviews-008](../../../.compozy/tasks/fase1-familias/reviews-008/_meta.md) registra os dois achados independentes e sua resolução. Há provas de principal diferente do comprador, CAS concorrente, replay, login encerrado/antigo, limites de autoridade e rollback integral.

HTTP legado59/240, estudo28/151, admissão/escritas legadas20/86 e unidades10/25 foram executados neste bloco; migração passou no guard de índices e no drizzle-kit check. Tipos e verificações globais serão qualificados no GitHub no SHA publicado. Esses resultados não equivalem a implantação, interface pronta ou conclusão da etapa.

## Editor canônico no Kids (A7, 02/12/2026)

`createParentProfileDetailsRoutes` (member-shell) exige sessão própria do responsável no documento,
mesma origem e corpo estrito de até 8 KB, e confere o recibo (`requestId`, perfil e versão maior que a
esperada). Mapeia 404 com código conhecido para `PROFILE_NOT_FOUND`, 403 de recência para `PARENT_REAUTH_REQUIRED` e os três
conflitos 409 com frase própria; resposta fora do contrato vira 503. No Kids, `profile-editor.tsx` lê
o cadastro antes de abrir o formulário. O editor temporário antigo exige200 com prova positiva
`{kind:'legacy_profile',profileId}`. O Auth só a emite para perfil próprio ativo, custódia nula e
ausência de qualquer histórico de guarda, sob sessão parental atual. Um404, inclusive de quem não
tem permissão, nunca abre esse editor;404 de rota/infraestrutura desconhecida vira503 no BFF.
Falhas mostram "Tentar de novo", sem oferecer PATCH legado para perfil canônico.
O formulário canônico envia só o que mudou (nome, apelido público, nascimento), com
`expectedDetailsVersion`, `expectedGuardianVersion` e um `requestId` estável por conteúdo e versões:
repetir depois de perder a resposta usa o mesmo. Conflito relê o cadastro. Perfil público e fala saem
do formulário canônico porque são autorizações próprias na aba Limites. Mudar o nascimento avisa que
a idade precisa de nova conferência (o Auth sobe `ageVersion`). Testes:
`member-shell/tests/parent-profile-details-route.test.ts` (9/69) e
`community-kids/tests/profile-canonical-editor.test.tsx` (8). Arquivamento canônico continua sem
integração.
