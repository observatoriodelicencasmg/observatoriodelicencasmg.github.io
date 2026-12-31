// Página inicial: só números somados, sem nenhuma licença individual
const LINHAS = RESUMO.contagens.map(([municipios, regional, ano, classe, codigo, grupo, n]) => (
  {municipios, regional, ano, classe, codigo, atividade: RESUMO.codigos[codigo][2], tipo: RESUMO.codigos[codigo][3], grupo, n}));
const AZUIS = ["#dbe9f9", "#a9cdf5", "#6aa8ec", "#257de0", "#15579f", "#0b3f7d"];
// Uma cor para cada classe (1 a 6), tipo de atividade (A a H) ou tipo de licença, sempre nesta ordem
const PALETA = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"], CINZA = "#9aa3ae";
const corDoTexto = i => [0, 5, 6, 7].includes(i) ? "#fff" : "#1f2733";
const REGIONAIS = enumerar(LISTAS.regionais).filter(([, nome]) => nome !== LISTAS.semRegional);
// As AAF têm só um gráfico, o delas. `grupo` depois do último: nenhum filtro de tipo de licença as escolhe
const AAF = LISTAS.grupos.length, COR_DA_AAF = "#46505e";
const LINHAS_DAS_AAF = RESUMO.aaf.map(([municipios, regional, ano, classe, n]) => ({municipios, regional, ano, classe, atividade: -1, grupo: AAF, n}));
let barrasPor = "percentual";
let mapaPor = "municipio";

const somar = linhas => linhas.reduce((total, l) => total + l.n, 0);
const licencas = n => plural(n, "licença", "licenças");
function contar(linhas, chaves) {
  const total = new Map();
  for (const l of linhas) for (const c of [chaves(l)].flat()) total.set(c, (total.get(c) || 0) + l.n);
  return total;
}
const maiores = total => [...total].sort((a, b) => b[1] - a[1]);

function resumir(linhas) {
  const total = somar(linhas), semRegional = escolhido("regional") !== null && nomeEscolhido("regional") === LISTAS.semRegional;
  const onde = escolhido("municipio") !== null ? `Em ${nomeEscolhido("municipio")}` : semRegional ? "Sem regional identificada"
    : escolhido("regional") !== null ? `Na regional ${nomeEscolhido("regional")}` : "Em Minas Gerais";
  const quando = escolhido("ano") ? `em ${escolhido("ano")}` : `de ${LISTAS.anos[0]} a ${LISTAS.anos.at(-1)}`;
  const quais = [["tipo", "do tipo"], ["classe", "de classe"], ["atividade", "na atividade"]].filter(([id]) => escolhido(id) !== null)
    .map(([id, texto]) => ` ${texto} ${nomeEscolhido(id)}`).join(",");
  el("resumo").textContent = total ? `${onde}, ${total === 1 ? "foi publicada" : "foram publicadas"} ${plural(total, "licença ambiental", "licenças ambientais")}${quais} ${quando}.`
    : `${onde}, nenhuma licença ${quando} atende a esses filtros.`;

  const comAtividade = linhas.filter(l => l.atividade >= 0), comClasse = linhas.filter(l => l.classe), comTipo = linhas.filter(l => l.grupo >= 0);
  const [primeira, segunda] = maiores(contar(comAtividade, l => l.atividade)), empate = primeira && segunda && primeira[1] === segunda[1];
  const altas = somar(linhas.filter(l => l.classe >= 5));
  const quadros = [
    [numero(contar(linhas, l => l.municipios).size), "municípios com licença"],
    [comTipo.length ? porcento(somar(comTipo.filter(l => l.grupo < 2)), somar(comTipo)) : "–", "são licenças simplificadas (LAS)"],
    [comClasse.length ? numero(altas) : "–", comClasse.length ? `de classe 5 ou 6, as mais altas (${porcento(altas, somar(comClasse))})` : "sem classe informada"],
    escolhido("atividade") !== null ? [porcento(somar(linhas), somar(filtrar(LINHAS, "atividade").filter(l => l.atividade >= 0))), "das licenças com atividade informada são desta atividade"]
      : [primeira && !empate ? porcento(primeira[1], somar(comAtividade)) : "–", !primeira ? "sem atividade informada" : empate ? "sem uma atividade principal" : `são de ${LISTAS.atividades[primeira[0]]}, a atividade mais comum`],
  ];
  el("numeros").replaceChildren(...quadros.map(([valor, texto]) => {
    const quadro = criar("section");
    quadro.append(criar("b", valor), criar("span", texto));
    return quadro;
  }));
}

