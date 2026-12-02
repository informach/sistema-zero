# MP-36: ponte local do Jogo 3D

Escopo independente para a sessão externa enquanto a frente principal integra a MP-35, extrai a reconciliação comum dos adaptadores e generaliza o runner. Criar branch `feat/multiplayer-game3d-mp36` em worktree própria a partir de `ae1028606`.

Ler os contratos, especialmente §7.1, e a MP-36 no subplano `05-adaptadores-javascript.md`.

## Entrega

Implementar a ponte do runtime real do Jogo 3D, em arquivos, testes e fixtures próprios. Cobrir entidades e gerações, propriedade, posição, quaternion, escala, unidades/eixos, entrada, câmera local, pausa, reinício, remoção e descarte. Usar as APIs públicas do motor e a mesma semântica do kernel qualificado.

Exercitar modelos carregando em tempos diferentes, réplica removida antes de terminar o carregamento, referências antigas e recursos compartilhados. Descartar uma réplica não pode destruir geometry/material/texture ainda usados por outra. Placeholder aprovado mantém o collider autorizado.

Verificar cena e controles no Chromium com pixels renderizados e cem ciclos. No Bun, diferenciar testes de cena/transformações de prova de renderização. Preservar os jogos individuais e usar a identidade Kids.

## Divisão de trabalho

A base comum dos adaptadores e o harness da MP-33 ficam nesta frente. Não os alterar nem copiar o reconciliador. Avançar na ponte e nos testes diretos; consumir a base comum quando a integração disponibilizá-la. Se ela ainda não estiver disponível ao concluir o trabalho independente, entregar esse escopo e documentar o ponto de integração, sem adaptador vazio ou provisório.

Toda física compartilhada continua no kernel. Não criar SDK, servidor ou autorização substitutos. Não liberar catálogo nem declarar homologação online. Executar geradores oficiais pertinentes caso fontes portáteis precisem mudar; separar mudanças compartilhadas/geradas num commit próprio.

## Conferência

Rodar testes direcionados, regressões afetadas, tipos do escopo e Biome. Fazer revisão e corrigir os achados. Entregar commits locais pequenos, evidências e `docs/qa/multiplayer/MP-36.md`; atualizar somente o estado da MP-36 no subplano.

Suíte global, tipos completos e integração ficam com a frente principal. Não fazer push, merge, deploy, acesso a banco ou alterações no plano principal/matriz. A MP-36 inteira continua aberta para a integração e os aceites restantes.
