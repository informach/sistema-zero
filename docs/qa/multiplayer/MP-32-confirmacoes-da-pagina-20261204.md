# MP-32: confirmação completa recebida pela página

A sala local agora oferece `LocalRoomClient.subscribeConfirmations(slot,listener,onClose,signal)`, somente ao anfitrião da execução. Cada vaga tem um canal físico no Worker e até 16 observadores isolados na página. A capacidade da criança continua com os quatro verbos previstos.

O registro recebe o pacote real, confere os parsers e a semântica canônica, fixa simulação, hashes, vaga, época e geração e valida o lote inteiro antes de avisar qualquer execução. Resposta de geração antiga não substitui a interface atual. Alteração de privado, relógio ou identidade encerra a sala, sem entrega parcial. Cada observador recebe uma cópia própria; uma falha dele não encerra os demais.

Configuração e bytes são capturados antes da primeira espera. A página mantém somente um pacote limitado por canal; não acumula o histórico inteiro de efeitos. O coalescimento necessário entre respostas continua no Worker e na ponte existente. Reset e dispose revogam imediatamente, antes dos callbacks, inclusive com operações de reset concorrentes. Aborto fecha somente a assinatura correspondente. A última assinatura fecha o canal, e um fechamento antigo não encerra o novo.

## Provas

- Sete testes novos usam Worker e kernel reais: quatro privados separados; cópias por observador; reset/aborto; lote com privado trocado recusado inteiro; concorrência e limite; falha de observador isolada; captura da configuração; 75 efeitos únicos sem acumular o histórico; resposta completa de geração antiga recusada.
- A prova de lote atômico falhou antes da correção: o primeiro destinatário recebia parte de um lote depois recusado. A prova de geração falhou com a barreira retirada: a interface voltava da geração 2 para a 1. Ambas passam com as correções.
- [Rodada 47301131643](https://github.com/informach/sistema-zero/actions/runs/47301131643): 83 testes do simulador, em nove processos, e seis conferências oficiais de geração aprovados. O tipo global encontrou somente uma inicialização ausente na fixture da prova reforçada; foi corrigida, sem mudança na implementação.
- [Rodada final 47302032674](https://github.com/informach/sistema-zero/actions/runs/47302032674), SHA `8539a840ba2477092aeb8ed48b810b3769532e13`: os sete casos novos, seis casos do painel e o orçamento de tamanho passam; tipos completos do Estúdio e as seis conferências de geração passam. Os dois arquivos de implementação e a fixture do painel são idênticos aos do SHA qualificado, normalizando CRLF/LF. O teste novo recebeu somente a quebra de uma linha pelo Biome; foi comparado com a saída do formatador oficial aplicada ao arquivo qualificado, sem outras diferenças.
- O cliente Multiplayer completo conserva seus tipos aprovados na rodada `47300257110`. O kernel qualificado é o mesmo de hash `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`.

A fixture de layout do painel recusa explicitamente fornecer confirmações; não fabrica um caminho positivo. As provas positivas vêm sempre do Worker real. Uma execução local do teste reforçado imprimiu a saída e reteve o processo no Windows; ela não substitui a qualificação concluída no Linux acima.

## Continuação

O lote 2 do plano de confirmações do simulador está concluído. Falta o lote 3: vincular a participação capturada ao handshake da casca e à execução da prévia, encaminhar as intenções e revogar a capacidade nas trocas, com os três navegadores. O módulo Python, os serviços online e o aceite integral das MP-21/22/30 a 38 continuam abertos. Nenhum deploy ou banco compartilhado foi utilizado.
