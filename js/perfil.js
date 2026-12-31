// Fim da página inicial: estatísticas, mapas e gráficos por tipo de atividade (A a H) e por classe (1 a 6)
const TONS = {vazio: "#eceef1", cores: ["#b4d3f6", "#8abbf1", "#5a9fea", "#257de0", "#15579f", "#0b3f7d"], limites: [1, 5, 10, 25, 50, 100]};  // a mesma escala em todos os mapas pequenos, para poderem ser comparados
const DESENHOS = Object.entries(MAPA.municipios).map(([nome, d]) => [LISTAS.municipios.indexOf(nome), new Path2D(d)]);
const PERFIS = {
  tipo: {ignora: "atividade", tabela: "tabela-tipos", cartoes: "cartoes-tipos", outro: "classe", nomeDoOutro: "Classe mais comum",
    itens: LISTAS.tiposDeAtividade.map(([letra, nome, texto], i) => ({valor: i, curto: letra, nome: `${letra} – ${nome}`, texto}))},
  classe: {ignora: "classe", tabela: "tabela-classes", cartoes: "cartoes-classes", outro: "tipo", nomeDoOutro: "Tipo de atividade mais comum",
    itens: [1, 2, 3, 4, 5, 6].map(c => ({valor: c, curto: String(c), nome: `Classe ${c}`, texto: ""}))},
};
const existe = {tipo: l => l.tipo >= 0, classe: l => l.classe > 0};
const curto = (perfil, valor) => PERFIS[perfil].itens.find(item => item.valor === valor).curto;
let somaPor = "tipo";

// "Zona da Mata (23,1%)"; no empate, não escolhe
function lider(linhas, chave, nome) {
  const total = contar(linhas, chave), [primeiro, segundo] = maiores(total);
  if (!primeiro) return "–";
  return segundo && segundo[1] === primeiro[1] ? "Empate" : `${nome(primeiro[0])} (${porcento(primeiro[1], [...total.values()].reduce((a, b) => a + b, 0))})`;
}
function desenharTabela(id, linhas) {
  const perfil = PERFIS[id], todas = somar(linhas), outro = perfil.outro;
  const colunas = {
    "Licenças": q => numero(somar(q)), "Parte do total": q => porcento(somar(q), todas),
    [perfil.nomeDoOutro]: q => lider(q.filter(existe[outro]), l => l[outro], v => curto(outro, v)),
    ...(id === "tipo" && {"Classes 5 e 6": q => { const c = q.filter(existe.classe), altas = somar(c.filter(l => l.classe >= 5)); return altas ? `${numero(altas)} (${porcento(altas, somar(c))})` : "Não há"; }}),
    "Simplificadas (LAS)": q => { const c = q.filter(l => l.grupo >= 0); return c.length ? porcento(somar(c.filter(l => l.grupo < 2)), somar(c)) : "–"; },
    "Municípios": q => numero(contar(q, l => l.municipios).size),
    "Regional com mais licenças": q => lider(q, l => l.regional, r => LISTAS.regionais[r]),
    "Ano com mais licenças": q => lider(q, l => l.ano, a => a),
  };
  const titulos = criar("tr");
  titulos.append(...[id === "tipo" ? "Tipo" : "Classe", ...Object.keys(colunas)].map(nome => criar("th", nome)));
  el(perfil.tabela).tHead.replaceChildren(titulos);
  el(perfil.tabela).tBodies[0].replaceChildren(...perfil.itens.map(item => {
    const tr = criar("tr"), q = linhas.filter(l => l[id] === item.valor);
    tr.append(criar("th", item.nome), ...Object.values(colunas).map(valor => criar("td", q.length ? valor(q) : "–")));
    return tr;
  }));
}

