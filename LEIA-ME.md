# Observatório de Licenças Ambientais MG

Site de consulta, em teste. São só páginas prontas (HTML, CSS e JavaScript), sem servidor, sem banco e sem bibliotecas. Para ver, abra `index.html`.

| Pasta | O que tem | Quem muda |
|---|---|---|
| `index.html`, `licencas.html`, `sobre.html` | As três páginas | À mão |
| `css/`, `js/` | Aparência e comportamento | À mão |
| `dados/` | Os números e a lista de licenças | Só o projeto de dados, com `python -m observatorio.produtos.exportar_site` |

**O site não conhece o projeto de dados.** A única ligação entre os dois são os cinco arquivos de `dados/`. Qualquer programa que os escreva neste formato serve.

## Os arquivos de dados

Cada um define um valor em JavaScript (`const NOME = ...;`), para as páginas abrirem também com dois cliques, sem internet.

| Arquivo | Valor | Usado em | Conteúdo |
|---|---|---|---|
| `listas.js` | `LISTAS` | Início e lista | Nomes de regionais, municípios, atividades, tipos de licença, anos e a data de atualização. Os outros arquivos guardam só a posição nessas listas |
| `resumo.js` | `RESUMO` | Início | Contagens já agrupadas de licenças e de AAF |
| `mapa.js` | `MAPA` | Início | Contorno dos municípios, em SVG |
| `licencas.js` | `LICENCAS` | Lista | Uma linha por licença. As edições do diário vêm como posição em `edicoes`, página e código |
| `sobre.js` | `SOBRE` | Sobre | `campos` preenche os lugares com `data-campo`; `linhas`, as tabelas com `data-linhas` |

Os dados não têm CPF nem CNPJ. O nome só vai quando o titular tem CNPJ identificado; nos demais casos, sai "Nome não exibido".

## Publicação

O site fica no GitHub Pages, a partir do ramo `main` e da pasta raiz (*Settings > Pages*).

Para atualizar: `python -m observatorio.produtos.exportar_site` no projeto de dados, conferir as páginas e enviar.

As páginas têm a linha `noindex`, que pede aos buscadores para não mostrá-las. Retire-a dos três `.html` quando o site puder aparecer no Google.

Projeto independente, sem vínculo com o Governo de Minas Gerais. Contato: observatoriodelicencasmg@gmail.com
