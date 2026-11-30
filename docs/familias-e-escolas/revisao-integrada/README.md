# Gerar e conferir as propostas

Na raiz do repositório:

```powershell
python docs/familias-e-escolas/revisao-integrada/verificar.py
```

Esse comando renderiza as duas propostas, confere oferta e preços, testa mutações dos parâmetros sem gravá-las, compila os contratos e seus exemplos de uso, verifica os HTML no Chrome, revisa a copy, imprime e confere o PDF, atualiza as evidências e monta os três ZIP. Falha de qualquer etapa impede a conclusão do pacote. Não executa testes do aplicativo nem altera catálogo, banco ou deploy.

Dependências locais: Python com `playwright`, `pymupdf` e `markdown-it-py`; Chrome; Node; Bun e dependências do repositório, incluindo TypeScript. O renderer técnico usa `markdown-it-py` isolado em `.tmp/proposta-tecnica-python`. A referência congelada `7fe1073a8f918782aa55369b885a5bfe5d4441fe` precisa estar disponível no worktree de leitura `../sistema-zero-main-proposta-tecnica`, como indicado na especificação. O comando não atualiza Git nem consulta staging.

As verificações intermediárias ficam em `.tmp/proposta-tecnica-qa/`. Os arquivos finais e o registro verificável ficam em `output/`. Os geradores individuais produzem rascunhos renderizados; a entrega validada, seu PDF e os pacotes são responsabilidade deste comando integrado. O relatório distingue o que foi verificado documentalmente dos testes a executar na implementação.