function pintar(tela, total) {
  const escala = devicePixelRatio || 1, largura = tela.clientWidth;
  if (!largura) return;
  tela.width = largura * escala;
  tela.height = largura * escala * (MAPA.altura + 6) / 1006;
  const pincel = tela.getContext("2d");
  pincel.scale(tela.width / 1006, tela.width / 1006);
  pincel.translate(3, 3);
  for (const [municipio, desenho] of DESENHOS) {
    const faixa = TONS.limites.findLastIndex(limite => (total.get(municipio) || 0) >= limite);
    pincel.fillStyle = pincel.strokeStyle = faixa < 0 ? TONS.vazio : TONS.cores[faixa];  // o contorno da mesma cor fecha as frestas entre vizinhos
    pincel.fill(desenho);
    pincel.stroke(desenho);
  }
}
function montarCartao(item, linhas, todas) {
  const cartao = criar("section"), n = somar(linhas), titulo = criar("h3", item.nome);
  cartao.append(titulo, criar("p", n ? `${licencas(n)}, ${porcento(n, todas)} do total` : "Nenhuma licença com esses filtros", "conta"));
  if (item.texto) cartao.append(criar("p", item.texto, "nota descricao"));
  if (!n) return [cartao];

  const mapa = criar("canvas"), porMunicipio = contar(linhas, l => l.municipios), [primeiro, segundo] = maiores(porMunicipio);
  mapa.setAttribute("role", "img");
  mapa.setAttribute("aria-label", `Mapa: ${item.nome}, em ${plural(porMunicipio.size, "município", "municípios")}`);
  cartao.append(mapa);
  const empate = !primeiro || segundo && segundo[1] === primeiro[1];
  cartao.append(criar("p", empate ? "" : `Mais licenças: ${LISTAS.municipios[primeiro[0]]} (${numero(primeiro[1])})`, "nota"));

  const anos = criar("div", "", "mini"), porAno = contar(linhas, l => l.ano), maximo = Math.max(...porAno.values());
  anos.append(...LISTAS.anos.map(ano => {
    const coluna = criar("span"), barra = criar("i"), quantas = porAno.get(ano) || 0;
    barra.style.height = `${quantas ? Math.max(1, 46 * quantas / maximo) : 0}px`;
    coluna.append(criar("b", quantas === maximo ? numero(quantas) : ""), barra, criar("small", ano % 100));
    comDica(coluna, `${ano}: ${licencas(quantas)}`);
    return coluna;
  }));
  cartao.append(anos);

  const lista = criar("ol");
  lista.tabIndex = 0;  // para rolar também pelo teclado
  lista.append(...maiores(contar(linhas.filter(l => l.tipo >= 0), l => l.codigo)).slice(0, 6).map(([codigo, quantas]) => {
    const linha = criar("li"), nome = criar("span");
    nome.append(criar("em", RESUMO.codigos[codigo][0]), ` ${RESUMO.codigos[codigo][1]}`);
    linha.append(nome, criar("b", numero(quantas)));
    comDica(linha, `${RESUMO.codigos[codigo][0]}: ${RESUMO.codigos[codigo][1]}\n${licencas(quantas)}`);
    return linha;
  }));
  if (lista.children.length) cartao.append(criar("h4", "Principais atividades"), lista);
  return [cartao, mapa, porMunicipio];
}
function desenharCartoes(id, linhas) {
  const perfil = PERFIS[id], todas = somar(linhas);
  const cartoes = perfil.itens.map(item => montarCartao(item, linhas.filter(l => l[id] === item.valor), todas));
  el(perfil.cartoes).replaceChildren(...cartoes.map(([cartao]) => cartao));
  for (const [, mapa, total] of cartoes) if (mapa) pintar(mapa, total);
  // três atividades à vista; as outras aparecem ao rolar
  const alturas = [...el(perfil.cartoes).querySelectorAll("ol")].filter(lista => lista.children.length > 3)
    .map(lista => [lista, lista.children[3].getBoundingClientRect().top - lista.getBoundingClientRect().top]);
  for (const [lista, altura] of alturas) lista.style.height = `${altura}px`;
}

function desenharCombinacao() {
  const linhas = filtrar(LINHAS, "atividade", "classe").filter(l => existe.tipo(l) && existe.classe(l)), casas = contar(linhas, l => `${l.tipo} ${l.classe}`), somas = contar(linhas, l => l[somaPor]);
  const titulos = criar("tr");
  titulos.append(...["Tipo de atividade", ...PERFIS.classe.itens.map(c => c.nome), "Licenças"].map(nome => criar("th", nome)));
  el("combinacao").tHead.replaceChildren(titulos);
  el("combinacao").tBodies[0].replaceChildren(...PERFIS.tipo.itens.map(tipo => {
    const tr = criar("tr");
    tr.append(criar("th", tipo.nome), ...PERFIS.classe.itens.map(classe => casaDoQuadro(casas.get(`${tipo.valor} ${classe.valor}`) || 0,
      somas.get(somaPor === "tipo" ? tipo.valor : classe.valor) || 0, `${tipo.nome}, ${classe.nome}`)), criar("td", numero(somar(linhas.filter(l => l.tipo === tipo.valor)))));
    return tr;
  }));
  el("nota-combinacao").textContent = somaPor === "tipo" ? "Cada linha soma 100%: mostra como as licenças de um tipo se dividem entre as classes."
    : "Cada coluna soma 100%: mostra quais tipos formam cada classe.";
  for (const botao of el("alternar-soma").children) botao.setAttribute("aria-pressed", botao.dataset.por === somaPor);
}

function desenharPerfis() {
  for (const id of ["tipo", "classe"]) {
    const linhas = filtrar(LINHAS, PERFIS[id].ignora).filter(existe[id]);
    desenharTabela(id, linhas);
    desenharCartoes(id, linhas);
  }
  desenharCombinacao();
}
for (const legenda of document.querySelectorAll(".legenda-pequenos")) legenda.replaceChildren(...[[TONS.vazio, "nenhuma"], ...TONS.limites.map((limite, i) =>
  [TONS.cores[i], i + 1 < TONS.limites.length ? `${limite} a ${TONS.limites[i + 1] - 1}` : `${limite} ou mais`])].map(itemDaLegenda));
for (const botao of el("alternar-soma").children) botao.onclick = () => { somaPor = botao.dataset.por; desenharCombinacao(); };
let espera;
onresize = () => { clearTimeout(espera); espera = setTimeout(() => { desenharLugares(); desenharPerfis(); desenharEvolucao(); }, 200); };
