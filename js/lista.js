// Lista de licenças e, com #processo_{número} no endereço, a ficha de um processo
const LINHAS = LICENCAS.linhas.map(([data, processo, nome, municipios, regional, classe, atividade, tipo, codigo, validade, decisao, fator, base, link, edicoes, atos]) => (
  {data, processo, nome, municipios, regional, classe, atividade, tipo, codigo, validade, decisao, fator, base, link, edicoes, atos, ano: +data.slice(0, 4), grupo: LISTAS.grupoDoTipo[tipo]}));
const POR_PAGINA = 25;
const ENDERECO = "#processo_";
let pagina = 1;

const locais = l => l.municipios.map(m => LISTAS.municipios[m]).join("; ");
// Cada edição vem como [posição em LICENCAS.edicoes, página, código da publicação, ato]
function descreverEdicao([posicao, pagina, codigo, ato]) {
  const [data, n] = LICENCAS.edicoes[posicao];
  return (ato ? `${ato}: ` : "") + [dataBr(data), n && `nº ${n}`, pagina && `página ${pagina}`].filter(Boolean).join(", ") + (codigo ? ` (código ${codigo})` : "");
}
const edicoesCurtas = l => l.edicoes.map(([posicao, pagina]) => descreverEdicao([posicao, pagina])).join("; ");
const enderecoDaEdicao = ([posicao]) => LICENCAS.jornal + encodeURIComponent(JSON.stringify({dataPublicacaoSelecionada: `${LICENCAS.edicoes[posicao][0]}T03:00:00.000Z`}));
const simples = texto => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const COLUNAS = {
  "Data": l => dataBr(l.data), "Processo": l => l.processo, "Empreendimento": l => l.nome, "Município": locais,
  "Atividade": l => LISTAS.atividades[l.atividade] || "Não informada", "Classe": l => l.classe || "Não informada", "Tipo": l => LISTAS.tipos[l.tipo],
  "Edição do diário": edicoesCurtas,
};
const campos = l => Object.values(COLUNAS).map(valor => valor(l));

