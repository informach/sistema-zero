# Instalação verificada da CLI Railway

Na execução global `46592048788`, referente a `a07aa78c8`, testes, PostgreSQL,
tipos, navegadores e imagem do Members passaram. A implantação de staging parou
em 01/12/2026 às 07:56 UTC antes de usar o Railway: o postinstall npm da CLI
5.62.1 recebeu `618 jwt:expired` ao baixar o arquivo público de release do GitHub.
Isso não confirma a implantação do produtor Auth nem permite ativar consumidores.

O instalador da action `setup-railway` passa a usar o endpoint oficial de asset
de release, autenticado com o token de leitura já disponível no GitHub Actions.
A API oferece download binário com `Accept: application/octet-stream`, por
resposta direta ou redirecionamento, conforme a
[documentação de assets](https://docs.github.com/en/rest/releases/assets).
O transporte usa o comando oficial
[`gh api`](https://cli.github.com/manual/gh_api).

O arquivo fica fixado por identidade e hash no código revisado:

| Campo | Valor |
|---|---|
| Repositório | `railwayapp/cli` |
| Versão | `5.62.1` |
| Plataforma | Linux X64, binário musl |
| Asset ID | `584829016` |
| Arquivo | `railway-v5.62.1-x86_64-unknown-linux-musl.tar.gz` |
| Tamanho do arquivo consultado | `9166458` bytes |
| SHA-256 | `2d04f08360b4c55f52b9e458e04987ec988261f16d2fb4fc4e7b2d43ad4a6cb2` |

O download real pela API autenticada confirmou esse hash e uma única entrada
regular chamada `railway`. O executável Linux não foi executado no Windows.
Na action, a extração ocorre somente após a conferência do SHA-256. O PATH dos
próximos passos só é publicado depois de o próprio binário responder exatamente
`railway 5.62.1`. Runner incompatível, falha de download, divergência de hash ou
versão interrompem a instalação. A versão do SDK e os gates de deploy permanecem
os existentes. Uma atualização futura exige qualificar e atualizar os pins.

Os testes executam o corpo real do instalador em Bash, com a API externa
substituída por falha ou bytes corrompidos; o cálculo SHA-256 é real. Esses casos
não alcançam a extração nem publicam PATH. Com os contratos dos workflows de
staging/produção, passaram 27 testes e 176 asserções. O YAML foi parseado pelos
testes; Biome não processa esse arquivo.

Revisão independente sem novo achado. A execução integral da action em Linux
passou em `46603719251`, incluindo o preflight SSH readonly. O rollout continua
dependendo da CI global; não há deploy manual, alteração produtiva ou declaração
antecipada de produtor READY por esta mudança.
