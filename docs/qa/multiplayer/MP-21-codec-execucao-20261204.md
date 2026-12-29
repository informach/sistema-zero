# MP-21: codec do canal por execução

## Fronteira implementada

O pacote `multiplayer-client` ganhou o codec v1 do canal entre host e sandbox. O cabeçalho tem 30 bytes: `SZMP`, versão, tipo, nonce de 16 bytes, sequência uint32 e comprimento uint32, estes dois em little endian. Controles têm teto de 4 KiB; estados, o teto de 2 MiB do contrato do kernel mais o cabeçalho. Memória compartilhada, truncamento, tamanho declarado divergente, UTF-8 inválido e BOM são recusados.

A direção é conferida no cabeçalho, antes de copiar ou analisar o corpo. O sandbox envia somente intenção de controle, intenção de ação e saída. O host envia estado, aviso de fechamento e confirmação de encaminhamento. `forwarded` significa encaminhamento, nunca aceite da jogada ou confirmação durável do servidor.

Pedidos contêm apenas nome da ação e valores limitados pelo validador canônico do Core. Não contêm URL, conta, perfil, token, revisão, operação ou vaga escolhidos pelo programa. O host continua responsável por atribuir os metadados e aplicar regra, canal, limite e autoridade atuais.

Estados passam pelo mesmo `confirmedProjection` usado pela previsão: campos públicos/privados, donos, gerações, poses, efeitos e resultados são conferidos contra as regras. A fronteira acrescenta a conferência exata da simulação, geração do processo, hashes, vaga e época esperados. O contexto e as regras são capturados antes de esperar o hash canônico. Esse contexto não é licença ou admissão.

## Verificação e revisão

- Oito testes novos, 67 asserções, com o kernel WASM qualificado e seus snapshots reais. Cobrem o vetor binário, as duas direções, o privado, corrupção, limites, dados extras, outro processo/revisão, controles malformados e mutação das entradas durante a espera.
- Suíte inteira de `multiplayer-client`: 20 casos, 3.492 asserções, zero falhas, em dois arquivos. Inclui reconciliação, replay e isolamento da previsão.
- Tipos globais do pacote: saída zero. O primeiro ensaio encontrou apenas a fixture JSON sem passar por `validateRules`; corrigida sem cast, e a conferência completa passou.
- Biome dos arquivos alterados e `git diff --check`: sem erros.

Na revisão, o receptor foi separado por lado: o host recusa um pacote de estado no cabeçalho, sem analisar um JSON grande que o sandbox não tem permissão de enviar. Nenhum erro devolve conteúdo da mensagem, credencial ou motivo privado. Logs locais: `.cache/mp21-bridge-protocol.log`, `.cache/mp21-client-types.log` e `.cache/mp21-client-regression.log`.

Este lote ainda não está conectado a uma janela ou sessão. Não prova sequência entre mensagens, handshake, filas, cancelamento ou descarte dos endpoints; esses são o próximo item do plano. Não existe SDK `sz` provisório, novo servidor, liberação de CSP, ingresso ou licença implícita. MP-21, MP-22 e MP-32 permanecem abertas até seus aceites reais.
