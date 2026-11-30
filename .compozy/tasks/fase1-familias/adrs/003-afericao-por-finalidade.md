# ADR003 — aferição por finalidade, evidência e política revisada

Escopo P1-02. Implementa o capítulo02 da proposta técnica; não aprova método jurídico nem publica política real. A fase continua sem liberação comercial.

## Separação de fatos

A faixa etária apurada é um fato, a suficiência para uma operação é uma decisão por finalidade e a responsabilidade parental tem sua própria prova. E-mail, pagamento, declaração de nascimento e revisão humana não recebem o mesmo significado. Uma idade adulta confirmada não cria guarda sobre uma criança; uma guarda não torna o nascimento declarado verificado.

O ledger etário produz o AgeAssuranceDecision já contratado no Core. Consumidores recebem faixa, confiança, finalidade, prazos e referências. Evidências detalhadas ficam no Auth; o registro não precisa copiar documentos ou nascimento para outro serviço. Nome/birthDate continuam no cadastro privado que já possui esses campos.

## Política e métodos

Cada política imutável tem finalidade, tipo de sujeito, versão, métodos permitidos, faixas admitidas, prazo máximo e tratamento do inconclusivo. Rascunho não autoriza operação. Publicação exige admin atual, leitura/revisão explícita do conteúdo/hash e recibo persistido com FK; referência inventada não conta como aprovação. Substituição usa a versão publicada esperada, e retirada é terminal/auditada. Não publicar política real por script do agente.

O primeiro conjunto implementa declaração e revisão humana, com registros distintos. Declaração conserva confiança insuficiente e resultado inconclusivo; não é promovida automaticamente a verificação suficiente. Revisão humana exige operador atual autorizado e registro explícito da avaliação, referência e validade limitadas pela política. Nenhum adaptador de provedor inexistente pode emitir fato verificado. Integração de provedor pode ser acrescentada por contrato próprio quando contratada, sem ser requisito universal.

Somente a finalidade educacional restrita admite uma decisão operacional restrita diante de resultado inconclusivo, quando a política publicada o autorizar explicitamente. Isso não liga social, comunicação com adultos, voz, mídia, consentimento ou transferência. Negativa/ausência de prova nessas operações conserva regularização. Não confundir essa decisão com licença comercial ou prontidão da admissão.

## Evidência e decisão

Métodos de cada política são registros reais com identidade própria. A avaliação fixa sujeito, referência de método, evidência, versão de cadastro quando houver perfil, política revisada, faixa/confiança, operador e validade. Evidência/decisão são imutáveis; revogação é evento separado e não apaga histórico. Alteração do cadastro, revogação, retirada de política ou expiração impedem reaproveitar uma avaliação antiga como autorização atual.

Registro e recibo são idempotentes e atômicos com auditoria. Leitores conservam a menor validade até devolver dados. Escritores sensíveis revalidam sessão/autoridade atual dentro da transação, usando a janela já adotada pelo Auth. Não há HTTP sob locks. Segredos e documentos brutos não entram no ledger de operações ou logs.

## Integração da criação

O cadastro canônico por fonte deve conservar sua intenção durável, registrar a declaração real do responsável e manter os estados de regularização explícitos. A criação não pode chamar preservação de proprietário legado para fabricar uma prova histórica sobre criança nova. Admissão só confirma os requisitos de identidade/autoridade, reserva e materialização exigidos para a operação. Transferência manual continua exigindo duas aprovações distintas e aceite verificado; o ledger etário não substitui esse procedimento.

Antes da ativação: integrar criação, guardiões, leitores/BFF/UX e remoção adultaV2; qualificar políticas e sua revisão humana; confirmar produtor/consumidor implantados e retirar escritores anteriores. A implementação do ledger isolado não fecha P1-02.
