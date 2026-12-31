// Fim da página inicial: um gráfico de linhas para cada tipo de atividade, com uma linha para cada classe
const classesVisiveis = new Set([1, 2, 3, 4, 5, 6]);
const MARGEM = {cima: 12, direita: 34, baixo: 24, esquerda: 44}, ALTURA = 250;

// Intervalo redondo entre as linhas de grade: 1, 2, 5, 10, 20, 50...
function intervalo(maximo) {
  const dezena = 10 ** Math.floor(Math.log10(Math.max(1, maximo / 4)));
  return [1, 2, 5, 10].map(n => n * dezena).find(n => n >= maximo / 4);
}
function desenharLinhas(svg, nome, valores) {  // valores: {classe: [licenças em cada ano]}
  const largura = svg.clientWidth, anos = LISTAS.anos, classes = Object.keys(valores).map(Number);
  const maior = Math.max(1, ...Object.values(valores).flat()), passo = intervalo(maior), teto = Math.ceil(maior / passo) * passo;
  const x = i => MARGEM.esquerda + i * (largura - MARGEM.esquerda - MARGEM.direita) / (anos.length - 1);
  const y = n => ALTURA - MARGEM.baixo - n * (ALTURA - MARGEM.cima - MARGEM.baixo) / teto;
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${largura} ${ALTURA}`);
  for (let n = 0; n <= teto; n += passo) svg.append(desenho("line", {x1: MARGEM.esquerda, x2: largura - MARGEM.direita, y1: y(n), y2: y(n), class: "grade"}),
    desenho("text", {x: MARGEM.esquerda - 7, y: y(n) + 4, "text-anchor": "end"}, numero(n)));
  anos.forEach((ano, i) => svg.append(desenho("text", {x: x(i), y: ALTURA - 6, "text-anchor": "middle"}, (largura < 420 ? String(ano % 100) : ano) + (i === anos.length - 1 ? "*" : ""))));
  const guia = svg.appendChild(desenho("line", {y1: MARGEM.cima, y2: ALTURA - MARGEM.baixo, class: "guia", visibility: "hidden"}));
  for (const c of classes) svg.append(desenho("polyline", {points: valores[c].map((n, i) => `${x(i)},${y(n)}`).join(" "), stroke: PALETA[c - 1]}),
    ...valores[c].map((n, i) => desenho("circle", {cx: x(i), cy: y(n), r: 2.5, fill: PALETA[c - 1]})));

  // o número da classe no fim de cada linha; os que ficariam juntos são afastados de baixo para cima
  let livre = ALTURA - MARGEM.baixo + 4;
  for (const c of classes.toSorted((a, b) => valores[a].at(-1) - valores[b].at(-1) || b - a)) {
    const altura = Math.min(y(valores[c].at(-1)), livre), lado = largura - MARGEM.direita + 12;
    svg.append(desenho("circle", {cx: lado, cy: altura, r: 4, fill: PALETA[c - 1]}), desenho("text", {x: lado + 8, y: altura + 4, class: "forte"}, c));
    livre = altura - 13;
  }
  const faixa = x(1) - x(0);
  anos.forEach((ano, i) => {
    const area = svg.appendChild(desenho("rect", {x: x(i) - faixa / 2, y: 0, width: faixa, height: ALTURA, fill: "transparent"}));
    comDica(area, [`${nome}, ${ano}`, ...classes.map(c => `Classe ${c}: ${licencas(valores[c][i])}`)].join("\n"));
    area.onmouseenter = () => { guia.setAttribute("x1", x(i)); guia.setAttribute("x2", x(i)); guia.setAttribute("visibility", "visible"); };
    const sair = area.onmouseleave;
    area.onmouseleave = () => { sair(); guia.setAttribute("visibility", "hidden"); };
  });
}
function tabelaDosNumeros(valores) {
  const detalhes = criar("details"), rolagem = criar("div", "", "rolagem"), tabela = criar("table"), classes = Object.keys(valores);
  const linha = (titulo, celulas, tag) => { const tr = criar("tr"); tr.append(criar("th", titulo), ...celulas.map(v => criar(tag, v))); return tr; };
  tabela.append(linha("Ano", classes.map(c => `Classe ${c}`), "th"), ...LISTAS.anos.map((ano, i) => linha(ano, classes.map(c => numero(valores[c][i])), "td")));
  rolagem.append(tabela);
  detalhes.append(criar("summary", "Ver os números"), rolagem);
  return detalhes;
}
function desenharEvolucao() {
  const linhas = filtrar(LINHAS, "atividade", "classe", "ano").filter(l => existe.tipo(l) && existe.classe(l)), total = contar(linhas, l => `${l.tipo} ${l.classe} ${l.ano}`);
  const abertos = [...el("evolucao").children].map(cartao => cartao.querySelector("details")?.open);
  const graficos = PERFIS.tipo.itens.map((tipo, i) => {
    const valores = Object.fromEntries([...classesVisiveis].sort().map(c => [c, LISTAS.anos.map(ano => total.get(`${tipo.valor} ${c} ${ano}`) || 0)]));
    const cartao = criar("section"), svg = desenho("svg", {class: "linhas", role: "img", "aria-label": `${tipo.nome}: licenças concedidas por ano em cada classe`});
    const vazio = !Object.values(valores).flat().some(Boolean);
    cartao.append(criar("h3", tipo.nome));
    if (vazio) cartao.append(criar("p", "Nenhuma licença com esses filtros", "nota"));
    else {
      const numeros = tabelaDosNumeros(valores);
      numeros.open = abertos[i] || false;
      cartao.append(svg, numeros);
    }
    return {cartao, svg, nome: tipo.nome, valores, vazio};
  });
  el("evolucao").replaceChildren(...graficos.map(g => g.cartao));
  for (const g of graficos) if (!g.vazio) desenharLinhas(g.svg, g.nome, g.valores);
}
el("escolher-classes").replaceChildren(...PERFIS.classe.itens.map(({valor, nome}) => {
  const botao = criar("button"), cor = criar("i");
  botao.type = "button";
  cor.style.background = PALETA[valor - 1];
  botao.append(cor, nome);
  botao.setAttribute("aria-pressed", true);
  botao.onclick = () => {
    if (classesVisiveis.has(valor) && classesVisiveis.size > 1) classesVisiveis.delete(valor);
    else classesVisiveis.add(valor);
    botao.setAttribute("aria-pressed", classesVisiveis.has(valor));
    desenharEvolucao();
  };
  return botao;
}));
atualizar();  // a primeira vez, com tudo carregado
