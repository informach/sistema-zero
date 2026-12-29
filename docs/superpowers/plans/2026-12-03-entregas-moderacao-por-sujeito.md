# Entregas de moderação aceitas por sujeito

Unidade Root de fechamento da P1-02, integrada à P1-14. Uma aprovação ou recusa já
aceita precisa produzir seus efeitos finais mesmo se a resposta se perder. A
identidade de quem moderou, o responsável atual e a conta pagadora não substituem
a autoria factual do conteúdo. Nenhum worker fabrica Study, JWT ou licença.

1. Extrair literalmente os schemas portáteis de sujeito/efeito para um subpath
   Core privado, preservando a API do Hub. Protocolo estrito distingue pedido de
   entrega, propósito produzido pelo ledger do Hub e recibo mínimo do Members.
   Correlação por deliveryId, hash do payload, decisão, sujeito e propósito.
2. Hub seleciona a outbox já transacional com trava SKIP LOCKED e agenda retry
   antes de sair da TX. Nenhum HTTP sob lock. Fonte privada readonly confere o
   vínculo decisão/sujeito/ação, integridade do payload e janela original de 2 s.
   Só Members lê essa fonte; HMAC/token não permitem inventar uma decisão.
3. Members busca o propósito no Hub e o lifecycle factual atual no Auth, antes
   dos locks. Preserva geração UTC6/origem; não exige o antigo responsável nem
   transfere efeitos para outro perfil. Ausência/remoção/geração substituída tem
   destinação explícita; dependência indisponível é retry, nunca sucesso vazio.
4. Trava por entrega e sujeito; prêmio ou recado e recibo mínimo na mesma TX.
   Reutiliza as primitivas de gamificação/conversa nativas, sem escrever no store
   antigo congelado. Não anexar denúncias a recados: este protocolo só leva o
   motivo público da moderação destinado ao autor, nunca o relato do denunciante.
   Recibo não guarda texto, SID, JWT ou e-mail. Migration Members 224 reservada,
   gerada pelo CLI oficial após 223; inventário de retenção inclui esse recibo.
5. Replay retorna o mesmo recibo antes de tentar repetir efeito; chave reusada
   com outro hash/sujeito é conflito. Worker só confirma o ACK correlacionado.
   Nunca converte resposta perdida em novo prêmio ou recado.
6. Provar com SQL/HTTP reais: namespaces de UUID igual, troca/perda de guarda,
   origem A removida, dependência Auth indisponível, geração trocada, corrida de
   duas entregas, falha da segunda escrita e ACK perdido após commit. Dublês de
   transporte não contam como aceite integrado. Verificar tipos remotamente.
7. Integrar composição e operação junto ao corte nativo completo. Preparação
   isolada não aceita P1-02/P1-03/P1-14. Produção, cobranças, bolsas e mensagens
   reais continuam fora desta unidade.

O job de relatórios periódicos aos responsáveis é outra finalidade: exige
destinatário e guarda autorizados próprios. Não reutiliza o propósito desta
entrega de moderação para enviar e-mail nem consulta interativa de responsável.
