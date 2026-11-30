# Adendo de implementação: direitos sobre trabalhos próprios

O contrato documental congelado em `execucao.json` permanece como baseline. Este adendo registra duas extensões dos schemas de runtime de Core necessárias para implementar P1-03; não cria produto, preço ou autorização de publicação.

- `ResourceRef.kind = created_work`: identifica um trabalho persistido por `workId` e ferramenta. O dono da criação comprova o vínculo com o perfil e com o documento existente. Um identificador ou data enviados pelo navegador não comprovam propriedade nem cobertura anterior.
- `GrantSource.kind = work_continuity`: identifica o recibo persistido que fundamenta a continuidade. Não representa novo pagamento, assinatura ou concessão manual. Não pode gerar outra continuidade de si mesma.

Members produz a decisão e as concessões; os serviços donos do conteúdo produzem os fatos de propriedade, cobertura e política. Consumidores: operações de criação, player e ferramentas. O navegador solicita uma ação; não fornece a prova autorizadora. Uma licença de curso ou biblioteca exige resolução de conteúdo pelo seu dono antes de gerar um recibo; o algoritmo não inventa uma hierarquia de recursos.

Encerramento comercial comprovado pode emitir concessões de edição/execução até 30 dias e consulta/exportação até 90 dias, contados do término real. Ações dependem das permissões comprovadas anteriormente. As concessões têm como recurso somente o trabalho já iniciado; não autorizam novos inícios, outro trabalho, publicação social ou editor livre. Recursos específicos, como tentativa e execução, exigem igualdade do identificador de origem e destino. Bloqueio por segurança não emite continuidade automática.

IDs estáveis do recibo e das concessões são necessários à retomada: atraso ou repetição do worker não aumenta a vigência. A autoridade atual de identidade, admissão e controles parentais continua obrigatória em cada operação. Fonte desconhecida é recusada; indisponibilidade ou versão divergente mantém motivo temporário, permitindo regularização sem simular perda definitiva de um direito.

Os schemas e algoritmos estão cobertos por testes focados. Persistência dos recibos, emissão efetiva/auditada da continuidade, worker, resolução de conteúdo e ligação aos guards ainda são parte aberta de P1-03. Este adendo não declara o prazo de continuidade operacional.

## Ponte de identidade atual por ação

`AccessIdentityRequest` e `AccessIdentityScope` são contratos de runtime de Core para a consulta Members→Auth. A requisição interna seleciona ator, perfil e ação. Auth revalida a sessão persistida; `actorId` identifica a conta emissora da sessão, e `effectiveProfileId` identifica a criança. Nenhum papel, família ou versão declarados substituem a consulta atual da relação. A resposta tem validade máxima de dois segundos, limitada também pelas provas que expiram antes; cada operação solicita nova decisão.

O adulto que acompanha progresso pode ler, mas não editar por consequência dessa permissão. O aprendiz precisa da autorização atual do aparelho e do seu perfil; não assume gestão ou mediação. Custódia em recuperação e sessão de suporte declarada não autorizam este fluxo. O consumidor trata erro, versão incompatível e resposta fora do perfil como indisponibilidade. A factory HTTP está testada e registrada no servidor Auth com DI real. A troca dos guards e as rotas públicas de família continuam pendentes.

## Transporte de cotação e unidade de perfil extra

`PriceSchedule.unit = additional_profile` distingue o perfil adicional do contrato familiar. `CommercialTerms`, `FamilyPricingQuote` e `FamilyQuoteClaim` são contratos de runtime de Core produzidos pelo Catalog, destinados ao checkout e à reserva do pedido. O envelope liga cada componente à revisão imutável da oferta, ao preço, ao contexto e aos termos apresentados. A reserva usa `claimedAt`; não inventa aceite de termos nem confirmação financeira. O catálogo atual ainda não entrega o snapshot comprado ou o fulfillment novo: esses consumidores continuam em implementação, conforme o [registro de cotações](catalogo-cotacoes.md).


