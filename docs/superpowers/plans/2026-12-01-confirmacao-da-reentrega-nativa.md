# Confirmação atômica da reentrega nativa

Continuação da qualificação histórica dos leitores, sem criar autoridade por cópia. A inspeção encontrou `grantMany` pulando matrículas físicas ativas antes de um commit que podia gravar só o marcador durável. O resultado administrativo posterior podia indicar revisão, mas o webhook confirmava a entrega. Reproduzir no HTTP/HMAC real antes de alterar o contrato.

## Contrato e sequência

- [x] Criar regressões em `packages/multiplayer/tests/integration/independent-entitlement-access.test.ts`: curso legado sem original; combo com esse curso e Mural/visitante novos; dedupe válido de um original nativo. As negativas exigem 503, marcador ausente, nenhum original fabricado e rollback de todo item novo.
- [x] Acrescentar à porta `IndependentEntitlementGrantWriter.commit` o campo privado opcional:

```ts
requiredExisting?: readonly { id: string; version: number }[]
```

- [x] `GrantManualEntitlementService` conserva o agregado físico para classificação da idempotência/conflito e passa os IDs/versões existentes ao writer. Isso não transforma `isActiveAt` físico em autoridade.
- [x] O writer copia/valida as referências antes de qualquer await; teto conjunto de 130 itens, UUIDs/versões válidos e sem duplicação entre referências/novos. Sob o lock real da conta e na mesma transação dos originais, conferir as referências com relógio fresco e `readAccessByIds` real: dono, versão esperada, origem manual, autoridade nativa independente e atividade comprovada. Prova em revisão não pode ser confirmada.
- [x] Versão diferente causa conflito e rollback completo, inclusive se novos itens já foram inseridos. Usar exceção privada capturada fora da transação para converter em `conflict`; não retornar `conflict` depois de inserir itens e deixar o commit parcial acontecer. Prova ausente/inválida lança `ENTITLEMENT_ACCESS_UNAVAILABLE` e reverte o lote.
- [x] Uma entrega interna inédita sem itens/referências não pode criar marcador. Preservar a deduplicação de um marcador já commitado com originais verdadeiros. Nenhuma nova migration nem adoção de recibos legados.
- [x] Conferir corte administrativo real intercalado entre classificação e commit: o CAS não pode aceitar versão antiga, nenhum novo benefício/marker fica persistido, e o retry classifica o conflito atual.
- [x] Rodar o arquivo SQL/HTTP real, a regressão Members e os tipos completos de Members/testes Multiplayer. Rever os aliases/relógios, a retenção do marcador e as confirmações pós-commit. Não mudar a semântica da confirmação de uma escrita realmente commitada que perde sua resposta.
- [x] Registrar evidência e comitar localmente. O consumidor financeiro, a recuperação histórica e a autoridade escolar continuam nos gates próprios. Não publicar nem usar staging/produção.
