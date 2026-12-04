# Arquivos próprios: correlação privada do BFF nativo

Parte de U2/P1-02. O recibo FREE genérico comprova somente sujeito, sessão,
seleção e janela. Antes de qualquer GET, o BFF deve conferir a resposta privada
produzida pela leitura do item: ferramenta, item, revisão, formato, bytes e todas
as referências de partes. Não aceitar chaves fornecidas pelo navegador.

- Capturar o início antes da RPC; conservar o prazo original até a última
  assinatura, com fechamento irreversível após vencimento ou recuo do relógio.
- Conferir o namespace canônico derivado da identidade factual e a chave exata
  do item/revisão. Partes reutilizadas conservam sua revisão e hash próprios.
- Reutilizar o verificador do Estúdio selado, incluindo leitor, recibo, formato,
  nonce e partes. Acrescentar somente projeção explícita de namespace ao signer
  compartilhado; manter seu comportamento legado.
- A janela limita a emissão dos links, não os TTLs já definidos para baixá-los.
  Falha em qualquer assinatura não devolve resposta parcial.
- Nunca devolver ao navegador o recibo privado ou o frame factual do Auth.
  Não acrescentar campos de chaves do bucket à resposta pública; devolver os
  links e o DTO público já existente, preservando os IDs do protocolo de autoria.
- Provar troca de item, revisão, parte, namespace com UUID igual, formato do
  Estúdio, mutação do envelope após captura e vencimento durante assinatura.

Esse bloco não ativa rotas: reserva/PUT, verificação de bytes, intenções aceitas,
recuperação histórica e corte conjunto permanecem no escopo obrigatório U2.