function desenharMapa() {
  const porMunicipio = mapaPor === "municipio";
  const total = porMunicipio ? contar(filtrar(LINHAS, "municipio"), l => l.municipios) : contar(filtrar(LINHAS, "regional", "municipio"), l => l.regional);
  if (!porMunicipio) total.delete(LISTAS.regionais.indexOf(LISTAS.semRegional));
  const maximo = Math.max(1, ...total.values()), passo = Math.ceil(maximo / 5);
  const limites = (porMunicipio ? [1, 5, 25, 50, 100, 200] : [...new Set([0, 1, 2, 3, 4].map(i => i * passo + 1))]).filter(n => n <= maximo);
  const cor = n => AZUIS[limites.findLastIndex(limite => n >= limite)];
  el("mapa").classList.toggle("regionais", !porMunicipio);
  for (const caminho of el("mapa").children) {
    const municipio = +caminho.dataset.i, chave = porMunicipio ? municipio : RESUMO.regionalDe[municipio] ?? -1, n = total.get(chave) || 0;
    caminho.style.fill = n ? cor(n) : "var(--vazio)";
    caminho.classList.toggle("escolhido", chave >= 0 && escolhido(mapaPor) === chave);
    comDica(caminho, porMunicipio ? `${caminho.dataset.nome}: ${licencas(n)}` : chave < 0 ? caminho.dataset.nome : `${LISTAS.regionais[chave]}: ${licencas(n)}`);
    caminho.classList.toggle("clicavel", porMunicipio ? n > 0 : chave >= 0);
    caminho.onclick = !caminho.classList.contains("clicavel") ? null : porMunicipio
      ? () => window.open("licencas.html" + enderecoDosFiltros({municipio: caminho.dataset.nome}), "_blank", "noopener") : () => escolher("regional", chave);
  }
  el("legenda-mapa").replaceChildren(...[["var(--vazio)", "nenhuma"], ...limites.map((limite, i) => {
    const fim = i + 1 < limites.length ? limites[i + 1] - 1 : maximo;
    return [AZUIS[i], fim > limite ? `${numero(limite)} a ${numero(fim)}` : numero(limite)];
  })].map(itemDaLegenda));
  el("nota-mapa").textContent = porMunicipio ? "Clique em um município para abrir a lista das licenças dele em outra janela. Os outros filtros escolhidos acompanham."
    : "Cada município aparece na regional que mais o licenciou desde 2022. Não é o limite oficial das regionais. Clique em uma regional para ver só os números dela; clique de novo para desfazer.";
  for (const botao of el("alternar").children) botao.setAttribute("aria-pressed", botao.dataset.por === mapaPor);
}
function itemDaLegenda([cor, texto]) {
  const item = criar("span"), quadro = criar("i");
  quadro.style.background = cor;
  item.append(quadro, texto);
  return item;
}
function escolher(id, valor) {
  el(id).value = escolhido(id) === valor ? "" : valor;
  atualizar();
}

