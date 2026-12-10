# MP-13: fronteira financeira e normalização de direitos

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

Detalhamento técnico do contrato já aprovado. Não reduz a entrega e não habilita o recurso. A publicação continua condicionada ao aceite integrado da matriz.

**Estado histórico anterior à nova proposta:** MP-13 concluída e revisada localmente no modelo anterior, com [aceite e evidências](../../../qa/multiplayer/MP-13.md). O transporte privado versionado, o contrato comercial V2, a conta real e os direitos normalizados são autoridades distintas; não são dois produtores concorrentes de permissão. A implantação e as etapas online continuam próprias.

A qualificação para o modelo Família está reaberta: sujeito beneficiário, dois responsáveis, base única, extras e novo contrato financeiro precisam ser compostos com o remoto. As provas abaixo não autorizam restaurar o modelo antigo nem mudar contratos existentes.

## Dois proprietários, duas provas

Payments conhece o dinheiro, a assinatura e o ledger. Em um checkout anônimo, ainda não conhece a conta do Auth. Portanto, não preenche `accountId` com lead, perfil, consumidor ou UUID inventado.

O produtor publica uma referência pequena a um snapshot financeiro interno versionado. O snapshot contém fonte real, consumidor, estado, referência ao contrato aceito e capturas com datas/períodos efetivamente registrados. Não contém contato, cartão, token ou metadata livre. O adaptador de entrega resolve a conta confirmada e produz o contrato final de direitos V2 com `accountId` real. O benefício vem do snapshot de compra, ou do mapa legado aprovado, nunca do preço ou do nome do produto atual.

## Versão e imutabilidade

- Uma fence por fonte financeira: pagamento avulso ou assinatura real. Pagamento de ciclo usa a fence da assinatura.
- O lock de fonte precede os locks de agregado em `save` e em `recordPaidCycle`. A gravação do pai também deve publicar a mudança da confirmação no ledger.
- Comparar fatos canônicos para evitar versões causadas somente por timestamps de claim, cartão futuro ou telemetria. O contador da assinatura não é prova de período pago.
- Snapshot completo, cabeça e evento de outbox pertencem à mesma transação financeira. Hash dos fatos separado do hash do snapshot versionado. Snapshots publicados são imutáveis.
- O evento aponta para fonte, versão e hash. Sua deduplicação inclui a identidade do evento/versão, pois o agregado terá várias mudanças ao longo da vida.

## Limites e leitura

O snapshot financeiro pode conter até 4.096 capturas e tem limite explícito de 2 MiB. Não truncar datas, fontes ou intervalos para caber no evento de 64 KiB. A outbox transporta somente a referência, e a leitura S2S privada confere o consumidor proprietário.

A leitura deve informar a cabeça atual e a observação fresca, não apenas devolver uma versão paga antiga. Uma versão exata antiga comprova história; não comprova o direito atual depois de um estorno. Observar de novo após resolver o comprador e recusar prova vencida depois da espera pelos locks. O lease deve respeitar o limite já aprovado de quinze segundos e o instante T conhecido.

Captura PAID sem confirmação no ledger do pai não autoriza cobertura. Período ou instante de revogação desconhecido permanece explícito; o consumidor não deriva prova de `updatedAt`, data de recebimento ou maior vencimento encontrado.

## Consumidor

Inbox com identidade, versão e hash; cabeça persistente por fonte mesmo com zero intervalos; resultado aplicado ou obsoleto registrado. Concessão, intervalos, projeção, época e outbox de direitos pertencem à mesma transação de Members. Conteúdo diferente na mesma versão/evento é conflito, não replay bem-sucedido.

O grant V2 deve respeitar a mesma fence financeira. Proteger só a projeção de hospedagem deixaria uma notícia antiga restaurar outra parte do acesso. Compras avulsas empilhadas usam a âncora efetivamente gravada em Members, sem recalcular do pagamento quando o novo período começa no futuro.

