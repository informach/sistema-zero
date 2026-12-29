# MP-13: leitura das fontes atuais na decisão de execução

Data: 30/11/2026. Checkpoint local, com MP-13 ainda aberto. Não houve push, deploy, chamada ao provedor financeiro ou alteração de dados de clientes.

## Comportamento

A decisão de execução passou a ler `studio_hosting_source_heads` e o snapshot exato apontado por cada fonte. Uma versão atual resolvida sem intervalos não recupera uma versão positiva antiga. Uma fonte em conferência também não recupera janelas anteriores: se faltar uma permissão, a resposta é indisponibilidade, sem inventar expiração. Outra fonte confirmada pode continuar fornecendo a capacidade que efetivamente cobre.

As fontes da conta alcançam também perfis novos, sem duplicar concessões por perfil. Fontes individuais alcançam apenas seu beneficiário. O leitor recalcula os hashes do corpo e confere proprietário, definição, ponteiro, datas e versão. A forma institucional declarada não comprova licença, vínculo ou admissão; essa integração continua exigida em MP-14. O serviço ainda recusa espaços não públicos.

A projeção inclui a evidência atual, inclusive zero e pendência, em seu hash e conserva os IDs dos eventos de snapshot em `sourceEventIds`. As mudanças avançam a época e a outbox na transação real existente. A seleção antiga de intervalos positivos foi removida; `intervalIds` permanece como coluna de compatibilidade e fica vazia nas projeções novas.

## Limites e migração

O leitor adquire o lock da conta e faz uma consulta inicial somente de metadata. Limites acumulados: 4.096 fontes, 4 MiB de metadata, 8 MiB de snapshots e 4.096 janelas. Ultrapassar um limite causa indisponibilidade, sem truncar fontes. A segunda consulta busca os corpos exatos e confere novamente a metadata sob o mesmo lock.

A migration gerada oficialmente `0195_first_unicorn` acrescenta `snapshot_bytes`, calculado e armazenado pelo PostgreSQL, e `source_event_ids`. O tamanho armazenado evita descomprimir todos os JSON apenas para conferir o orçamento. O histórico de Members tem 196 migrations. Nenhuma migration anterior foi reescrita.

`HOSTING_POLICY_VERSION` passa a 2. A versão 1 é recusada pelo Core atual; a implementação anterior também recusa uma projeção cuja versão seja maior que a sua. Isso não altera a versão de rede nem do kernel. Não remover essa proteção para retornar à seleção antiga.

## Revisão e evidência

- Reproduzido com dados SQL idênticos: uma fonte na versão 2 vazia, mantendo um intervalo positivo legado da versão 1. A rotina anterior de seleção autorizou; a rotina atual negou. A escrita da projeção anterior foi revertida intencionalmente. O módulo temporário de reprodução foi removido.
- PostgreSQL e HTTP: 81 testes passaram, zero falhas, 416 asserções, dez arquivos. Inclui os seis cenários novos do leitor, ausência de expansão para irmãos, perfis novos, orçamento acumulado, corrupção de hash e resposta HTTP real 503 para pendência. Uma fonte independente preserva a capacidade confirmada, inclusive individual quando Multiplayer ainda está pendente.
- O teste de bytes usa snapshots vazios válidos, com dependências numerosas, para ultrapassar somente o orçamento de dados. Ele não depende do limite de janelas para passar.
- Core: 84 testes passaram, zero falhas, 686 asserções, 12 arquivos. Inclui a versão de política anterior e uma versão futura.
- Regressão Members: 2.861 testes passaram, 834 pulados, zero falhas, 25.921 asserções, 426 arquivos. Gates pulados não foram contados como SQL executado.
- Geração Drizzle sem diferenças, hashes preservados e journals/snapshots válidos nos cinco proprietários: Multiplayer, Members, Hub, Funil e Payments.
- Typechecks completos de Core, Members e Multiplayer passaram. Multiplayer inclui o projeto separado de tipos dos testes.
- Suíte completa de Multiplayer no runner protegido: 110 testes passaram, zero falhas, 515 asserções, 18 arquivos. Biome conferiu os 19 arquivos de código/testes alterados sem avisos, erros ou mudanças; `git diff --check` passou.

Os dados são controlados em banco descartável, com fatos normalizados explícitos. Os testes não são homologação de pagamentos nem prova de Auth ou licença. Recibos: `.cache/mp13-head-reader-*.log` e `.cache/mp13-head-legacy-selection-proof.log`.

## Continuação e implantação

Ainda falta ligar os normalizadores às autoridades reais e à prova financeira fresca, incluindo leitura depois dos locks, primeira concessão, caminhos legados/síncronos, precedência administrativa e fontes independentes. O leitor não transforma um hash íntegro em prova de autoridade financeira atual. O consumidor novo do Funil continua em 503 até o aceite completo.

Não há backfill automático a partir de intervalos positivos legados, de nomes de produtos ou do catálogo atual. A ativação requer inventário, mapeamento comercial e migração sustentados pelas provas reais. Retorno de aplicação conserva dados e bloqueia a funcionalidade incompleta; não apaga fontes nem ressuscita a consulta antiga. Este checkpoint não encerra MP-11, MP-12, MP-13 ou MP-14.
