# F65 — erro estável no cancelamento do transporte de IA

O CIa1beea8e04/job150238202687 falhou no caso de cancelamento prévio do
ai-contracts: a rejeição foi undefined em vez de Error. Esse sinal não prova
entrega de conteúdo depois do cancelamento. O caso original passou isoladamente
no Windows/Bun1.3.11; não atribuir causa específica ao runtime sem evidência.

Inspeção: o remetente cru usava AbortSignal.throwIfAborted, que lança o reason
arbitrário do sinal. Um novo caso local com abort('cancelado') reproduziu a
ausência de AiClientError e devolveu a string literal, sem depender da falha remota.

A checagem compartilhada agora testa aborted e lança AiClientError/unavailable,
com mensagem estável e sem transportar reason. É usada antes do envio e depois
da leitura, tanto para o chamador quanto para o prazo interno. Complete e
transcribe reutilizam a mesma checagem; não se ampliou timeout ou tentativa paga.
Os20 testes dos três arquivos do pacote passaram,61 asserções. Mantido o teste
original remoto, além das provas novas com motivos arbitrários. CI Linux posterior
obrigatório para comprovar o caso que falhou lá.
