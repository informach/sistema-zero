# ADR005 — cancelamento terminal de uma criação pendente

Escopo P1-02. A intenção Auth conserva a reserva original completa e seus IDs.
Cancelar exige operação própria durável e não altera o comando original. O RPC
privado recebe os dois, nunca um pedido financeiro do navegador ou um perfil pronto.

Cancelamento pode chegar antes da reserva, depois dela ou após resposta perdida.
Members registra uma cerca terminal que impede RPC tardio e reutilização da operação
ou alocação por qualquer escritor, inclusive em outra fonte. Não inventar recibo
de reserva quando ela nunca ocorreu. O recibo de cancelamento usa o ledger existente;
a nova tabela apenas vincula os IDs terminais e o hash original, sem novo contador.

Se houve reserva, conferir o recibo e a alocação exata: fonte, perfil e família.
Encerrar somente essa alocação pelo mesmo CAS compartilhado da liberação comum.
Fonte expirada/revogada não impede limpeza; alocação já encerrada não é reaberta.
Concessões, outras fontes e outros perfis não são cancelados. Não encerrar uma
alocação comum apenas porque seu ID foi apresentado como reserva.

Operações usam ordem total de IDs, depois fonte e alocação global. Escritores comuns
também respeitam a terminalidade. Tudo é transação local com janela/timeout e
rollback integral; não há HTTP sob locks. Retry exige o mesmo comando e nonce.

Auth deve distinguir cancelamento solicitado de cancelamento remoto confirmado,
retentar a compensação durável e impedir ready diante de cancelamento/arquivo ou
autoridade atual insuficiente. Só ativar o consumidor após o produtor implantado.
Este produtor isolado não conclui o worker, a UX ou a etapa P1-02.
