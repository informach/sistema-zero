# Intenções duráveis de arquivos canônicos — U2/P1-02

O aceite comercial e a identidade atual conservam janelas de dois segundos.
Transferir e conferir um documento de 40 MB pode demorar mais. A solução separa
aceite, trabalho de arquivo e confirmação; nenhum download/copy renova o frame
Auth nem transforma o recibo FREE em permissão de arquivo.

## Reuso obrigatório

- `NativeFreeCreationsService` e a fachada canônica fazem reserva/confirmam por
  sujeito nominal, geração 0222 e política FREE V1 transacional.
- Estúdio, paleta e Pinta causal já têm intenção aceita, nonce, CAS, validade,
  referências e verificadores de bytes/selos. Preservar seus contratos públicos,
  hashes e codecs; parametrizar somente a projeção canônica dos endereços.
- `studio-sealed-proof.ts` e `pinta-causal-proof.ts` capturam e validam bytes antes
  de criar selos imutáveis. Não substituir por CopyObject sobre origem mutável.
- `canonical-numbered-objects.ts` registra objetos antes do PUT. A primeira
  tentativa de retirada bloqueia promoção para sempre, inclusive após `fail`.
- O signer privado de download já correlaciona item/revisão/partes e sessão,
  conservando o prazo original. Ele não aceita ou verifica trabalhos de escrita.

## Fluxo de escrita

1. O cliente comprime e mede o documento; declara hash dos bytes exatos e os
   metadados previstos pelo protocolo da ferramenta. Não passa chaves R2.
2. Reserva atual: Auth/geração/licença/quota e intenção exata são conferidos na
   janela curta. O mesmo commit registra o trabalho de arquivo e os objetos
   rastreáveis, antes de devolver qualquer PUT. Uma falha não deixa um bilhete
   utilizável sem registro. Intenções seladas existentes são a fonte, não um
   segundo modelo de licença.
3. O BFF confere sujeito, ferramenta/item, revisão/nonce, hashes, partes, bytes,
   validade e as chaves derivadas pelo servidor. Assina PUT imutável com
   `If-None-Match: *`; o cliente recebe os cabeçalhos obrigatórios. Hash de parte
   do JSON e hash do gzip são conceitos diferentes: não intercambiar.
4. Após o envio, o BFF consulta a intenção exata sob identidade atual. Não
   consulta compra/Jornada novamente. Uma intenção substituída não recebe novo
   prazo; replay do mesmo pedido é idempotente.
5. O BFF lê somente os endereços dessa intenção, mede bytes, verifica hashes e
   o documento completo com o codec existente da ferramenta. Cria selos
   imutáveis onde o protocolo exige. Não escreve índice, concede licença,
   envia recado ou cria sessão de estudo. Não há worker novo neste bloco.
6. A prova liga o hash da intenção aos hashes/bytes/selos medidos. Ela não
   significa `committed`. Uma interrupção repete consulta/verificação sobre
   os mesmos objetos imutáveis; não exige estado intermediário `verified`.
   Nenhum SID, JWT, texto de documento ou contato vai para o ledger.
7. Confirmação usa outra chamada atual, `confirm_accepted`, com sua própria
   janela curta. Sob as mesmas travas, confere geração/terminalidade, intenção
   original, CAS/base, resultado e cerca de promoção; promove índice e grava
   recibo atomicamente. Não reaproveita a autoridade anterior à leitura dos
   bytes. ACK já aceito é localizado antes de testar vencimento da intenção.

## Ledger mínimo e autoridade

O ordinal Members **0228_rich_juggernaut** contém uma tabela de intenções
numeradas Pinta/Molda. Estúdio, paleta e Pinta causal conservam seus tickets.
Pensa U3.2 precisa de outro ordinal autorizado; não usar 0228.

- Identificador de trabalho e finalidade fechada; namespace/sujeito/origem A e
  geração Auth UTC6 com FK para a âncora já existente.
- Ferramenta, item, revisão e discriminante do protocolo original; chave única
  da intenção e seu hash canônico. Hash de pedido para conflito de replay.
- Snapshot exato da intenção aceita, sem credenciais, somente metadados e
  referências. Não persistir `AuthorizedFreeToolContext` nem FreeReadReceipt.
- Aceite e prazo explícitos, fixados uma vez em 600 segundos. Leitura distingue
  pendente, vencida, substituída e confirmada; não infere prazo de `notBefore`.
  Não há lease/fila de verificação nem renovação no retry.
- ACK imutável, hash da prova e recibo de promoção, no mesmo commit do índice.
  Replay usa comando e prova exatos mesmo depois de nova revisão ou do prazo.
  Falhas públicas tipadas sem SQL, conteúdo, chaves privadas ou responsável.

Leitura da intenção e confirmação usam transporte privado com consumidor/token
qualificados. A prova medida não é aceita do navegador. Rotas do dono exigem
fonte atual; verificação usa a intenção aceita específica, sem fabricar Auth/SID
ou herdar licença por UUID. Não ampliar o propósito para rascunhos de aula,
outras ferramentas ou objetos arbitrários.

## Limpeza, falhas e recuperação histórica

- Registrar o horizonte de PUT/verificação/cópia antes de permitir trabalho R2.
  Claim não pode ganhar corrida contra um trabalho ainda válido. Quando a
  primeira retirada ganha, nenhuma confirmação posterior ressuscita a chave.
- Falha depois do selo deixa um órfão rastreável para limpeza por chave exata;
  nunca apagar por prefixo ou por indisponibilidade genérica do commit.
- Recuperação é uma operação própria: decisão íntegra do histórico, sourceHash,
  head atual, namespace/generation e referências físicas exatas. O estado atual
  `recoveryState:not_verified` não prova existência ou cópia de arquivo.
- Captura/freeze deve também impedir novas limpezas legadas da coorte e drenar
  claims já aceitos. Copiar bytes capturados/verificados para destino imutável;
  conferir o destino. Origem ausente ou divergente exige revisão, sem inventar
  projeto ou afirmar recuperação.
- Finalização histórica relê a autoridade administrativa atual e a mesma decisão
  da fonte congelada. Não classificar ou copiar durante GET. A fonte canônica
  só ativa depois de reconciliar metadados, contagens e recuperação real.

## Provas que bloqueiam o corte

- Documento/verificação acima de dois segundos: frame inicial vence sem ganhar
  autoridade; trabalho aceito continua específico; confirmação exige fonte nova.
- Revogação/recriação entre fases; A removido e B atual; adulto/perfil UUID igual;
  C nulo e perda comercial após o aceite. Nada cria matrícula ou Study fictícios.
- Intenção substituída/vencida, mutação de bytes após upload, hash de parte errado,
  documento de outra ferramenta/item e arquivo maior que o aceito.
- ACK perdido antes/depois do commit, falha após selo, duas reservas/confirmadores,
  e ambas as ordens entre promoção e claim/DELETE incerto.
- Recuperação de obra realista do histórico, origem alterada/ausente, destino
  divergente, replay e coorte que muda durante captura. Sem classificação por
  audience, criador ou conta financeira presumida.

Sem ativação de rotas, R2 ou etapa por este plano. A implementação deverá
fechar o bloco inteiro, passar revisão e integrar com os outros consumidores U2.
