# pace-plugins

Repositório dos plugins do PACE: só dados, lidos pela aplicação como marketplace. Há duas categorias, e um plugin é de uma só (o `contributes` do manifesto tem exatamente uma chave): `themes` (tokens de cor) e `layouts` (a arrumação da tela do ticket). O contrato está no TRH-Jira, em `docs/superpowers/specs/2026-12-03-temas-plugins-design.md` (temas e catálogo) e `2026-12-04-layouts-ticket-design.md` (layouts); a referência para quem contribui é o `CONTRIBUTING.md`.

## Estrutura

- `pace-catalog.json`: o catálogo. Só se escreve pelo `scripts/release-entry.mjs`, nunca à mão.
- `plugins/<id>/`: `pace-plugin.json`, `themes/<tema>.json` ou `layouts/<layout>.json` (conforme a categoria), `LICENSE`, `README.md` e, opcional, `images/cover.png`. Nada mais.
- `scripts/`: `check-catalog.mjs`, `release-entry.mjs`, `preview.mjs`, `defaults.json` (o tema padrão do PACE), `lib/` e `test/`.
- `.claude/skills/criar-tema/SKILL.md`: a skill que cria um tema e abre o PR (só de temas; os layouts fazem-se à mão, pelo `CONTRIBUTING.md`).

## Regras

- **Uma versão publicada nunca muda.** Mudou o manifesto, um tema ou um layout? Suba o `version` no `pace-plugin.json` e rode `node scripts/release-entry.mjs plugins/<id>`. Nunca edite uma entrada que já está em `releases`.
- **`node scripts/check-catalog.mjs` antes de qualquer commit**, e `node --test` quando mexer em `scripts/`. Os dois têm de passar.
- Sem dependências npm: Node ≥ 20 e só módulos `node:`. Sem CI.
- Um layout só escolhe o estado inicial da tela: nunca esconde um cartão com ação (só o `tracker` pode ser escondido). Um campo novo, um cartão novo ou um limite novo mudam o contrato.
- Um token novo, uma regra da gramática ou um par de contraste novo mudam o contrato: combinam-se primeiro na spec do TRH-Jira, e a aplicação muda junto.
- Os PNG das prévias ficam pequenos (a captura nativa de 1600×1000 do `preview.mjs --png`, sem redimensionar).
- Commits em inglês, no formato `tipo: descrição`, sem linha de coautoria e sem nenhuma menção a ferramentas de IA. O mesmo vale para os PRs.
- Textos para as pessoas (READMEs, descrições, nomes de tema, mensagens dos scripts) em português do Brasil. Identificadores e nomes de arquivo em inglês ou em slug; comentários de código em pt-BR.