// Uma coluna por ano, dividida pelos `grupos`
function desenharAnos(id, todas, grupos, rotulo) {
  const linhas = filtrar(todas, "ano"), total = contar(linhas, l => l.ano), porTipo = contar(linhas, l => `${l.ano} ${l.grupo}`), maximo = Math.max(1, ...total.values());
  el(id).replaceChildren(...LISTAS.anos.map(ano => {
    const n = total.get(ano) || 0, coluna = criar("div");
    const partes = grupos.map(g => [g, porTipo.get(`${ano} ${g}`) || 0]).filter(([, parte]) => parte);
    coluna.classList.toggle("fora", escolhido("ano") !== null && escolhido("ano") !== ano);
    coluna.append(criar("b", numero(n)), ...partes.map(([g, parte]) => {
      const barra = criar("i");
      barra.style.height = `${(el(id).clientHeight - 50) * parte / maximo}px`;
      barra.style.background = g === AAF ? COR_DA_AAF : PALETA[g] || CINZA;
      return barra;
    }), criar("span", ano + (ano === LISTAS.anos.at(-1) ? "*" : "")));
    comDica(coluna, [`${ano}: ${rotulo(n)}`, ...(partes.length > 1 ? partes : []).map(([g, parte]) => `${LISTAS.grupos[g] || "Tipo não definido"}: ${numero(parte)}`)].join("\n"));
    return coluna;
  }));
}
function desenharBarras(id, filtro, total, itens) {
  const maximo = Math.max(1, ...itens.map(([valor]) => total.get(valor) || 0));
  el(id).replaceChildren(...itens.flatMap(([valor, nome]) => {
    const n = total.get(valor) || 0, linha = criar("span"), barra = criar("i");
    barra.style.width = `${78 * n / maximo}%`;
    barra.classList.toggle("fora", escolhido(filtro) !== null && escolhido(filtro) !== valor);
    linha.append(barra, numero(n));
    comDica(linha, `${nome}: ${licencas(n)}`);
    return [criar("div", nome), linha];
  }));
}
// Uma casa dos quadros: a parte de `n` em `total`, mais escura quanto maior
function casaDoQuadro(n, total, titulo) {
  const parte = total ? 100 * n / total : 0, casa = criar("td", !n ? "–" : parte < 1 ? "<1%" : `${Math.round(parte)}%`);
  const faixa = [0, 5, 10, 20, 30, 45].findLastIndex(limite => parte >= limite);
  casa.style.background = n ? AZUIS[faixa] : "var(--fundo)";
  if (n && faixa > 2) casa.style.color = "#fff";
  comDica(casa, `${titulo}: ${licencas(n)}`);
  return casa;
}
// Pizza com a porcentagem à vista e o total ao passar o mouse. `itens`: [valor do filtro, nome], na ordem das cores
function desenharPizza(id, filtro, total, itens) {
  const soma = itens.reduce((s, [valor]) => s + (total.get(valor) || 0), 0), svg = desenho("svg", {viewBox: "-102 -102 204 204", role: "img", "aria-label": itens.map(([valor, nome]) => `${nome}: ${porcento(total.get(valor) || 0, soma)}`).join("; ")});
  const legenda = criar("div", "", "legenda-pizza"), textos = [];
  let inicio = 0;
  const ponto = (parte, raio) => [raio * Math.sin(2 * Math.PI * parte), -raio * Math.cos(2 * Math.PI * parte)];
  itens.forEach(([valor, nome], i) => {
    const n = total.get(valor) || 0, parte = soma ? n / soma : 0, dica = `${nome}: ${licencas(n)}`, fora = escolhido(filtro) !== null && escolhido(filtro) !== valor;
    if (n) {
      const fatia = parte > .9999 ? desenho("circle", {r: 100}) : desenho("path", {d: `M0 0L${ponto(inicio, 100)}A100 100 0 ${parte > .5 ? 1 : 0} 1 ${ponto(inicio + parte, 100)}Z`});
      fatia.setAttribute("fill", PALETA[i]);
      fatia.classList.toggle("fora", fora);
      comDica(fatia, dica);
      svg.append(fatia);
      const [x, y] = parte > .9999 ? [0, 0] : ponto(inicio + parte / 2, 66);
      if (parte >= .07) textos.push(desenho("text", {x, y: y + 4, "text-anchor": "middle", fill: fora ? "#1f2733" : corDoTexto(i)}, porcento(n, soma)));
      inicio += parte;
    }
    const linha = itemDaLegenda([PALETA[i], nome]);
    linha.append(criar("b", soma ? porcento(n, soma) : "–"));
    comDica(linha, dica);
    legenda.append(linha);
  });
  svg.append(...textos);
  el(id).replaceChildren(...(soma ? [svg] : []), legenda);
}
// Barras divididas pelos tipos de atividade (A a H). O tamanho é a quantidade ou, para comparar as divisões, sempre 100%
function desenharBarrasPorTipo(id, filtro, chave, linhas, itens) {
  const total = contar(linhas, chave), porTipo = new Map(), maximo = Math.max(1, ...itens.map(([valor]) => total.get(valor) || 0));
  for (const l of linhas) for (const c of [chave(l)].flat()) porTipo.set(`${c} ${l.tipo}`, (porTipo.get(`${c} ${l.tipo}`) || 0) + l.n);
  const largura = Math.max(60, el(id).clientWidth - 206);  // 206: nomes e totais
  el(id).replaceChildren(...itens.flatMap(([valor, nome]) => {
    const n = total.get(valor) || 0, linha = criar("span"), barra = criar("div", "", "dividida"), tamanho = largura * (barrasPor === "quantidade" ? n / maximo : n ? 1 : 0);
    barra.style.width = `${tamanho}px`;
    barra.classList.toggle("fora", escolhido(filtro) !== null && escolhido(filtro) !== valor);
    barra.append(...[...LISTAS.tiposDeAtividade.keys(), -1].filter(t => porTipo.get(`${valor} ${t}`)).map(t => {
      const parte = porTipo.get(`${valor} ${t}`), pedaco = criar("i", tamanho * parte / n >= 30 ? `${Math.round(100 * parte / n)}%` : "");
      pedaco.style.flexGrow = parte;
      pedaco.style.background = PALETA[t] || CINZA;
      pedaco.style.color = corDoTexto(t);
      comDica(pedaco, `${nome}: ${licencas(n)}\n${t < 0 ? "Atividade não informada" : LISTAS.tiposDeAtividade[t].slice(0, 2).join(" – ")}: ${numero(parte)} (${porcento(parte, n)})`);
      return pedaco;
    }));
    linha.append(barra, numero(n));
    return [criar("div", nome), linha];
  }));
}
function desenharLugares() {
  const deRegionais = filtrar(LINHAS, "regional"), deMunicipios = filtrar(LINHAS, "municipio"), regionais = contar(deRegionais, l => l.regional);
  desenharBarrasPorTipo("regionais", "regional", l => l.regional, deRegionais, [...REGIONAIS].sort((a, b) => (regionais.get(b[0]) || 0) - (regionais.get(a[0]) || 0)));
  desenharBarrasPorTipo("municipios", "municipio", l => l.municipios, deMunicipios, maiores(contar(deMunicipios, l => l.municipios)).slice(0, 10).map(([m]) => [m, LISTAS.municipios[m]]));
  for (const botao of el("alternar-barras").children) botao.setAttribute("aria-pressed", botao.dataset.por === barrasPor);
}
function desenharQuadro() {
  const linhas = filtrar(LINHAS, "regional", "atividade").filter(l => l.atividade >= 0), total = contar(linhas, l => l.regional), casas = contar(linhas, l => `${l.regional} ${l.atividade}`);
  const titulos = criar("tr");
  titulos.append(...["Regional", ...LISTAS.atividades, "Licenças"].map(nome => criar("th", nome)));
  el("quadro-titulos").replaceChildren(titulos);
  el("quadro").replaceChildren(...REGIONAIS.map(([r, nome]) => {
    const tr = criar("tr"), todas = total.get(r) || 0;
    tr.append(criar("th", nome), ...LISTAS.atividades.map((atividade, a) => casaDoQuadro(casas.get(`${r} ${a}`) || 0, todas, `${nome}, ${atividade}`)), criar("td", numero(todas)));
    return tr;
  }));
}