Cancelar renovação conserva o período pago. Revogação e estorno têm efeito explícito e mantêm a proveniência de cada fonte. Concessões manuais e licenças não ganham `subscriptionId`; uma licença independente não some com o cancelamento familiar. Exclusão da conta é terminal pela fence existente.

A precedência administrativa é aplicada por captura antes da união financeira. Dinheiro anterior à suspensão é cortado no seu instante e não ressuscita com uma restauração posterior. Pagamento durante a suspensão não ativa um período futuro após a liberação. Dinheiro estritamente posterior à liberação conserva seu próprio período, limitado pela próxima suspensão. Extensão de matrícula ativa não reduz cobertura paga legítima. A fonte manual mantém o prazo realmente pedido, separada do dinheiro; estorno não apaga essa permissão independente.

Pagamento e liberação administrativa no mesmo instante não têm uma ordem comum demonstrada entre serviços: a composição fica em conferência. O mesmo vale para uma revogação anterior cujo instante não é conhecido. Não usar a versão financeira nova, o recebimento do evento ou a validade resultante como prova de novo dinheiro ou nova intenção humana. Os comandos negativos são conservados mesmo se uma revogação e restauração no mesmo milissegundo produzirem lacuna manual vazia. Ver [checkpoint de composição](../../../qa/multiplayer/MP-13-precedencia-financeira-admin.md).

## Revisão e aceite

O estado normalizado distingue uma fonte resolvida, inclusive vazia, de uma pendência de conferência. Pendência não recebe um instante de revogação inferido do relógio. As maiores versões conhecidas das dependências são retidas durante a pendência; recuperação não aceita uma autoridade mais antiga. Uma decisão administrativa conhecida como inexistente não produz um intervalo manual positivo. O contador normalizado e a definição da fonte são persistidos em histórico imutável, com o ponteiro atual e a referência de outbox no mesmo commit. A definição conserva proprietário e beneficiário, sem expandir matrícula de perfil para a conta inteira.

`HostingSourceChange.sourceVersion` pertence à fonte normalizada de Members. A versão bruta de Payments, o CAS das ações administrativas e a revisão da decisão de benefícios são dependências separadas, preservadas na evidência. Uma mudança de mapa comercial não se apresenta como uma nova decisão humana nem como uma nova versão financeira. O escritor da cabeça normalizada deve comparar a evidência sob o lock, atribuir sua própria revisão monotônica somente quando os fatos mudarem e conservar snapshots vazios. Um candidato calculado em memória não substitui essa persistência nem comprova autorização por si só.

Exigir SQL real com duas conexões/processos, falha de outbox, pagamento filho antes do ledger, conferência posterior, replay, versão obsoleta, conteúdo conflitante, zero intervalos, estorno seguido de notícia paga antiga e fontes sobrepostas. Nenhum writer ou rota pública é liberado só porque o transporte já funciona.

A projeção de execução lê os ponteiros atuais, inclusive zero e pendência, sem recorrer à última versão positiva dos intervalos antigos. A leitura faz orçamento acumulado de fontes, metadata, bytes armazenados e janelas antes de autorizar. Fontes da conta atendem perfis novos; fontes individuais respeitam o beneficiário. Uma pendência não fabrica uma data de expiração nem retira uma capacidade coberta por outra fonte confirmada. Isso não dispensa a conferência financeira fresca nem as autoridades de Auth, controles e licenças. Ver [recibo da leitura atual](../../../qa/multiplayer/MP-13-leitura-atual.md).

Para contratos novos, `scope.normalizeRights()` liga a observação verificada pela unidade às matrículas reais e ao contrato cumprido da mesma transação. O lote confere o conjunto inteiro de produtos, derivados conhecidos e a autoridade administrativa em lote; reaproveita capturas por fonte/âncora. O teste de projeção já usa essa ligação, sem permissão manual artificial. O lease é conferido antes do commit e na leitura de execução. A reação administrativa e o consumidor completo foram integrados e revisados. Legado sem contrato/proprietário comprovado permanece retido, com suas fontes independentes preservadas; a transição comercial continua na MP-28. Ver [normalização transacional](../../../qa/multiplayer/MP-13-normalizacao-transacional-real.md).

