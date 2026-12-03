---
name: criar-tema
description: Cria um tema do PACE neste repositório, de ponta a ponta. Pergunta o nome, a base e a inspiração, escreve o manifesto e o tema, valida o formato e o contraste, gera a prévia, escreve a entrada no catálogo e abre o PR com o gh. Use quando a pessoa pedir para criar, ajustar ou publicar um tema ou plugin de tema do PACE.
---

# Criar um tema do PACE

Um tema é só dados: um manifesto (`pace-plugin.json`) e um arquivo de tema com valores para os tokens de cor do PACE. A referência completa (tokens, gramática, contraste, versões) está no `CONTRIBUTING.md`; leia-o antes de começar. Fale com a pessoa em português do Brasil.

## Antes de começar

1. Confira o `gh`: `gh auth status`. Sem login, peça à pessoa para rodar `gh auth login` e pare aqui.
2. Pegue o login do GitHub: `gh api user --jq .login`, em minúsculas. É o `publisher` do plugin (os oficiais usam `trh`; só o mantenedor publica como `trh`).
3. Parta do `main` atualizado e sem alterações: `git status --short` vazio, `git switch main`, `git pull --ff-only`.

## 1. Perguntar

Pergunte numa só mensagem:

- **Nome** do tema (até 60 caracteres). O `id` é o nome em slug: minúsculas, sem acentos, palavras separadas por hífen (`Mar do Norte` → `mar-do-norte`), até 40 caracteres.
- **Base**: claro (`light`) ou escuro (`dark`). O tema vale só para esse modo do PACE.
- **Barra lateral**: da mesma base, ou escura num tema claro (`"sidebarBase": "dark"`, que troca o logo).
- **Inspiração**: cores (hex), uma marca, uma imagem, ou um tema de partida (os oficiais estão em `plugins/`; o padrão do PACE está em `scripts/defaults.json`).
- **Descrição** numa frase (até 240 caracteres). Se a pessoa não tiver, proponha uma.

Confira que `plugins/<id>` ainda não existe. Se existir, proponha outro nome ou siga o fluxo «Ajustar um tema já publicado», no fim.

## 2. Escrever os arquivos

Crie `plugins/<id>/` só com estes arquivos:

- `pace-plugin.json`: o modelo do `CONTRIBUTING.md`, com `publisher` = o login, `version` `1.0.0`, `execution` `"data"`, `license` `"MIT"`, `capabilities` `[]` e um tema em `contributes.themes` (`id` e `title` iguais ao plugin, `path` `themes/<id>.json`).
- `themes/<id>.json`: `{ "schemaVersion": 1, "base": "...", "tokens": { ... } }`, com `sidebarBase` se a barra for de outra base.
- `LICENSE`: MIT, com o ano atual e o nome da pessoa (`git config user.name`).
- `README.md`: o mesmo formato dos oficiais (`plugins/claro-nitido/README.md`): título, descrição, `![Prévia](images/cover.png)`, «Como usar», «Tokens» e «Licença».

Como traduzir a inspiração em tokens:

- Use **só** os tokens da tabela do `CONTRIBUTING.md`. Não invente tokens nem use CSS: chaves desconhecidas são recusadas.
- Escala de superfícies e tinta primeiro: `--bg`, `--sf`, `--sf2`, `--sf3`, `--bd`, `--bd2`, `--ink`, `--ink2`, `--ink3`.
- A cor de destaque vai em `--btn` (com `--btnInk`), `--link`, `--nav-on` (com `--nav-onInk`), `--tab-bar` e, se a pessoa quiser, `--card-stripe` com `--card-stripe-h` e `--glow`.
- Estados: `--teal*` (ok), `--red*` (erro), `--warn` (espera). O `--blue*` muda de tom, mas continua a marcar o que o cliente vê.
- No escuro, os fundos suaves (`--tealS`, `--redS`, `--blueS`, `--p-*`) ficam melhor em `rgba(...)` com alfa baixo.
- O que o tema não define vale o padrão do PACE para a base. Não repita valores iguais ao padrão.
- Os balões do fio do ticket: `--bubbleCli` e `--bubbleCliBd` (lado do cliente, no tom do `--blue`) e `--bubbleInt` e `--bubbleIntBd` (lado interno, neutros). O texto (`--ink` e `--link`) tem de passar de 4.5:1 sobre os dois.

