// Página Sobre: põe nos lugares marcados os números que vêm de dados/sobre.js
for (const lugar of document.querySelectorAll("[data-campo]")) lugar.textContent = SOBRE.campos[lugar.dataset.campo];
for (const tabela of document.querySelectorAll("[data-linhas]")) tabela.replaceChildren(...SOBRE.linhas[tabela.dataset.linhas].map(linha => {
  const tr = document.createElement("tr");
  tr.append(...linha.map(casa => { const td = document.createElement("td"); td.textContent = casa; return td; }));
  return tr;
}));
