# F51: celebração com foco e rolagem acessíveis

A celebração declarava aria-modal, mas só focava o título. Tab podia sair para a página
abaixo e Escape não fechava. O teste novo reproduziu foco fora do contêiner do diálogo.

A tela usa agora useModalA11y, a mesma implementação dos outros diálogos/celebrações:
foco, Tab contido, Escape, restauração do gatilho e trava de rolagem. O título tem useId,
sem identidade DOM global. Um único link continua para a próxima aula ou para o curso.
O conteúdo cresce num contêiner com altura mínima da viewport, dentro da área rolável;
centralização não empurra o começo para fora da área alcançável quando o texto é longo.

Prova local6/18 aprovada em faisca-aula, incluindo o novo caso que falhava antes da correção.
O navegador oficial foi ampliado para conferir Tab, Escape/restauração e acesso ao topo e
ao link inferior em320px. O workflow temporário qa-faisca-review roda a mesma prova oficial,
os testes dirigidos e os dois tipos, sem deploy. Ainda aguarda execução remota. Ele será
retirado antes da qualificação final; a chamada do teste permanece no CI oficial existente.

F50 e F51 não encerram a revisão de todas as telas recebidas nem o aceite de staging.

e3f0b47871/48783293407 aprovou os três jobs:67/241 nos testes, tipos Kids/member-shell e
navegador com84 estados iniciais+21 trilhas e os cenários novos de navegação/celebração.
As capturas320 foram inspecionadas. A arte do mascote apareceu vazia no harness:os posters
com hash são copiados pelo build real, mas o harness não executava essa preparação. Ele agora
usa o mesmo sync-assets.ts, que confere tamanho/hash, e a prova exige decode() da imagem
antes da captura. Recurso público inexistente passa a404, em vez de receber HTML200.
A correção do harness ainda exige nova execução; o recibo anterior não prova a arte renderizada.
