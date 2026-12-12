# Janela ancestral do contexto de aprendizagem

A matriz histórica 81f74cf886 chegou ao fluxo real de recompensa e encontrou `RangeError:
Maximum call stack size exceeded`. O contexto de criação fornecia `captureAccountSession` à
autorização de curso. Depois recebia a autorização como restrição; a captura chamava o próprio
contexto mutável, formando o ciclo contexto → curso → identidade própria → captura → contexto.

Uma prova unitária reproduziu o estouro. A captura agora copia o estado da janela e os guardas
já existentes e conserva a fonte nominal original. Guardas de recurso adicionados depois
continuam restringindo o escritor, sem se tornarem dependências da sua fonte ancestral.
A validação da janela foi centralizada; não há trava de profundidade, catch que permita acesso,
novo prazo nem nova consulta de identidade. Expiração, recuo do relógio e recusa permanecem
terminais em cada janela. O limite físico continua pertencendo à fonte original.

Provas locais: 37 testes/231 asserções em curso, entrega, criação de aula e licença do perfil.
O caso reproduz o encadeamento real, encerra o curso antes da origem e demonstra que a origem
não revive depois do seu próprio prazo. A nova rodada SQL ainda precisa confirmar o fluxo.
