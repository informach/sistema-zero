# Consultas e eventos confirmados do SDK Multiplayer

> Execução nesta sessão com `executing-plans`, revisão por entrega e continuidade até o escopo integral das MP-30 à MP-38. Não delegar nem ativar comercialmente a extensão.

**Objetivo:** substituir as consultas e os eventos indisponíveis do runtime por uma vista autoral que consome somente a confirmação destinada à própria participação.

**Arquitetura:** o cliente mantém a projeção confirmada em uma closure. Consultas nunca alteram a partida. Eventos usam o cursor canônico de efeitos e não são recriados pela previsão. A ponte continua sendo a única capacidade de transporte; tickets e a decisão de direitos permanecem no anfitrião.

**Tecnologias:** TypeScript, contratos gerados do Core, `confirmedProjection`, `planConfirmedEffects`, Bun e kernel WASM qualificado.

**Especificação:** contrato §5/5.1 e MP-21/22 do plano `2026-11-29-multiplayer-completo`, codecs reais da MP-29/30 e `2026-12-04-multiplayer-ponte-execucao.md`.

## Restrições

- Quatro vagas, identidade exata da simulação, regras, kernel, vaga e época. Trocar de partida exige uma instância nova.
- O estado inicial e toda atualização passam pelo validador canônico. Estado de outro destinatário é recusado antes de qualquer observador.
- Projeção pública e privado próprio ficam na closure; consultas não expõem o pacote, sementes, contexto ou capacidades.
- Nenhum checkpoint, previsão ou valor calculado pela criança gera evento confirmado.
- Replay e reconexão conservam os cursores públicos e privados. Pacotes de processo antigo ou tick anterior não voltam o estado. Uma geração nova não pode regredir o tick/revisão.
- Consultas retornam somente valores públicos declarados e cópias de valores estruturados. Ausência de campo/equipe não vira zero fabricado.
- Resultado retorna `null` antes do encerramento; depois retorna `{round,winner,winnerSeatEpoch}`, inclusive `winner:null` no empate, sem atribuir a vitória à nova ocupação da vaga.
- Eventos observáveis: início da execução pronta, entrada, saída, alteração de campo compartilhado e objetivo cumprido. O início ocorre por ativação explícita depois de registrar os callbacks, nunca ao importar o módulo.
- Máximo de 64 assinaturas na vista. Descartar limpa observadores e impede consultas/novas entregas. Exceções do código autoral são informadas pela porta de erros do executor, sem atribuir culpa ao servidor.
- Nenhum catálogo, migração, permissão de rede, compra ou direito é modificado. Isso é parte do SDK, não seu aceite completo.

## 1. Vista confirmada

**Criar:** `packages/multiplayer-client/src/authoring/state.ts` e `packages/multiplayer-client/tests/authoring-state.test.ts`.

- [ ] Escrever testes com os estados do kernel real, incluindo identidade errada, privado alheio, mutação da entrada, replay, evento repetido, troca de processo, encerramento e descarte.
- [ ] Implementar `createConfirmedAuthoringView({rules,context,initial,onError})`. Consumir o mesmo schema e o mesmo planejador de efeitos; nunca criar outra simulação ou deduplicação por cache curto.
- [ ] Expor consultas de jogador, conexão, vez, campo global público, placar e resultado. Enumeração retorna uma cópia de no máximo quatro jogadores.
- [ ] Expor assinatura tipada e ativação explícita. Processar os eventos em ordem, com estado novo já instalado antes dos callbacks e captura isolada de erros dos observadores. Nenhum listener pode editar o estado interno.
- [ ] Rodar o arquivo de teste sozinho, o cliente completo e seus tipos. Revisar os casos de reentrância e não alterar os cursores antes da validação do pacote inteiro.

## 2. Fachada e prévia

**Modificar:** runtime Multiplayer, bootstrap do executor, adaptadores e a prévia nos pontos já previstos pela MP-21/22.

- [ ] Mapear as consultas/eventos dos codecs JavaScript e Python para esta vista, com os nomes existentes, sem API concorrente.
- [ ] Ligar pedidos de ação à ponte real, distinguindo encaminhamento de confirmação. Vínculos, controles e câmera usam as APIs oficiais do motor e referências com geração.
- [ ] Inicializar no handshake da execução e descartar antes de trocar o documento. A prévia local usa o Worker qualificado da MP-32; online depende da admissão real. Não inventar SDK ou autorização temporária.
- [ ] Conferir quatro janelas reais, privacidade, pausa, recomeço, reconexão e fim do direito; manter o diagnóstico de indisponibilidade onde a dependência real ainda não foi satisfeita.

## 3. Aceite

- [ ] Registrar as evidências e os limites de cada prova, revisar os diffs e rodar os gates globais. Atualizar MP-30/32/33 e MP-21/22 somente pelos itens efetivamente aceitos.
- [ ] Não marcar MP-30 à MP-38 completas até fechar também publicação, revisão retida, servidor, homologação e os três navegadores conforme a matriz principal.