function atualizar() {
  const linhas = filtrar(LINHAS), faltam = regra => somar(linhas.filter(regra));
  const aviso = (n, texto) => n ? `${texto}: ${numero(n)}.` : "";
  resumir(linhas);
  desenharMapa();
  desenharAnos("anos", LINHAS, [...LISTAS.grupos.keys(), -1], licencas);
  desenharAnos("anos-aaf", LINHAS_DAS_AAF, [AAF], n => `${numero(n)} AAF`);
  el("sem-aaf").textContent = escolhido("atividade") !== null || escolhido("tipo") !== null ? "As AAF não têm atividade informada nem tipo de licença: com esses filtros, o gráfico delas fica vazio." : "";
  desenharPizza("pizza-classes", "classe", contar(filtrar(LINHAS, "classe"), l => l.classe), [1, 2, 3, 4, 5, 6].map(c => [c, `Classe ${c}`]));
  desenharPizza("pizza-tipos", "tipo", contar(filtrar(LINHAS, "tipo"), l => l.grupo), enumerar(LISTAS.grupos));
  desenharLugares();
  const atividades = contar(filtrar(LINHAS, "atividade"), l => l.atividade);
  desenharBarras("classes", "classe", contar(filtrar(LINHAS, "classe"), l => l.classe), [1, 2, 3, 4, 5, 6].map(c => [c, `Classe ${c}`]));
  desenharBarras("atividades", "atividade", atividades, enumerar(LISTAS.atividades).sort((a, b) => (atividades.get(b[0]) || 0) - (atividades.get(a[0]) || 0)));
  desenharQuadro();
  desenharPerfis();
  desenharEvolucao();
  el("sem-regional").textContent = aviso(faltam(l => LISTAS.regionais[l.regional] === LISTAS.semRegional), "Sem regional identificada");
  el("sem-tipo").textContent = aviso(faltam(l => l.grupo < 0), "Sem tipo definido");
  el("sem-classe-pizza").textContent = aviso(faltam(l => !l.classe), "Sem classe informada");
  el("sem-classe").textContent = aviso(faltam(l => !l.classe), "Sem classe informada");
  el("sem-atividade").textContent = aviso(faltam(l => l.atividade < 0), "Sem atividade informada");
  el("ver-lista").href = "licencas.html" + enderecoDosFiltros();
  el("ver-lista").textContent = somar(linhas) === 1 ? "Ver esta licença na lista" : `Ver estas ${numero(somar(linhas))} licenças na lista`;
  el("ver-lista").hidden = !linhas.length;
}

