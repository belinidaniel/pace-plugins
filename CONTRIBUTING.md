# Como contribuir com um plugin

Um plugin do PACE é **só dados**. Há duas categorias, e um plugin é de uma só (o `contributes` do manifesto tem **exatamente uma** chave, `themes` ou `layouts`):

- **Temas**: um manifesto e um ou mais arquivos de tema com valores de tokens de cor.
- **Layouts**: um manifesto e um ou mais arquivos de layout, que arrumam a tela do ticket (a secção «Layouts» abaixo).

Não há CSS livre, imagens externas, fontes nem código. O jeito mais fácil de criar um é a skill `criar-tema` (`.claude/skills/criar-tema/SKILL.md`), que faz as perguntas, escreve os arquivos, valida, gera a prévia e abre o PR. Este documento é a referência para quem quiser fazer à mão. A skill só cobre temas: um layout faz-se à mão.

## A pasta de um plugin

```
plugins/<id>/
  pace-plugin.json      manifesto
  themes/<tema>.json    um arquivo por tema (de 1 a 6), nos plugins de temas
  layouts/<layout>.json um arquivo por layout (de 1 a 6), nos plugins de layouts
  LICENSE               a licença (MIT nos oficiais)
  README.md             o que é o tema, com a prévia
  images/cover.png      opcional: a prévia gerada pelo scripts/preview.mjs
```

Não se aceita mais nada dentro da pasta. O nome da pasta é o `id` do manifesto.

### `pace-plugin.json`

```json
{
  "manifestVersion": 1,
  "id": "meu-tema",
  "publisher": "seu-login-do-github",
  "name": "Meu tema",
  "version": "1.0.0",
  "execution": "data",
  "description": "Uma frase sobre o tema.",
  "license": "MIT",
  "contributes": {
    "themes": [{ "id": "meu-tema", "title": "Meu tema", "path": "themes/meu-tema.json" }]
  },
  "capabilities": []
}
```

- `id`, `publisher` e `themes[].id`: minúsculas, números e hífens (`^[a-z0-9]+(-[a-z0-9]+)*$`), até 40 caracteres. A chave do plugin é `<publisher>.<id>`.
- `publisher`: `trh` nos temas oficiais; nos das pessoas, o login do GitHub em minúsculas.
- `name` e `title`: até 60 caracteres. `description`: até 240.
- `version`: semver `X.Y.Z`. `execution`: só `"data"`. `capabilities`: só `[]`.
- `contributes`: exatamente uma chave, `themes` ou `layouts`, de 1 a 6 itens. `path` é relativo, dentro de `themes/` (ou `layouts/`) e termina em `.json`.
- Num layout, o item é `{ "id", "title", "screen": "ticket", "path" }` e o `title` vai até 80 caracteres.
- Chaves desconhecidas são recusadas, em qualquer nível.

### `themes/<tema>.json`

```json
{ "schemaVersion": 1, "base": "light", "sidebarBase": "dark", "tokens": { "--bg": "#EFF4F5" } }
```

- `base`: `light` ou `dark`. O tema vale para o modo claro ou para o escuro do PACE, e os tokens que faltam caem no tema padrão dessa base (`scripts/defaults.json`).
- `sidebarBase` (opcional, por omissão igual a `base`): qual logo vai na barra lateral. Use `dark` num tema claro com a barra escura.
- `tokens`: só as chaves da tabela abaixo, com valores da gramática. Chaves desconhecidas são recusadas.

## Layouts

Um plugin de layouts arruma a tela do ticket **sem lhe tirar nada**: o layout é o estado inicial, e o que a pessoa muda depois vale mais do que ele. Tudo o que tem ação aparece sempre, exatamente uma vez.

```json
{
  "manifestVersion": 1,
  "id": "meus-layouts",
  "publisher": "seu-login-do-github",
  "name": "Meus layouts",
  "version": "1.0.0",
  "execution": "data",
  "description": "Uma frase sobre os layouts.",
  "license": "MIT",
  "contributes": {
    "layouts": [{ "id": "conversa-primeiro", "title": "Conversa primeiro", "screen": "ticket", "path": "layouts/conversa-primeiro.json" }]
  },
  "capabilities": []
}
```

### `layouts/<layout>.json`

```json
{
  "schemaVersion": 1,
  "screen": "ticket",
  "columns": { "cards": "left", "cardsWidth": 340 },
  "startTab": "conversation",
  "cards": [{ "id": "agents", "open": true }, { "id": "details" }],
  "hiddenCards": ["tracker"],
  "panel": { "open": true, "tab": "runs", "width": 480 }
}
```

