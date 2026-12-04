# PACE Plugins

Os plugins do PACE, publicados **só como dados**. Há duas categorias, e cada plugin é de uma só:

- **Temas**: um manifesto e um ou mais temas, que são listas de valores para os tokens de cor do produto.
- **Layouts**: um manifesto e um ou mais layouts da tela do ticket (o lado e a largura dos cartões, a aba que abre primeiro e o painel). Um layout muda só o estado inicial da tela: nada que tenha ação sai dela.

O PACE lê este repositório como um marketplace: o `pace-catalog.json` lista os plugins e as versões, e a aba **Plugins** da aplicação mostra-os para cada pessoa escolher o tema do modo claro e o do modo escuro e o layout do ticket.

## Temas oficiais

| Tema | Base | Descrição |
|---|---|---|
| [Claro nítido](plugins/claro-nitido) | claro | O PACE de hoje, com bordas visíveis, texto mais escuro e o estado na cor. |
| [Claro petróleo](plugins/claro-petroleo) | claro, barra escura | Fundo claro e limpo, com a barra lateral em petróleo e o ciano da marca nos destaques. |
| [Escuro limão](plugins/escuro-limao) | escuro | Escuro de console, com linhas visíveis e verde-limão com brilho nos destaques. |
| [Escuro petróleo](plugins/escuro-petroleo) | escuro | O escuro de console com as cores da marca: petróleo, ciano com brilho e um toque de rosa no agente. |

## Layouts oficiais

| Plugin | Layouts |
|---|---|
| [Layouts do ticket](plugins/layouts-ticket) | Conversa primeiro, Revisão de agentes e Cartões à esquerda. |

## Criar o seu tema

A skill `criar-tema` (em `.claude/skills/criar-tema/`) faz o caminho inteiro: pergunta o nome, a base e a inspiração, escreve os arquivos, valida o contraste, mostra a prévia e abre o PR. Para fazer à mão, e para criar um layout (que a skill ainda não cobre), siga o [CONTRIBUTING.md](CONTRIBUTING.md).

## Estrutura

```
pace-catalog.json                 o catálogo (marketplace)
plugins/<id>/pace-plugin.json     manifesto
plugins/<id>/themes/<tema>.json   um arquivo por tema (plugins de temas)
plugins/<id>/layouts/<layout>.json  um arquivo por layout (plugins de layouts)
plugins/<id>/LICENSE
plugins/<id>/README.md
plugins/<id>/images/cover.png     a prévia gerada (opcional)
scripts/check-catalog.mjs         valida tudo: formato, contraste dos temas, hashes e versões publicadas
scripts/release-entry.mjs         escreve ou atualiza a entrada de um plugin no catálogo
scripts/preview.mjs               gera a prévia HTML (e o PNG, com o Chrome) de um tema
scripts/defaults.json             os valores do tema padrão do PACE (claro e escuro)
.claude/skills/criar-tema/        a skill que cria um tema de ponta a ponta
```

## Comandos

Node 20 ou mais novo, sem dependências.

```bash
node --test                                         # testes dos scripts
node scripts/check-catalog.mjs                      # valida o repositório (--verbose mostra o contraste)
node scripts/release-entry.mjs plugins/<id>         # escreve a entrada do plugin no catálogo
node scripts/preview.mjs <publisher>.<id>/<tema> --png
```

Não há CI: a validação corre na skill e à mão, antes de cada commit.

## Licença

Cada plugin tem a sua licença na própria pasta. Os temas oficiais e os scripts são MIT.
