// O que a página inicial e a lista têm em comum: textos, filtros e dicas
const el = id => document.getElementById(id);
const numero = n => n.toLocaleString("pt-BR");
const porcento = (parte, todo) => (todo ? 100 * parte / todo : 0).toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1}) + "%";
const dataBr = iso => iso.split("-").reverse().join("/");
const plural = (n, um, varios) => `${numero(n)} ${n === 1 ? um : varios}`;
const enumerar = nomes => nomes.map((nome, i) => [i, nome]);
const porNome = (a, b) => a[1].localeCompare(b[1], "pt-BR");

function criar(tag, texto = "", classe = "") {
  const no = document.createElement(tag);
  no.textContent = texto;
  if (classe) no.className = classe;
  return no;
}

function desenho(tag, atributos, texto = "") {
  const no = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [nome, valor] of Object.entries(atributos)) no.setAttribute(nome, valor);
  no.textContent = texto;
  return no;
}

// Cada filtro: o texto de "sem filtro", as opções [valor, nome] e a regra que diz se a linha passa
const FILTROS = {
  regional: {todos: "Todas", itens: enumerar(LISTAS.regionais), passa: (l, v) => l.regional === v},
  municipio: {todos: "Todos", itens: enumerar(LISTAS.municipios).sort(porNome), passa: (l, v) => l.municipios.includes(v)},
  ano: {todos: "Todos", itens: LISTAS.anos.map(a => [a, a]).reverse(), passa: (l, v) => l.ano === v},
  classe: {todos: "Todas", itens: [1, 2, 3, 4, 5, 6].map(c => [c, c]), passa: (l, v) => l.classe === v},
  atividade: {todos: "Todas", itens: enumerar(LISTAS.atividades), passa: (l, v) => l.atividade === v},
  tipo: {todos: "Todos", itens: enumerar(LISTAS.grupos), passa: (l, v) => l.grupo === v},
};
const escolhido = id => el(id).value === "" ? null : +el(id).value;
const nomeEscolhido = id => el(id).selectedOptions[0].text;

// Monta as opções e aplica as que vieram no endereço, como em licencas.html?municipio=Uberaba&ano=2021
function montarFiltros(aoMudar) {
  const pedidos = new URLSearchParams(location.search);
  for (const [id, {todos, itens}] of Object.entries(FILTROS)) {
    el(id).append(new Option(todos, ""), ...itens.map(([valor, nome]) => new Option(nome, valor)));
    const pedido = itens.find(([, nome]) => String(nome) === pedidos.get(id));
    if (pedido) el(id).value = pedido[0];
    el(id).onchange = aoMudar;
  }
}
function limparFiltros() {
  for (const id in FILTROS) el(id).value = "";
}
// `outros`: filtros a mais ou no lugar dos escolhidos, como {municipio: "Uberaba"}
function enderecoDosFiltros(outros = {}) {
  const pedidos = new URLSearchParams({...Object.fromEntries(Object.keys(FILTROS).filter(id => escolhido(id) !== null).map(id => [id, nomeEscolhido(id)])), ...outros});
  return pedidos.size ? `?${pedidos}` : "";
}
// `menos`: cada gráfico ignora o próprio filtro, para continuar mostrando as outras opções
function filtrar(linhas, ...menos) {
  const ativos = Object.keys(FILTROS).filter(id => !menos.includes(id) && escolhido(id) !== null).map(id => [FILTROS[id].passa, escolhido(id)]);
  return linhas.filter(l => ativos.every(([passa, valor]) => passa(l, valor)));
}

function comDica(no, texto) {
  no.onmousemove = e => {
    const dica = el("dica");
    dica.textContent = texto;
    dica.style.display = "block";
    dica.style.left = Math.min(e.clientX + 12, innerWidth - dica.offsetWidth - 8) + "px";
    dica.style.top = e.clientY + 14 + "px";
  };
  no.onmouseleave = esconderDica;
}
function esconderDica() { if (el("dica")) el("dica").style.display = "none"; }
// Em tela de toque, ou quando o clique redesenha o gráfico, o navegador não avisa que o cursor saiu
document.addEventListener("pointerdown", esconderDica, true);
document.addEventListener("scroll", esconderDica, {capture: true, passive: true});
document.addEventListener("click", e => { if (!e.target.isConnected || e.target.closest("button")) esconderDica(); });
addEventListener("blur", esconderDica);
