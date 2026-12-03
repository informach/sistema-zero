# MP-37: Jogo 3D Avançado, entrega local independente

Para a sessão externa, enquanto a frente principal revisa e integra a MP-36. Nova branch `feat/multiplayer-game3d-advanced-mp37`, em worktree própria, a partir de `59e199117`. Essa base inclui a base comum dos adaptadores e a entrega MP-36 recebida, ainda em revisão. Não alterar as branches já entregues.

Ler a MP-37 no subplano 05, os contratos de motor/apresentação e as implementações reais do Jogo 3D Avançado. A frente principal mantém a revisão da MP-36 e o registro no runner/harness comum. Não copiar ou reimplementar `replicaAdapter`.

## Implementação

- Ponte do runtime real `SZGameKit3D`, apresentação e fixtures próprias do motor, com contratos tipados e apenas APIs oficiais. Se faltar capacidade necessária no motor, implementar na fonte dona em commit separado, com regressões; não usar global provisório, alteração textual de runtime ou acesso privado como integração final.
- Adaptador fino sobre `createReplicaAdapter`, declarando unidades/eixos e a assinatura real de entrada. Não alterar a base comum nem registrar o motor no runner; informar à integração as operações e a observação nativa necessárias.
- Handles por entidade e geração, moldes/instâncias, cena, posição/quaternion/escala, ownership, câmera local, pausa, respawn, troca de cena e descarte. Destruir/recriar um personagem com o mesmo nome não reaproveita um handle antigo.
- Toda física compartilhada e os resultados pertencem ao kernel. Criar um caminho explícito de apresentação no motor, que não rode a física local como segunda autoridade; não corrigir divergência sobrescrevendo a posição no fim do quadro. FSM autoritativa vem de regras; callbacks audiovisuais continuam locais. Não inventar servidor, rewind autorizado ou confirmação durável.
- Recursos aprovados podem chegar em tempos diferentes, sem mudar colisão. Placeholder respeita o collider. Recursos de outra réplica ou do jogo individual não podem ser descartados junto com uma instância. Pool/respawn não retém objetos, listeners ou referências antigas.
- Usar as regras compiladas pelo compilador real e o kernel qualificado nos três modos, incluindo híbrido, propriedade, projétil/acerto/respawn e efeito único quando suportados. Registrar divergências de física e primitivas ausentes; não simular suporte que não existe.

## Verificação e limites

Testes direcionados, negativas, regressões dos arquivos afetados, tipos do escopo e Biome. Cem ciclos. Chromium com WebGL real, teclado, desenho, modelos atrasados e identidade Kids nos dois temas. Distinguir cena/transformações em Bun de pixels. Não trocar motor/kernel por mock nos caminhos positivos. Revisar, corrigir achados e repetir os testes afetados com fontes congeladas, sem validadores pesados concorrendo com ensaios de tempo.

Gerar pelas ferramentas oficiais todas as cópias e declarações afetadas; manter fonte e geração em commits separados quando houver impacto compartilhado. Não editar saída gerada manualmente nem enfraquecer uma conferência. Sem alterações em Core contratual, kernel, base/contrato/harness comuns, direitos, Members, Auth, catálogo ou infraestrutura. Se surgir dependência comum, registrar o contrato necessário para a frente principal.

Entregar commits locais pequenos, SHAs, QA `MP-37.md`, comandos/resultados e pontos de integração. Atualizar só o estado da MP-37 no subplano e seus relatórios. Não marcar a MP-37 inteira concluída: servidor, ponte/SDK/prévias, reconexão, fim de direito, alvos Pro/export, tipos globais, suíte completa, Firefox/WebKit e homologação continuam com a integração e suas tarefas.

Nenhum push, merge, deploy ou acesso a banco compartilhado.
