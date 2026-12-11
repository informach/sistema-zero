# F67 — provisionamento da imagem separado da partida do banco de teste

CI253a2e58dc/48862123795/job150256668447 falhou ao preparar o PostgreSQL
descartável. O stderr informa que a imagem fixada não existe localmente. O helper
usava o mesmo timeout15s para docker run (que também tenta baixar a imagem),
inspect,exec e limpeza. A etapa começou20:01:02Z e terminou20:01:23Z, incluindo
a preparação Redis. A combinação é compatível com o limite do processo durante
o pull frio; o log anterior não prova isoladamente a causa interna do Docker.

A preparação agora faz docker pull explícito, limitado a120s, antes de alocar
Redis ou PostgreSQL. Conserva o digest exato4b7183ac05f8ef417db21fd72d71047a4238340c261d3cc3ddb6d579ab5071ae.
Run/inspect/exec/remoção continuam com15s. Não muda teste, tempo de transação,
porta, credencial, identidade de execução ou limite do kernel. O erro identifica
o comando e o código de saída sem imprimir seus argumentos/credenciais.

Biome e diff check passaram. Dez testes do contrato de ambiente passaram,
31 asserções. Uma tentativa local adicional de qualified-kernel.test falhou
em sete casos por ausência do artefato compilado remoto, sem construir kernel
local; não é apresentada como qualificação. O CI oficial baixa o artefato do
job obrigatório e deve provar a preparação e a suíte real em runner frio.

Antes dessa falha, o mesmo job comprovou paridade10000 ticks no WebKit,
tickP95Ms1; Wasmtime reportou tickP95Ms0.643 e memória33554432 bytes com a trava
de memória ativa. Esses números são do kernel, não LCP/INP ou latência da aplicação.
O código253a2e58dc passou SQL13 jobs, tipos5 jobs e interfaces2 jobs. O CI inteiro
não passou; o novo SHA exige qualificação antes do deploy.
