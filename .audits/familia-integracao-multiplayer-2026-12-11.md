# Integração Multiplayer durante a revisão Família

Staging avançou de3e9f118f8c para b69d4d98a5 enquanto F48/F49 eram qualificados.
Merge preservado em956f36b4d1, sem sobrescrever o trabalho integrado:62 arquivos, incluindo
direitos de hospedagem, chaves parentais, verificações periódicas das salas, configuração
Railway e migrations. Este recibo não afirma que esses arquivos já foram revisados.

## Conferências necessárias na revisão integral

- [ ] Core: decisão de hospedagem e permissões parentais separadas de licença/financeiro.
- [ ] Família: limites, identidade nominal e composição, sem acesso por suporte/perfil indevido.
- [ ] Members: licença atual, fonte escolar/familiar, guardas e data de corte rechecadas.
- [ ] Multiplayer: janela original, réplicas, falhas de fonte, lease e perda de autoridade.
- [ ] Runtimes Python e experimentos: consumidor, protocolo e compatibilidade.
- [ ] SQL e Railway: geração oficial, ordem, configuração/flags e publicação real de staging.
- [ ] Tipos, suítes SQL e navegador da árvore integrada completa; sem herdar recibos de outra fonte.

A nova migration Members0319_multiplayer_parent_controls ocupa o número usado por uma
migration ainda isolada de F08. Antes de integrar a continuidade, preservar a0319 já integrada
e gerar oficialmente a mudança adicional sobre o snapshot atual; nunca renomear SQL ou
editar journal/snapshot à mão. Nenhuma migration de F08 foi aplicada em staging.

F45/F46 chegaram a staging pelo CI48756915112/3e9f, concluído com sucesso. Conferência
Railway posterior:27 serviços SUCCESS, nenhuma alteração pendente; Auth7b51c44f e
Members1ce332a6 em3e9f. As versões anteriores72f13 estãoREMOVED. Os aplicativos que não
mudaram mantêm sua fonte anterior; igualdade artificial de SHA não justifica redeploy.
