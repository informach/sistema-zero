# MP-13: provas correntes dos acessos

Checkpoint local de 01/12/2026. O cálculo da janela e os consumidores efetivos ainda estão em implementação.

A migration customizada 0206 acrescenta uma consulta estável e limitada aos metadados correntes. O leitor privado confere dono, cabeça/histórico, versão do normalizador, recibo físico, expiração natural, auditoria própria e definições seladas. Não materializa capturas financeiras nem os corpos canônicos dos períodos. Não altera a matrícula ou o relógio da evidência financeira.

A licença usa a versão/input-hash corrente da fonte e seu contrato original. O manual usa a própria auditoria e conserva sua independência quando o financeiro estiver em revisão. `licensed_current` e `manual_current` são atualidade de prova, não uma permissão ou um prazo. Ausência de registro financeiro requer qualificação da autoridade original; não produz fallback positivo.

O transporte SQL privado aceita até 4.096 IDs e 4 MiB de metadados, normaliza UUIDs, recusa duplicações, copia o relógio antes do await e só retorna depois de conferir o lote inteiro. Os valores são imutáveis. A consulta não autentica um usuário por receber um UUID; o chamador continua responsável pelo contexto autorizado.

Evidência: 108 testes SQL passaram, com 576 verificações; tipos completos de Members e dos testes de Multiplayer, Biome e diff passaram. Os casos incluem dono diferente, recibo/fonte ainda não reconciliados, campos físicos ativos com auditoria desconhecida, exclusão, natural expiry, manual independente sob advertência real do provedor e observação de curso depois do lease de hospedagem. O lote de 4.096 pedidos, com uma matrícula própria e 4.095 ausentes, levou 158 ms. O custo de milhares de fontes positivas e das agregações permanece pendente.

O modelo imutável de leitura foi conferido separadamente em 200 testes de domínio, com 5.842 verificações. As portas produtivas ainda não o usam. Próximo: predicado booleano e união contínua com períodos indexados, depois serviços, mappers e SQL direto. O consumidor público financeiro continua fechado. Nenhum ambiente externo foi alterado.
