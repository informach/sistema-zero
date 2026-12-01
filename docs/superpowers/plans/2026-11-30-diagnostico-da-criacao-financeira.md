# Diagnóstico e retomada administrativa da criação financeira

Subetapa D do plano de recuperação, dentro de MP-13. O plano completo já está autorizado. Implementar em sequência com revisão; nenhuma publicação isolada. As etapas A/B/C têm checkpoints privados, mas homologação de boleto pago, estorno externo e concessão financeira completa continuam pendentes.

## Contrato

O Admin precisa reconhecer a compra cuja resposta de criação se perdeu e o aviso que não terminou de ser conferido. A aba Vendas > Operações conserva a navegação e os componentes existentes. Duas listas paginadas mostram: fontes EXECUTING/UNKNOWN com ID, consumidor, execução e última tentativa de leitura real; notificações não concluídas, com estado derivado do lease/agendamento, datas e motivo finito. Não mostrar cliente, documento, token de notificação/cartão, hash do pedido nem resposta bruta. Uma tentativa de leitura não será rotulada como conferência bem-sucedida.

A equipe lê. Somente admin/superadmin na própria conta pode solicitar nova conferência de uma notificação existente, por seu UUID interno. Corpo estrito com geração esperada e requestId; autor vem exclusivamente da sessão autenticada. A operação grava auditoria permanente e incrementa a geração no mesmo commit. Repetir o mesmo pedido devolve o recibo original, sem incrementar de novo. Um novo aviso concorrente exige recarregar, não rebasear silenciosamente. A ação só enfileira o token já guardado; nenhum POST de criação, estorno, ativação ou cancelamento no provedor.

Não oferecer recriar uma fonte incerta. Fontes ainda sem notificação ficam visíveis com sua execução original; não inventar associação, resultado ou data. A recuperação usa a notificação autenticada ou o reconciliador existente, com as provas estritas já revisadas.

## Passos e revisão

- [ ] Core: contrato compartilhado e parser estrito da listagem/recibo; motivos finitos têm um único dono, reexportado pelo port de Payments.
- [ ] Payments: port de diagnóstico, leitor paginado com projeção explícita e ação auditada; gerar migration oficial com auditoria e índices parciais da criação incerta. Auditoria conserva UUID e gerações mesmo após a retenção de recibos concluídos.
- [ ] PostgreSQL descartável: criação incerta real, notificações pendentes/em leitura/em conferência, exclusão de token/PII, paginação, geração concorrente, replay de requestId, pedido divergente, rollback da auditoria junto com a fila e ausência de dinheiro/outbox financeiro por pedir consulta.
- [ ] HTTP/Gateway: rotas explícitas de leitura e recheck, limites, JWT/role/status, autor da própria conta, corpo estrito, no-store. Conferir isolamento staff/admin e cabeçalhos forjados.
- [ ] Admin: BFF com sessão local, CSRF, limite do corpo, parsing da resposta, private/no-store e passagem pelo Gateway. Tela com duas listas, navegação de páginas, erro distinto de vazio, ação em andamento, recarga após conflito/resultado incerto. Nenhum POST automático depois de timeout.
- [ ] Revisar SQL, rotas, BFF e tela; rodar tipos, testes dos pacotes afetados e build local de Admin. Registrar evidências, limites e checkpoint. Prosseguir revisão integrada da etapa D e restante de MP-13, sem marcar o Multiplayer concluído.

## Direção visual aprovada pela identidade existente

Intenção: a dona e a equipe precisam distinguir espera normal de uma conferência pendente e pedir releitura com segurança. Vocabulário: venda, banco, aviso, confirmação, conferência e execução. Assinatura da tela: percurso entre a compra aguardando confirmação e o aviso que o banco já entregou, com horários reais e ação de releitura separada de qualquer cobrança.

Reutilizar Geist, superfícies background/card/muted, texto foreground/muted-foreground, bordas border, ação primary e alerta destructive do Admin. Profundidade por bordas discretas; espaçamento em múltiplos de 4px, padding simétrico de 16/24px e tabelas com rolagem horizontal. Estados e horários acompanham cada linha. Preservar cards existentes; evitar misturar avisos recebidos com os enviados, converter erro em zero ou transformar toda pendência em alerta vermelho. Sem travessões nos textos novos.
