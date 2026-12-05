# Jira

Inspirado no Jira, nos modos claro e escuro: superfícies neutras, texto grafite e o azul do Jira nos botões, nos links, na aba e no item ativo do menu.

O plugin traz dois temas, cada um com a barra lateral da mesma base, como no Jira de hoje. As cores saem da paleta pública do Atlassian Design System.

- **Jira claro**: fundo cinza-claro `#F8F8F8`, cartões brancos, texto grafite `#292A2E` e o azul `#1868DB` na ação primária, nos links, no traço da aba ativa e no item ativo do menu (sobre o azul-claro `#E9F2FE`).
- **Jira escuro**: fundo `#18191A`, cartões `#1F1F21`, texto `#CECFD2` e o azul `#669DF1` nos mesmos lugares, com o item ativo sobre `#1C2B42`.

Nos dois, os estados seguem os tons do Jira: ok em verde-lima, erro em vermelho, espera em laranja (amarelo no escuro) e merged em roxo.

![Prévia da tela do ticket no Jira claro](images/cover.png)

## Como usar

No PACE, abra o menu da conta e entre em **Plugins**. Em **Jira**, escolha **Usar no modo claro** no Jira claro e **Usar no modo escuro** no Jira escuro.

## Tokens

Os temas estão em [`themes/jira-claro.json`](themes/jira-claro.json) e [`themes/jira-escuro.json`](themes/jira-escuro.json). Os tokens que eles não definem caem no tema padrão do PACE da mesma base. A lista de tokens e a gramática dos valores estão no [CONTRIBUTING.md](../../CONTRIBUTING.md).

Jira e Atlassian são marcas registradas da Atlassian. Este tema só se inspira nas cores do produto e não tem ligação com a Atlassian.

## Licença

MIT. Veja [LICENSE](LICENSE).