## Cerca do protocolo legado de exclusão

A purga antiga do painel elimina criações por conta e por perfil. Ela não pode ser aplicada a uma família durável, a um responsável canônico nem a uma conta cujo UUID coincida com perfil de terceiro. Auth recusa o preparo com `ACCOUNT_REMOVAL_REQUIRED` antes de entregar qualquer escopo ao painel; a exclusão direta revalida a mesma restrição.

Contas ainda compatíveis com a cascata legada recebem uma intenção persistida em `account_deletion_preparations`, separada do bloqueio de moderação. A preparação mantém seu escopo nos retries; a intenção não é apagada junto do usuário. Escritores de conta usam a mesma trava da preparação e recusam atualização ou reutilização do sujeito com `ACCOUNT_DELETION_IN_PROGRESS`. Consultas de identidade, família, convites, estudo, sessões e admissão verificam a intenção além do status ativo. Não existe cancelamento implícito por edição administrativa.

Prova PostgreSQL da reativação após preparo: falhava antes da correção e passou depois. A regressão também cobre moderação reversível sem intenção, status divergente, repetição, recibo e tentativa de reutilização de UUID. A borda Admin prova que a recusa antecede qualquer purga externa. Isto cerca o protocolo antigo; o protocolo completo de remoção de conta adulta com preservação do perfil infantil, encaminhamento de recuperação e execução distribuída permanece aberto em P1-02/P1-20.


## Entrega discriminada e seleção tardia de perfis

O runtime V2 ainda não usado em produção passa a registrar `component.delivery`. `resource_access` contém recursos, ações e capacidade; `family_profile_extension` contém o vínculo ao componente familiar da mesma compra ou à licença familiar anterior e sua versão, a quantidade adicional adquirida e a seleção `pending_selection|selected_profiles`. Removem-se os antigos campos de recursos soltos do componente V2. Compras V1 efetivas não são convertidas.

A extensão não fabrica concessões sobre um curso nem aumenta cobertura de biblioteca. Na mesma compra, o parser exige plano com Jornada Kids e capacidade familiar, o mesmo calendário/acordo/período adquirido e quantidade de extras igual à linha cotada; duplicidade de perfis selecionados é recusada. A compra pode ficar com seleção pendente antes de existir perfil infantil. Isto representa capacidade comprada; não concede acesso antes da alocação. Na licença anterior, existência, titularidade, tipo, versão e calendário atuais devem ser revalidados pelos casos de uso financeiros/Members. A autorização não vem do JSON do comprador.

`FamilyOfferBenefits` é o contrato compartilhado entre Catalog e checkout. Cada componente da cotação congela os benefícios da revisão, por unidade adquirida. Comprar dois extras ou duas licenças de biblioteca muda a quantidade faturável, sem reescrever a cobertura de cada licença. Aprovação do contrato de runtime e testes não conclui P1-05: construção/aceite/persistência do pedido, financiamento, resolução de recursos, alocação e entrega durável continuam pendentes.


## Versão de runtime dos schemas compartilhados

Os schemas compostos pelos serviços precisam usar a mesma versão de Zod do Core/root, `4.3.6`. O CI identificou Auth com Zod4.5.4 compondo uma lista com o schema UUID de Zod4.3.6, incompatível no contrato tipado interno (`_zod.version.minor`). Auth, Catalog, Funnel e Payments passam a fixar4.3.6, como Core e Members; não há conversão de schemas ou asserção de tipo para esconder a incompatibilidade. O validador genérico do preparo comercial volta a consumir diretamente o schema compartilhado.

A regeneração do lockfile conserva as demais resoluções. Os tipos Bun já resolvidos em1.4.3 foram fixados em Auth/Catalog/Payments e marketing-contracts para evitar atualização colateral desses tipos durante a resolução; os SDKs terceiros mantêm suas próprias dependências. A instalação com lockfile congelado foi verificada sem executar scripts de instalação. A qualificação de tipos permanece no GitHub.
