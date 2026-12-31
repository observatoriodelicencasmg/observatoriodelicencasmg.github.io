// Menu das páginas: com o mouse, abre ao passar por cima (no CSS); com o dedo ou o teclado, ao tocar no botão
const botaoDoMenu = document.getElementById("abrir-menu");
function abrirMenu(aberto) { botaoDoMenu.setAttribute("aria-expanded", aberto); }
botaoDoMenu.onclick = () => abrirMenu(botaoDoMenu.getAttribute("aria-expanded") === "false");
document.addEventListener("click", evento => { if (!evento.target.closest(".navegar")) abrirMenu(false); });
document.addEventListener("keydown", evento => { if (evento.key === "Escape") abrirMenu(false); });