Só `schemaVersion` (`1`) e `screen` (`"ticket"`, igual ao do manifesto) são obrigatórios; o que faltar fica como no padrão da tela. Todos os objetos são estritos: uma chave desconhecida torna o arquivo inválido.

| Campo | Valores |
|---|---|
| `columns.cards` | `right` ou `left`: o lado da coluna dos cartões |
| `columns.cardsWidth` | inteiro de 280 a 480 (px) |
| `startTab` | `description` ou `conversation`: a aba que abre primeiro |
| `cards` | lista de `{ id, open? }`, com `id` em `details`, `development`, `agents` ou `tracker`, sem repetidos. Os listados vêm primeiro, por essa ordem, e os outros seguem na ordem do padrão. `open` é o estado inicial do cartão |
| `hiddenCards` | só `["tracker"]` (o cartão de leitura). Informações, Desenvolvimento e Agentes têm ação e não se escondem. Um cartão escondido não pode estar também em `cards` |
| `panel.open` | `true` ou `false` |
| `panel.tab` | `changes`, `plan`, `runs`, `artifacts`, `files` ou `activity` |
| `panel.width` | inteiro de 280 a 640 (px) |

Quem decide se um cartão existe são as permissões e o ticket, como hoje: o layout só dá a ordem e o estado inicial. Um campo novo, um cartão novo ou um limite novo mudam o contrato e combinam-se primeiro na spec do TRH-Jira (`docs/superpowers/specs/2026-12-04-layouts-ticket-design.md`).

Num plugin de layouts não há `themes/`, não há prévia de cores e o catálogo não leva `themePreview`; a entrada leva `categories: ["layouts", "official"|"community"]`.

## Tokens

Os valores da coluna «padrão» são os do PACE hoje (`apps/web/app/globals.css` e `orb.module.css` do produto), copiados em `scripts/defaults.json`. Um tema só precisa de definir o que muda.