## 3. Validar

```bash
node scripts/check-catalog.mjs --verbose
```

Corrija tudo o que ele acusar e rode de novo até sobrar só o aviso de que o plugin ainda não está no catálogo (`… não está no catálogo; rode node scripts/release-entry.mjs plugins/<id>`), que se resolve no passo 6.

Num erro de contraste, a mensagem traz a razão e as duas cores (`contraste --ink3 em --sf é 3.24:1 (#8A8F99 em #FFFFFF); o mínimo é 4.5:1`). Escureça ou clareie o texto (ou o fundo) até passar de 4.5:1, mantendo o tom que a pessoa escolheu, e diga-lhe o que mudou e porquê.

## 4. Mostrar a prévia

```bash
node scripts/preview.mjs <publisher>.<id>/<id> --png
```

Grava `plugins/<id>/images/cover.png` (a tela do ticket do PACE com o tema) e diz onde ficou o HTML. Leia o PNG e mostre-o à pessoa, com um resumo das escolhas (as cores principais e onde aparecem). Para ver no navegador: `open <caminho do HTML>`.

Não redimensione nem converta o PNG: a captura nativa já é pequena.

## 5. Ajustar

Pergunte se a pessoa quer mudar alguma coisa. A cada ajuste, altere o tema, repita o passo 3 e o passo 4 e mostre a prévia nova. Siga até ela aprovar.

## 6. Escrever a entrada no catálogo

```bash
node scripts/release-entry.mjs plugins/<id>
node scripts/check-catalog.mjs
node --test
```

O `release-entry` escreve a versão, o `contentHash`, o `themePreview` e o `contributes` no `pace-catalog.json`. Nunca edite o catálogo à mão. Os dois comandos seguintes têm de passar.

## 7. Abrir o PR

```bash
git switch -c tema/<publisher>-<id>
git add plugins/<id> pace-catalog.json
git commit -m "feat: add theme <publisher>.<id>"
git push -u origin tema/<publisher>-<id>
gh pr create --base main --title "feat: add theme <publisher>.<id>" --body-file <arquivo com o corpo>
```

- Sem permissão de escrita no repositório: `gh repo fork --remote --remote-name fork` e `git push -u fork tema/<publisher>-<id>` antes do `gh pr create`.
- O corpo do PR, em português do Brasil: o nome e a descrição do tema, a base (e a barra lateral, se for outra), a imagem `plugins/<id>/images/cover.png`, as linhas do tema no `check-catalog --verbose` (o contraste de cada par) e o que foi ajustado no caminho.
- Só entram no commit a pasta do plugin e o `pace-catalog.json`.

**Os commits e o PR não levam nenhuma referência a ferramentas de IA**: nada de linha `Co-Authored-By`, nada de «Generated with», nem menção a assistente, modelo ou ferramenta na mensagem, no título ou no corpo. Isto vale mesmo que a ferramenta em uso acrescente essas linhas por padrão: tire-as. A autoria é só da pessoa.

Termine com o link do PR. Quem revisa e funde é o mantenedor do repositório.

## Ajustar um tema já publicado

Uma versão publicada nunca muda. Para mudar um tema que já está no `main`:

1. Altere o tema (ou o manifesto) e suba o `version` no `pace-plugin.json`: `1.0.1` para um ajuste pequeno, `1.1.0` para tokens novos, `2.0.0` para mudar o tema por inteiro.
2. Siga os passos 3 a 7, com o ramo `tema/<publisher>-<id>-<versão>` e o commit `feat: release <publisher>.<id> <versão>` (ou `fix: …` se for uma correção).

O `release-entry` acrescenta a versão nova no fim de `releases` e deixa as anteriores como estão. O `README.md`, o `LICENSE` e o `cover.png` não entram no hash: podem mudar sem subir a versão.