el("mapa").setAttribute("viewBox", `-3 -3 1006 ${MAPA.altura + 6}`);
for (const [nome, desenho] of Object.entries(MAPA.municipios)) {
  const caminho = document.createElementNS("http://www.w3.org/2000/svg", "path");
  caminho.setAttribute("d", desenho);
  caminho.dataset.nome = nome;
  caminho.dataset.i = LISTAS.municipios.indexOf(nome);
  el("mapa").append(caminho);
}
for (const botao of el("alternar").children) botao.onclick = () => { mapaPor = botao.dataset.por; desenharMapa(); };
for (const botao of el("alternar-barras").children) botao.onclick = () => { barrasPor = botao.dataset.por; desenharLugares(); };
el("legenda-atividades").replaceChildren(...LISTAS.tiposDeAtividade.map(([letra, nome], i) => itemDaLegenda([PALETA[i], `${letra} – ${nome}`])), itemDaLegenda([CINZA, "Não informada"]));
el("legenda-tipos").replaceChildren(...LISTAS.grupos.map((nome, i) => itemDaLegenda([PALETA[i], nome])));
el("nota-ano").textContent = `* ${LISTAS.anos.at(-1)} vai até ${dataBr(LISTAS.ate)}.`;
el("ate").textContent = dataBr(LISTAS.ate);
montarFiltros(atualizar);
el("limpar").onclick = () => { limparFiltros(); atualizar(); };