| Token | Para quê | Claro (padrão) | Escuro (padrão) |
|---|---|---|---|
| `--bg` | fundo da página | `#F3F4F6` | `#000000` |
| `--sf` | superfície (cartões, painéis) | `#FFFFFF` | `#18181B` |
| `--sf2` | superfície rebaixada (cabeçalho de cartão, campo só leitura, código) | `#F9FAFB` | `#1F1F23` |
| `--sf3` | trilho, esqueleto, coluna do quadro | `#E5E7EB` | `#27272A` |
| `--bd` | borda padrão | `#E5E7EB` | `#27272A` |
| `--bd2` | borda forte ou tracejada | `#D1D5DB` | `#3F3F46` |
| `--ink` | texto principal | `#18181B` | `#F3F4F6` |
| `--ink2` | texto secundário | `#4B5563` | `#9CA3AF` |
| `--ink3` | meta e apoio (nunca informação essencial) | `#5B6270` | `#8E94A3` |
| `--btn` | ação primária | `#007C93` | `#00B7D7` |
| `--btnInk` | texto da ação primária | `#FFFFFF` | `#000000` |
| `--link` | links | `#00748A` | `#22D3EE` |
| `--hl` | destaque (chave do ticket, segmento ativo, cartão destaque) | `#000000` | igual |
| `--hlInk` | texto sobre o destaque | `#FFFFFF` | igual |
| `--hlSub` | texto secundário sobre o destaque | `#9CA3AF` | igual |
| `--hlBd` | borda do destaque | `#000000` | `#3F3F46` |
| `--teal` | ok, sincronizado, ligado | `#00BB7F` | igual |
| `--tealS` | fundo suave do ok | `#EAF7F1` | `rgba(0,187,127,.14)` |
| `--tealInk` | texto do ok | `#047857` | `#00BB7F` |
| `--red` | risco, erro, falha | `#B91C1C` | `#F87171` |
| `--redS` | fundo suave do erro | `#FDF0F0` | `rgba(248,113,113,.14)` |
| `--redInk` | texto do erro | `#B91C1C` | `#F87171` |
| `--blue` | **o que o cliente vê** (o tom muda, o papel não) | `#1D4ED8` | `#6EA2FF` |
| `--blueFill` | preenchimento azul cheio | `#1D4ED8` | `#2563EB` |
| `--blueS` | fundo suave do azul | `#EEF3FF` | `rgba(48,128,255,.14)` |
| `--p-green` | etiqueta e avatar verdes | `#EAF7F1` | `rgba(0,187,127,.16)` |
| `--p-pink` | etiqueta e avatar rosa | `#EEF3FF` | `rgba(48,128,255,.16)` |
| `--p-lilac` | etiqueta e avatar lilás | `#F3E8FF` | `rgba(172,75,255,.18)` |
| `--p-peach` | etiqueta e avatar pêssego | `#FFF4EC` | `rgba(254,110,0,.18)` |
| `--warn` | prioridade média, em espera, avisos | `#C2410C` | `#FE6E00` |
| `--violetInk` | texto do estado «merged» (sobre `--p-lilac`) | `#7E22CE` | `#C084FC` |
| `--intBg` | fundo do que é interno | `#E5E7EB` | `#1F1F23` |
| `--bubbleCli` | balão do lado do cliente: fundo | `#E3EAFD` | `#152C52` |
| `--bubbleCliBd` | balão do lado do cliente: borda | `#B9CBF6` | `#2B4A80` |
| `--bubbleInt` | balão do lado interno: fundo | `#E9EBEF` | `#27272D` |
| `--bubbleIntBd` | balão do lado interno: borda | `#D1D5DB` | `#3F3F46` |
| `--shadow` | sombra dos cartões (gramática de sombra) | `0 1px 2px rgba(0,0,0,.03), 0 8px 24px rgba(0,0,0,.04)` | `none` |
| `--hl-sf` | cartão destaque: superfície | `#18181B` | igual |
| `--hl-bd2` | cartão destaque: borda | `#27272A` | igual |
| `--hl-body` | cartão destaque: corpo do texto | `#D1D5DB` | igual |
| `--hl-muted` | cartão destaque: texto apagado | `#9CA3AF` | igual |
| `--hl-red` | cartão destaque: vermelho | `#F87171` | igual |
| `--hl-teal` | cartão destaque: verde | `#00BB7F` | igual |
| `--dot-ok` | ponto de «em progresso» | `#00BB7F` | igual |
| `--side-bg` | fundo da barra lateral | `var(--sf)` | igual |
| `--side-ink` | texto da barra lateral | `var(--ink)` | igual |
| `--side-ink2` | texto secundário da barra | `var(--ink2)` | igual |
| `--side-bd` | borda da barra | `var(--bd)` | igual |
| `--side-hover` | item da barra ao passar | `var(--sf2)` | igual |
| `--nav-on` | item ativo do menu | `var(--btn)` | igual |
| `--nav-onInk` | texto do item ativo | `var(--btnInk)` | igual |
| `--tab-bar` | traço da aba ativa | `var(--ink)` | igual |
| `--ai-btn` | botão «Pedir ao agente»: fundo | `var(--sf)` | igual |
| `--ai-btnInk` | botão «Pedir ao agente»: texto | `var(--ink)` | igual |
| `--ai-btnBd` | botão «Pedir ao agente»: borda | `var(--bd)` | igual |
| `--orb-from` | orbe da IA: brilho de baixo | `rgba(52, 61, 182, 0.75)` | igual |
| `--orb-to` | orbe da IA: cor de fundo | `#050505` | igual |
| `--card-stripe` | faixa no topo dos cartões do painel | `transparent` | igual |
| `--card-stripe-h` | altura dessa faixa (gramática de tamanho) | `0px` | igual |
| `--bubble-rule` | traço à esquerda dos balões internos | `transparent` | igual |
| `--bubble-rule-w` | largura desse traço; o do cliente usa `--blue` (gramática de tamanho) | `0px` | igual |
| `--glow` | brilho do botão principal e do item ativo | `transparent` | igual |
| `--bg-dot` | grelha de pontos no fundo | `transparent` | igual |

## Gramática dos valores

- **Cor** (todos os tokens, exceto os de tamanho e `--shadow`):
  - `#rgb`, `#rrggbb` ou `#rrggbbaa`;
  - `rgb(r, g, b)` ou `rgba(r, g, b, a)`, só com números (de 0 a 255, e `a` de 0 a 1);
  - `transparent`;
  - `var(--token)`, com um token de cor da tabela (sem valor de recurso).
- **Tamanho** (`--card-stripe-h` e `--bubble-rule-w`): de `0px` a `12px`, em passos de `.5` (`0px`, `0.5px`, `3px`, `4.5px`…).
- **Sombra** (`--shadow`):
  - `none`, ou de 1 a 3 sombras separadas por vírgula;
  - cada sombra é `[inset] <x> <y> [<blur> [<spread>]] <cor>`;
  - os tamanhos são `0` ou um número de -40 a 40 seguido de `px`, e a cor segue a gramática acima.
