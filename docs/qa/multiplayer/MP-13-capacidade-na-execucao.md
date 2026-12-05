# MP-13: capacidade na execução

01/12/2026. Blocos D/E do subplano de capacidade concluídos e revisados. Lote privado, sem habilitação, deploy ou transação financeira real. MP-13 permanece em implementação.

O produtor e o leitor compartilham normalizador financeiro V3, com hash próprio; política de execução V7. Normalizadores V1/V2 não renovam uma permissão financeira, e o watermark da fonte impede que sobrescrevam a versão nova. Ausência original e explícita de hospedagem permanece uma negativa conhecida. Fontes administrativas independentes não exigem dinheiro fictício. Protocolo de rede, manifesto e kernel permanecem V1.

A matriz liga os limites reais de Payments à unidade financeira e à projeção reais de Members. Para cada uma das três causas, confere retirada da autoridade financeira e da cauda individual, preservação de restauração administrativa com seu prazo exato, incremento de época, outbox e repetição estável. Outra compra da mesma conta continua autorizando pela sua própria fonte. A política substitui um cache V6 por V7 com uma única época/evento.

Na revisão, um teste vermelho demonstrou que conferir identidade V3, hash e lease ainda permitia uma proposta positiva vinculada a uma cabeça financeira explicitamente indisponível. O leitor agora recusa essa cabeça como prova positiva antes de compor as fontes. O teste passou depois da correção; nenhum histórico positivo é usado como fallback.

Os tipos completos também detectaram que o SQL de uma fixture de Payments estava sendo construído com a versão de Drizzle de Multiplayer. A construção desse dado financeiro de teste passou para um auxiliar de Payments, usando seus próprios tipos e o mesmo diário/lock de fonte. O auxiliar exige o ambiente descartável. Não houve cast para esconder a incompatibilidade, importação de node_modules ou mudança de dependências.

Verificação:

- Multiplayer completo com PostgreSQL/Redis, após a correção do leitor: 170 passaram, zero falhas, 870 asserções em 21 arquivos; recibo `.cache/mp13-capacity-all-multiplayer-final.log`.
- Core/Members completos: 7.614 passaram, 834 pulados, zero falhas, 295.142 asserções em 696 arquivos. A alteração posterior do leitor foi conferida pela suíte integrada completa acima.
- Payments SQL no bloco C: 320 passaram, cinco pulados, zero falhas, 1.792 asserções. Payments sem banco: 754 passaram, 369 pulados, zero falhas.
- Tipos completos de Core, Members, Payments e Multiplayer, fonte e testes, passaram. Biome dos sete arquivos passou; whitespace limpo.
- Vermelhos/retomada: `.cache/mp13-unavailable-normalizer-red.log`, `.cache/mp13-capacity-policy-red.log`, `.cache/mp13-current-unavailable-reader-{red,green}.log`. Tipos finais em `.cache/mp13-capacity-{core,members,payments-helper,multiplayer-src,multiplayer}-types*.log`.

O limite permanece em conferência, sem reset automático ou remoção de auditoria. Recuperação de capacidade requer manutenção auditada e revalidação completa. Antes de implantação futura, auditar colisões da nova chave reservada e aplicar a migration privada, drenar escritores anteriores e publicar o conjunto compatível. Nenhuma variável nova. Revisão de estorno integral, matriz HTTP completa até Members e primeira concessão permanecem no plano superior.