function encontrar() {
  const palavras = simples(el("busca").value).split(/\s+/).filter(Boolean);
  return filtrar(LINHAS).filter(l => {
    if (!palavras.length) return true;
    const texto = l.texto ??= simples(`${l.processo} ${l.nome} ${locais(l)}`);
    return palavras.every(p => texto.includes(p));
  });
}
function desenharPaginas(linhas) {
  const ultima = Math.max(1, Math.ceil(linhas.length / POR_PAGINA));
  const botao = (texto, destino) => {
    const no = criar("button", texto);
    no.type = "button";
    no.disabled = destino < 1 || destino > ultima;
    no.onclick = () => { pagina = destino; desenharTabela(linhas); el("titulo-tabela").scrollIntoView({block: "center"}); };
    return no;
  };
  const perto = [1, pagina - 1, pagina, pagina + 1, ultima].filter((n, i, todas) => n >= 1 && n <= ultima && todas.indexOf(n) === i);
  const numeros = perto.flatMap((n, i) => {
    const no = botao(numero(n), n);
    if (n === pagina) no.setAttribute("aria-current", "page");
    return i && n - perto[i - 1] > 1 ? [criar("span", "…"), no] : [no];
  });
  const inicio = (pagina - 1) * POR_PAGINA;
  el("paginas").replaceChildren(botao("Anterior", pagina - 1), ...numeros, botao("Próxima", pagina + 1),
    criar("span", linhas.length ? `${numero(inicio + 1)} a ${numero(Math.min(inicio + POR_PAGINA, linhas.length))} de ${numero(linhas.length)}` : ""));
}
function desenharTabela(linhas) {
  el("titulo-tabela").textContent = linhas.length ? plural(linhas.length, "licença", "licenças") : "Nenhuma licença encontrada";
  el("linhas").replaceChildren(...linhas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map(l => {
    const tr = criar("tr"), abrir = criar("a", l.processo);
    tr.append(...campos(l).map(valor => criar("td", valor)));
    abrir.href = "licencas.html" + ENDERECO + l.processo;
    abrir.target = "_blank";
    tr.children[1].replaceChildren(abrir);
    return tr;
  }));
  desenharPaginas(linhas);
  el("baixar").disabled = !linhas.length;
}
function atualizar() {
  pagina = 1;
  desenharTabela(encontrar());
}
function baixar() {
  const celula = v => `"${String(v).replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`;
  const texto = [Object.keys(COLUNAS), ...encontrar().map(campos)].map(l => l.map(celula).join(";")).join("\r\n");
  const link = criar("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + texto], {type: "text/csv"}));
  link.download = "licencas.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function listarEdicoes(edicoes) {
  const lista = criar("ul", "", "edicoes");
  lista.append(...edicoes.map(e => {
    const item = criar("li"), link = criar("a", descreverEdicao(e));
    link.href = enderecoDaEdicao(e);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    item.append(link);
    return item;
  }));
  return lista;
}
function montarFicha(l) {
  const [codigo, atividade] = LICENCAS.codigos[l.codigo], ficha = criar("section"), lista = criar("dl");
  const itens = {
    "Empreendimento": l.nome, "Município": locais(l), "Regional": LISTAS.regionais[l.regional], "Publicada em": dataBr(l.data), "Tipo de licença": LISTAS.tipos[l.tipo], "Classe": l.classe,
    "Atividade principal": codigo && `${codigo}: ${atividade}`, "Fator locacional": l.fator, "Validade": l.validade, "Consulta de Decisões": LICENCAS.decisoes[l.decisao] || "Não encontrada",
    "Edições do Diário Oficial": listarEdicoes(l.edicoes), "Outros atos deste processo no diário": l.atos.length ? listarEdicoes(l.atos) : "Nenhum encontrado", "Encontrada em": LICENCAS.bases[l.base],
  };
  lista.append(...Object.entries(itens).flatMap(([nome, valor]) => {
    const dd = criar("dd", valor instanceof Node ? "" : valor || "Não informado");
    if (valor instanceof Node) dd.append(valor);
    return [criar("dt", nome), dd];
  }));
  ficha.append(lista);
  if (l.link) {
    const link = criar("a", "Ver no SLA", "botao");
    link.href = LICENCAS.sla + l.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    ficha.append(link);
  } else {
    ficha.append(criar("p", "Esta licença não tem link para o SLA nas nossas bases. Isso ocorre com quase todas as anteriores a 2020.", "nota"));
  }
  return ficha;
}
function mostrarProcesso(processo) {
  const licencas = LINHAS.filter(l => l.processo === processo);
  document.title = `Processo ${processo}`;
  el("titulo").textContent = `Processo ${processo}`;
  el("subtitulo").textContent = licencas.length > 1 ? `Este processo tem ${licencas.length} licenças publicadas, da mais recente para a mais antiga.`
    : licencas.length ? "Licença publicada no Diário Oficial de Minas Gerais." : "Este processo não está entre as licenças deste site.";
  el("consulta").hidden = true;
  el("processo").hidden = false;
  const voltar = criar("a", "Ir para a lista de licenças");
  voltar.href = "licencas.html";
  el("processo").replaceChildren(...licencas.map(montarFicha), voltar);
}

onhashchange = () => location.reload();
const endereco = decodeURIComponent(location.hash);
if (endereco.startsWith(ENDERECO)) mostrarProcesso(endereco.slice(ENDERECO.length));
else {
  el("titulos").append(...Object.keys(COLUNAS).map(nome => criar("th", nome)));
  montarFiltros(atualizar);
  el("busca").oninput = atualizar;
  el("limpar").onclick = () => { limparFiltros(); el("busca").value = ""; atualizar(); };
  el("baixar").onclick = baixar;
  atualizar();
}