- Cada valor tem no máximo 120 caracteres, sem espaços nas pontas.
- Nunca se aceitam `;`, `{`, `}`, `<`, `>`, aspas, `\`, `url(`, `expression` nem `@`.

## Contraste

O `check-catalog` calcula o contraste WCAG 2.x e pede **AA, 4.5:1**, em cada par abaixo. Um token que o tema não define vale o padrão da base; `var()` resolve-se; uma cor com alfa compõe-se sobre a superfície por baixo (o `--bg` sobre branco no claro e sobre preto no escuro).

| Texto | Fundo | Sobre |
|---|---|---|
| `--ink` | `--bg` | |
| `--ink` | `--sf` | |
| `--ink2` | `--sf` | |
| `--ink3` | `--sf` | |
| `--btnInk` | `--btn` | |
| `--link` | `--sf` | |
| `--redInk` | `--redS` | `--sf` |
| `--tealInk` | `--tealS` | `--sf` |
| `--blue` | `--blueS` | `--sf` |
| `--side-ink` | `--side-bg` | |
| `--side-ink2` | `--side-bg` | |
| `--nav-onInk` | `--nav-on` | `--side-bg` |
| `--hlInk` | `--hl` | |
| `--ai-btnInk` | `--ai-btn` | |
| `--ink` | `--bubbleCli` | `--sf` |
| `--link` | `--bubbleCli` | `--sf` |
| `--ink` | `--bubbleInt` | `--sf` |
| `--link` | `--bubbleInt` | `--sf` |
| `--violetInk` | `--p-lilac` | `--sf` |

`node scripts/check-catalog.mjs --verbose` mostra a tabela com as razões de todos os temas.

## Prévia

```bash
node scripts/preview.mjs <publisher>.<id>/<tema>          # só o HTML, na pasta temporária
node scripts/preview.mjs <publisher>.<id>/<tema> --png    # e a captura em plugins/<id>/images/cover.png
```

Só para temas. A prévia é a tela do ticket do PACE em HTML estático, montada só com os tokens do tema. O `--png` usa o Google Chrome em modo headless (no macOS, o caminho padrão; noutro sistema, indique-o em `CHROME_PATH`) com 1600×1000. Mantenha o PNG pequeno: a captura nativa fica perto de 250 KB.

## Publicar uma versão

1. Escreva ou altere a pasta do plugin.
2. `node scripts/check-catalog.mjs` até passar.
3. `node scripts/release-entry.mjs plugins/<id>`: escreve a entrada do plugin no `pace-catalog.json` (a versão, o `contentHash`, o `contributes` e, nos temas, o `themePreview`; nos layouts, as `categories` levam `layouts` e não há `themePreview`).
4. `node --test` e `node scripts/check-catalog.mjs` de novo, e o commit.
5. Um ramo `tema/<publisher>-<id>` e um PR para o `main`. Quem funde é o mantenedor do repositório.

**Uma versão publicada nunca muda.** O `contentHash` cobre o manifesto e os temas (ou os layouts); se algum deles mudar, suba o `version` no manifesto (`1.0.0` → `1.0.1` para um ajuste, `1.1.0` para tokens novos, `2.0.0` para mudar o tema por inteiro) e rode o `release-entry` de novo. A entrada nova entra no fim de `releases`, e as anteriores ficam como estavam. O `check-catalog` compara com o `pace-catalog.json` do `origin/main` (ou do `main`) e recusa uma versão publicada que mudou ou saiu.

O `README.md`, o `LICENSE` e o `cover.png` não entram no hash: podem ser melhorados sem subir a versão.

### `contentHash`

SHA-256 em hex minúsculo sobre `pace-plugin.json` e os arquivos de `contributes.themes[].path` ou `contributes.layouts[].path` (sem repetidos; é um plugin de uma categoria só), ordenados pelo caminho relativo em bytes UTF-8. Para cada arquivo entram no hash: o caminho em UTF-8, um byte `0`, o tamanho em bytes em decimal ASCII, um byte `0` e os bytes do arquivo, tal como estão. O vetor de teste (em `scripts/test/hash.test.mjs`) é `pace-plugin.json` = `{"id":"x"}\n` e `themes/a.json` = `{"base":"light"}\n`, que dão `458531964edf1f2a35ca965d083a0d9032a7062a06311925008e7d19f4c2e390`.

## Commits e PR

- Commits em inglês, no formato `tipo: descrição` (`feat: add theme fulano.meu-tema`, `feat: add layouts fulano.meus-layouts`, `fix: raise ink3 contrast in fulano.meu-tema`).
- Sem linha de coautoria e sem nenhuma referência a ferramentas de IA, nem nos commits nem no PR.
- Textos para as pessoas (README, descrições, nomes) em português do Brasil.