O leitor já confere a cabeça financeira atual e seu corpo/recibo, com referências deduplicadas e orçamento total antes dos corpos. Dependência obsoleta, ausente ou inválida não usa snapshot pago antigo. Decisão e projeção respeitam o limite absoluto da observação, além do vencimento conhecido; outro relógio de leitura não o renova. A política atual é V7, com normalizador financeiro V4 e recusa de réplica anterior. Fonte explicitamente indisponível não serve como prova positiva, mesmo com identidade do normalizador atual. Além do lease, confere os benefícios da matrícula original e a revisão administrativa atual; ausência explícita de hospedagem permanece negativa conhecida sem exigir consulta monetária. A atualização automática e a reação do Admin já atendem os contratos novos cumpridos. As fontes manuais iniciais e o consumidor completo foram conferidos no aceite. Legado sem prova permanece em conferência; a criação e admissão de licenças institucionais pertencem à MP-14. Ver [lease na execução](../../../qa/multiplayer/MP-13-lease-financeiro-na-execucao.md), [benefícios originais e seleção](../../../qa/multiplayer/MP-13-beneficios-originais-e-selecao.md), [Admin na leitura](../../../qa/multiplayer/MP-13-conferencia-admin-na-leitura.md) e [capacidade na execução](../../../qa/multiplayer/MP-13-capacidade-na-execucao.md).

O transporte autenticado Members → Gateway → Funil → Gateway → Payments já tem portas e rotas limitadas. Funil confere a compra original e seu comprador antes do RPC financeiro; os dois clientes usam sua própria identidade de borda. Leitor estrito e pedido são compartilhados no Core. O limite interno de observações de Payments está separado do checkout, com padrão opcional de 1.200/min/consumidor/instância. A reserva SQL entre réplicas já tem prazo, retomada e conclusão por token, sem renovar a prova financeira ou segurar locks na rede. A execução já liga esse fluxo à unidade financeira, com seleção por benefício original, quatro trabalhos paralelos, teto de doze segundos e cancelamento. A reação do Admin e o consumidor completo também estão integrados; a entrada autenticada grava a fila durável antes de confirmar a entrega. Ver [cliente de refresh](../../../qa/multiplayer/MP-13-cliente-refresh-members.md), [reserva durável](../../../qa/multiplayer/MP-13-reserva-refresh-financeiro.md) e [composição automática](../../../qa/multiplayer/MP-13-refresh-automatico-na-execucao.md).

A revisão reproduziu a perda de durabilidade nos caminhos síncronos antigos. O lote privado já conserva identidade e execução antes do efeito, e retoma a criação incerta somente por leitura. Isso não representa defeito verificado em produção nem autoriza reenviar POST. Os limites e testes estão no [recibo de durabilidade](../../../qa/multiplayer/MP-13-durabilidade-criacao-financeira.md).

A reversão de crédito confere a primeira captura e a assinatura reais, com dono, plano, valor, cancelamento e ausência de dinheiro ou prova integral efetiva. Liberação e reserva de estorno são um único CAS, com dependências bloqueadas e prazo original até o commit. Fonte em conferência não autoriza novo crédito, mas preserva a verdade de um efeito já executado. A primeira concessão e a renormalização agora conferem a reserva e a captura financiadora originais. O aceite prova que pagamento tardio após uma liberação conserva dinheiro, sem restaurar crédito ou direitos, e que um ciclo posterior integralmente pago mantém sua base independente. Ver [revisão de crédito](../../../qa/multiplayer/MP-13-credito-reversao-e-dependencias.md).
