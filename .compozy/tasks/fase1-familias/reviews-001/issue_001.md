---
status: resolved
file: packages/admin/src/app/admin/autorizacoes/policy-editor-dialog.tsx
severity: medium
author: codex
provider_ref: spec_identidade_instituicoes
---

# Issue 001: Resposta atrasada altera outro formulário

## Review Comment

Fechar uma gravação pendente e clonar outra versão permitia que a primeira resposta limpasse e fechasse o segundo formulário. O editor permanece montado quando fechado.

## Resolution

A criação e a clonagem ficam indisponíveis enquanto uma gravação está em andamento. Fechar continua permitido, sem reabrir o editor ao concluir. O handler também protege a clonagem e uma referência síncrona impede submit duplicado. A prova de navegador retém a resposta, fecha o editor e confere os dois bloqueios e a preservação da inspeção aberta. Revisor independente conferiu a correção em leitura. Execução do navegador pendente no GitHub neste checkpoint.
