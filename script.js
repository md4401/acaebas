/* =========================================================
   Açaébas — interações e animações
   ========================================================= */

const WHATSAPP_NUMBER = "5511912460802";   // troque aqui se mudar o número
const PRECO = "R$ 15,00";

/* Dias de funcionamento.
   0=domingo, 1=segunda ... 6=sábado.
   MONTADO_NA_HORA: dias em que o açaí é montado na hora, na banca.
   RETIRADA: dias em que dá para passar e pegar a encomenda. */
const MONTADO_NA_HORA = [1, 5];              // segunda e sexta
const RETIRADA = [1, 2, 3, 4, 5];           // todo dia de aula

/* Banco de dados (Supabase) — onde os pedidos ficam registrados.
   Esta chave é pública de propósito: ela SÓ consegue inserir pedidos.
   Ler, alterar e apagar são bloqueados no servidor, então ninguém
   além de você (pelo painel do Supabase) enxerga a lista. */
const SUPABASE_URL = "https://uvnulnxwngihkrqbkkcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_nOoENTdjUffAGXJDHyibqg_AIOtNkB3";

const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const temMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------------------------------------------------------
   1. Títulos que se montam palavra por palavra
   --------------------------------------------------------- */
document.querySelectorAll(".texto-anima").forEach((titulo) => {
  const palavras = titulo.textContent.trim().split(/\s+/);
  titulo.textContent = "";
  palavras.forEach((palavra, i) => {
    const caixa = document.createElement("span");
    caixa.className = "palavra";
    const interna = document.createElement("span");
    interna.textContent = palavra;
    interna.style.setProperty("--atraso", `${i * 0.055}s`);
    caixa.appendChild(interna);
    titulo.appendChild(caixa);
    if (i < palavras.length - 1) titulo.appendChild(document.createTextNode(" "));
  });
});

/* ---------------------------------------------------------
   2. Revelar elementos conforme o scroll
   --------------------------------------------------------- */
const aRevelar = document.querySelectorAll(".reveal, .texto-anima, .chips, .toppings");

if ("IntersectionObserver" in window && !reduzirMovimento) {
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add("is-in");
        observador.unobserve(entrada.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

  aRevelar.forEach((el) => observador.observe(el));
} else {
  aRevelar.forEach((el) => el.classList.add("is-in"));
}

/* ---------------------------------------------------------
   3. Números que contam ao aparecer
   --------------------------------------------------------- */
function contarAte(el) {
  const alvo = parseInt(el.dataset.conta, 10);
  const prefixo = el.dataset.prefixo || "";
  const sufixo = el.dataset.sufixo || "";
  const duracao = 1400;
  const inicio = performance.now();

  function passo(agora) {
    const t = Math.min((agora - inicio) / duracao, 1);
    const suave = 1 - Math.pow(1 - t, 3);           // desacelera no fim
    el.textContent = prefixo + Math.round(alvo * suave) + sufixo;
    if (t < 1) requestAnimationFrame(passo);
  }
  requestAnimationFrame(passo);
}

const numeros = document.querySelectorAll("[data-conta]");
if ("IntersectionObserver" in window && !reduzirMovimento) {
  const obsNumeros = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        contarAte(entrada.target);
        obsNumeros.unobserve(entrada.target);
      }
    });
  }, { threshold: 0.6 });
  numeros.forEach((n) => obsNumeros.observe(n));
}

/* ---------------------------------------------------------
   3b. Texto que acende palavra por palavra conforme o scroll
   --------------------------------------------------------- */
function fatiarEmPalavras(elemento) {
  // percorre os nós de texto sem destruir <strong>, <a> etc.
  const textos = [];
  (function varrer(no) {
    no.childNodes.forEach((filho) => {
      if (filho.nodeType === Node.TEXT_NODE && filho.textContent.trim()) textos.push(filho);
      else if (filho.nodeType === Node.ELEMENT_NODE) varrer(filho);
    });
  })(elemento);

  textos.forEach((no) => {
    const pedaco = document.createDocumentFragment();
    no.textContent.split(/(\s+)/).forEach((parte) => {
      if (!parte.trim()) { pedaco.appendChild(document.createTextNode(parte)); return; }
      const s = document.createElement("span");
      s.className = "pl";
      s.textContent = parte;
      pedaco.appendChild(s);
    });
    no.parentNode.replaceChild(pedaco, no);
  });

  return Array.from(elemento.querySelectorAll(".pl"));
}

const paragrafosPintados = Array.from(document.querySelectorAll(".pinta")).map((el) => ({
  el,
  palavras: reduzirMovimento ? [] : fatiarEmPalavras(el)
}));

function pintarTextos(alturaJanela) {
  paragrafosPintados.forEach(({ el, palavras }) => {
    if (!palavras.length) return;
    const caixa = el.getBoundingClientRect();
    if (caixa.bottom < 0 || caixa.top > alturaJanela) return;
    // 0 quando o parágrafo entra pela base, 1 quando chega a 45% da tela
    const bruto = (alturaJanela * 0.9 - caixa.top) / (alturaJanela * 0.45 + caixa.height);
    const avanco = Math.max(0, Math.min(1, bruto));
    const acesas = Math.round(avanco * palavras.length);
    palavras.forEach((p, i) => p.classList.toggle("acesa", i < acesas));
  });
}

/* ---------------------------------------------------------
   4. Scroll: progresso, nav, parallax, hero saindo de cena
   --------------------------------------------------------- */
const nav = document.getElementById("nav");
const progresso = document.getElementById("scrollProgress");
const camadasParallax = Array.from(document.querySelectorAll(".parallax img"));
const heroConteudo = document.querySelector(".hero__content");
const linksMenu = Array.from(document.querySelectorAll('.nav__links a[href^="#"]'));
const secoes = linksMenu.map((a) => document.getElementById(a.getAttribute("href").slice(1)));

/* ---------------------------------------------------------
   3c. Faixa deslizante: monta larga o bastante para não abrir buraco
   --------------------------------------------------------- */
const faixaTrilhoEl = document.getElementById("faixaTrilho");
const grupoMolde = faixaTrilhoEl ? faixaTrilhoEl.querySelector(".faixa__grupo") : null;
const itensMolde = grupoMolde ? grupoMolde.innerHTML : "";

function montarFaixa() {
  if (!grupoMolde) return;

  // volta ao estado original antes de recalcular
  faixaTrilhoEl.querySelectorAll(".faixa__grupo").forEach((g, i) => { if (i > 0) g.remove(); });
  grupoMolde.innerHTML = itensMolde;

  // repete os itens até UMA metade cobrir a tela inteira
  let seguranca = 0;
  while (grupoMolde.getBoundingClientRect().width < window.innerWidth && seguranca++ < 30) {
    grupoMolde.insertAdjacentHTML("beforeend", itensMolde);
  }

  // duplica o grupo: o giro de -50% cai exatamente sobre a cópia
  faixaTrilhoEl.appendChild(grupoMolde.cloneNode(true));
}

montarFaixa();

// Refaz a conta quando a largura muda (girar o celular, redimensionar a janela).
// ResizeObserver é mais confiável que o evento resize: pega também zoom,
// barra de rolagem aparecendo e mudança de orientação.
if (faixaTrilhoEl) {
  let ultimaLargura = window.innerWidth;
  const refazer = () => {
    if (Math.abs(window.innerWidth - ultimaLargura) < 2) return;
    ultimaLargura = window.innerWidth;
    montarFaixa();
  };

  if ("ResizeObserver" in window) {
    new ResizeObserver(refazer).observe(document.documentElement);
  } else {
    let remontar;
    window.addEventListener("resize", () => {
      clearTimeout(remontar);
      remontar = setTimeout(refazer, 200);
    }, { passive: true });
  }
}

const botaoSubir = document.getElementById("subir");
const anelSubir = document.querySelector(".subir__preenche");
const faixaTrilho = document.querySelector(".faixa__trilho");
const PERIMETRO = 2 * Math.PI * 20;
if (anelSubir) {
  anelSubir.style.strokeDasharray = PERIMETRO;
  anelSubir.style.strokeDashoffset = PERIMETRO;
}

let aguardando = false;
let yAnterior = window.scrollY;

function aoRolar() {
  const y = window.scrollY;
  const alturaJanela = window.innerHeight;
  const deslocamento = y - yAnterior;

  nav.classList.toggle("is-stuck", y > 40);

  // menu some ao descer e reaparece ao subir
  if (Math.abs(deslocamento) > 6) {
    nav.classList.toggle("is-hidden", deslocamento > 0 && y > alturaJanela * 0.9);
  }

  // a faixa acelera conforme a velocidade do scroll
  if (faixaTrilho && !reduzirMovimento) {
    const velocidade = Math.min(Math.abs(deslocamento) / 26, 3.2);
    faixaTrilho.style.animationDuration = `${(26 / (1 + velocidade)).toFixed(2)}s`;
    faixaTrilho.style.animationDirection = deslocamento < 0 ? "reverse" : "normal";
  }

  yAnterior = y;

  const rolavel = document.documentElement.scrollHeight - alturaJanela;
  const avanco = rolavel > 0 ? Math.min(y / rolavel, 1) : 0;
  progresso.style.transform = `scaleX(${avanco})`;

  // anel do botão "voltar ao topo"
  if (anelSubir) anelSubir.style.strokeDashoffset = String(PERIMETRO * (1 - avanco));
  botaoSubir.classList.toggle("is-visible", y > alturaJanela * 1.2);

  pintarTextos(alturaJanela);

  if (!reduzirMovimento) {
    // hero desaparece suavemente conforme você desce
    if (heroConteudo && y < alturaJanela) {
      const p = y / alturaJanela;
      heroConteudo.style.opacity = String(Math.max(0, 1 - p * 1.5));
      heroConteudo.style.transform = `translate3d(0, ${(p * 70).toFixed(1)}px, 0)`;
    }

    // parallax das fotos
    camadasParallax.forEach((img) => {
      const caixa = img.parentElement.getBoundingClientRect();
      if (caixa.bottom < -200 || caixa.top > alturaJanela + 200) return;
      const centro = caixa.top + caixa.height / 2;
      const distancia = (centro - alturaJanela / 2) / alturaJanela;
      const deslocamento = Math.max(-40, Math.min(40, distancia * -46));
      img.style.transform = `translate3d(0, ${deslocamento.toFixed(1)}px, 0) scale(1.14)`;
    });
  }

  // marca no menu a seção em que você está
  let atual = -1;
  secoes.forEach((secao, i) => {
    if (secao && secao.getBoundingClientRect().top <= alturaJanela * 0.35) atual = i;
  });
  linksMenu.forEach((a, i) => a.classList.toggle("ativo", i === atual));

  aguardando = false;
}

window.addEventListener("scroll", () => {
  if (!aguardando) {
    aguardando = true;
    requestAnimationFrame(aoRolar);
  }
}, { passive: true });

window.addEventListener("resize", aoRolar, { passive: true });
aoRolar();

botaoSubir.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: reduzirMovimento ? "auto" : "smooth" });
});

/* ---------------------------------------------------------
   5. Botões: ondinha ao clicar + leve atração ao mouse
   --------------------------------------------------------- */
document.querySelectorAll(".btn").forEach((botao) => {
  botao.addEventListener("click", (e) => {
    if (reduzirMovimento) return;
    const caixa = botao.getBoundingClientRect();
    const tamanho = Math.max(caixa.width, caixa.height);
    const onda = document.createElement("span");
    onda.className = "onda";
    onda.style.width = onda.style.height = `${tamanho}px`;
    onda.style.left = `${e.clientX - caixa.left - tamanho / 2}px`;
    onda.style.top = `${e.clientY - caixa.top - tamanho / 2}px`;
    botao.appendChild(onda);
    setTimeout(() => onda.remove(), 700);
  });

  if (temMouse && !reduzirMovimento) {
    botao.addEventListener("mousemove", (e) => {
      const c = botao.getBoundingClientRect();
      const dx = (e.clientX - (c.left + c.width / 2)) * 0.18;
      const dy = (e.clientY - (c.top + c.height / 2)) * 0.28;
      botao.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
    botao.addEventListener("mouseleave", () => { botao.style.transform = ""; });
  }
});

/* ---------------------------------------------------------
   6. Fotos que inclinam levemente com o mouse
   --------------------------------------------------------- */
if (temMouse && !reduzirMovimento) {
  document.querySelectorAll(".inclina").forEach((figura) => {
    figura.addEventListener("mousemove", (e) => {
      const c = figura.getBoundingClientRect();
      const x = (e.clientX - c.left) / c.width - 0.5;
      const y = (e.clientY - c.top) / c.height - 0.5;
      figura.style.transform =
        `perspective(900px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) scale(1.015)`;
    });
    figura.addEventListener("mouseleave", () => { figura.style.transform = ""; });
  });

  // brilho que segue o mouse dentro do formulário
  const cartaoPedido = document.querySelector(".order");
  if (cartaoPedido) {
    cartaoPedido.addEventListener("mousemove", (e) => {
      const c = cartaoPedido.getBoundingClientRect();
      cartaoPedido.style.setProperty("--mx", `${e.clientX - c.left}px`);
      cartaoPedido.style.setProperty("--my", `${e.clientY - c.top}px`);
    });
  }
}

/* ---------------------------------------------------------
   7. Formulário de pedido
   --------------------------------------------------------- */
const form = document.getElementById("orderForm");
const inputNome = document.getElementById("nome");
const inputTurma = document.getElementById("turma");
const inputDia = document.getElementById("dia");
const inputRecado = document.getElementById("recado");
const contadorRecado = document.getElementById("contadorRecado");
const radiosIntervalo = Array.from(document.querySelectorAll('input[name="intervalo"]'));
const resumo = document.querySelector(".summary");
const resumoTexto = document.getElementById("summaryText");
const resumoMeta = document.getElementById("summaryMeta");
const checkboxes = Array.from(document.querySelectorAll('input[name="complemento"]'));

const hoje = new Date();
const hojeISO = new Date(hoje - hoje.getTimezoneOffset() * 60000).toISOString().split("T")[0];
inputDia.value = hojeISO;
inputDia.min = hojeISO;

function intervaloEscolhido() {
  const marcado = radiosIntervalo.find((r) => r.checked);
  return marcado ? Number(marcado.value) : 1;
}

function textoDoIntervalo(n) {
  return n === 2 ? "2º intervalo (10:45 às 11:00)" : "1º intervalo (8:45 às 9:00)";
}

function complementosEscolhidos() {
  return checkboxes.filter((c) => c.checked).map((c) => c.value);
}

function listar(itens) {
  if (itens.length === 0) return "";
  if (itens.length === 1) return itens[0];
  return itens.slice(0, -1).join(", ") + " e " + itens[itens.length - 1];
}

function dataPorExtenso(iso) {
  if (!iso) return "";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

const avisoDia = document.getElementById("avisoDia");

/* Lê a data sem fuso: "2026-08-17" vira 17/08 local, não o dia anterior. */
function diaDaSemana(iso) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(ano, mes - 1, dia).getDay();
}

function contarDia(iso) {
  if (!iso) return { ok: false, tipo: "fechado", texto: "Escolha um dia." };
  const d = diaDaSemana(iso);
  if (!RETIRADA.includes(d)) {
    return { ok: false, tipo: "fechado",
             texto: "Nesse dia não tem aula — escolha um dia de segunda a sexta." };
  }
  if (MONTADO_NA_HORA.includes(d)) {
    return { ok: true, tipo: "hora",
             texto: "Nesse dia você passa na banca e pega o seu — e nele o açaí é montado na hora, sai fresquinho." };
  }
  return { ok: true, tipo: "retirada",
           texto: "Nesse dia você passa na banca e pega a sua encomenda. Montado na hora só nas segundas e sextas." };
}

function mostrarAvisoDia() {
  const info = contarDia(inputDia.value);
  avisoDia.textContent = info.texto;
  avisoDia.className = `aviso-dia aviso-dia--${info.tipo}`;
  avisoDia.hidden = false;
  return info;
}

function escreverResumo() {
  const itens = complementosEscolhidos();
  resumoTexto.textContent = itens.length
    ? `Açaí de 400 ml com ${listar(itens)}`
    : "Açaí de 400 ml, puro";
  const quando = inputDia.value === hojeISO ? "hoje" : `dia ${dataPorExtenso(inputDia.value)}`;
  const info = contarDia(inputDia.value);
  const qualIntervalo = intervaloEscolhido() === 2 ? "no 2º intervalo" : "no 1º intervalo";
  resumoMeta.textContent = info.tipo === "hora"
    ? `Retirada ${quando}, ${qualIntervalo} — montado na hora`
    : `Retirada ${quando}, ${qualIntervalo} — sem fila`;
  mostrarAvisoDia();
  atualizarDock(itens.length);
}

// troca o texto com um fade curtinho
function atualizarResumo() {
  if (reduzirMovimento) { escreverResumo(); return; }
  resumo.classList.add("trocando");
  setTimeout(() => {
    escreverResumo();
    resumo.classList.remove("trocando");
  }, 180);
}

checkboxes.forEach((caixa) => {
  caixa.addEventListener("change", () => {
    const cartao = caixa.closest(".topping");
    if (caixa.checked && !reduzirMovimento) {
      cartao.classList.remove("pulou");
      void cartao.offsetWidth;            // reinicia a animação
      cartao.classList.add("pulou");
    }
    atualizarResumo();
  });
});
inputDia.addEventListener("change", atualizarResumo);
radiosIntervalo.forEach((r) => r.addEventListener("change", atualizarResumo));

inputRecado.addEventListener("input", () => {
  const usados = inputRecado.value.length;
  contadorRecado.textContent = `${usados} / 100`;
  contadorRecado.classList.toggle("no-limite", usados >= 100);
});
inputTurma.addEventListener("change", () => inputTurma.classList.remove("is-invalid"));

function marcarErro(campo) {
  campo.classList.add("is-invalid");
  campo.addEventListener("input", () => campo.classList.remove("is-invalid"), { once: true });
}

const aviso = document.getElementById("orderStatus");

function mostrarAviso(texto, tipo) {
  aviso.textContent = texto;
  aviso.className = `order__status order__status--${tipo}`;
  aviso.hidden = false;
}

/* Registra o pedido no banco. Devolve uma promessa — não usamos await antes
   de abrir o WhatsApp, senão o navegador bloqueia a aba nova por perder o
   clique do usuário. */
function registrarPedido({ nome, turma, dia, complementos, intervalo, recado }) {
  return fetch(`${SUPABASE_URL}/rest/v1/pedidos`, {
    method: "POST",
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      "Prefer": "return=minimal"
    },
    body: JSON.stringify({
      nome,
      turma: turma || null,
      dia,
      complementos,
      intervalo,
      recado: recado || null
    }),
    keepalive: true          // termina de enviar mesmo se a aba mudar
  }).then((resposta) => {
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return true;
  });
}

form.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const nome = inputNome.value.trim();
  if (!nome) { marcarErro(inputNome); inputNome.focus(); return; }
  if (!inputTurma.value) { marcarErro(inputTurma); inputTurma.focus(); return; }
  if (!inputDia.value) { marcarErro(inputDia); inputDia.focus(); return; }

  // fim de semana não tem aula: não adianta deixar encomendar
  const infoDia = mostrarAvisoDia();
  if (!infoDia.ok) { marcarErro(inputDia); inputDia.focus(); return; }

  const itens = complementosEscolhidos();
  const turma = inputTurma.value.trim();
  const dia = inputDia.value;
  const intervalo = intervaloEscolhido();
  const recado = inputRecado.value.trim().slice(0, 100);

  // 1. dispara o registro (sem esperar)
  const salvando = registrarPedido({ nome, turma, dia, complementos: itens, intervalo, recado });

  // 2. abre o WhatsApp no mesmo clique, para não ser bloqueado
  const linhas = [
    itens.length
      ? `Olá! Gostaria de encomendar um açaí com ${listar(itens)} para o dia ${dataPorExtenso(dia)}.`
      : `Olá! Gostaria de encomendar um açaí puro para o dia ${dataPorExtenso(dia)}.`,
    "",
    `Nome: ${nome} — Turma: ${turma}`,
    `Total: ${PRECO} (copo de 400 ml)`,
    contarDia(dia).tipo === "hora"
      ? `Retiro no ${textoDoIntervalo(intervalo)} — dia de açaí montado na hora.`
      : `Retiro no ${textoDoIntervalo(intervalo)}.`
  ];
  if (recado) linhas.push(`Recado: ${recado}`);

  window.open(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(linhas.join("\n"))}`,
    "_blank",
    "noopener"
  );

  // 3. conta pro cliente se o registro deu certo
  mostrarAviso("Registrando seu pedido…", "ok");
  salvando
    .then(() => mostrarAviso("Pedido registrado! Agora é só enviar a mensagem no WhatsApp. 🍇", "ok"))
    .catch(() => mostrarAviso(
      "Não consegui registrar o pedido aqui no site, mas a mensagem do WhatsApp foi aberta — envie por lá que dá no mesmo.",
      "erro"
    ));
});

/* ---------------------------------------------------------
   8. Barra fixa do celular
   --------------------------------------------------------- */
const dock = document.getElementById("dock");
const dockTitle = document.getElementById("dockTitle");
const botaoEnviar = document.getElementById("submitBtn");
const hero = document.getElementById("topo");

dock.removeAttribute("hidden");

function atualizarDock(qtd) {
  dockTitle.textContent = qtd === 0
    ? "Açaí 400 ml"
    : `Açaí + ${qtd} ${qtd === 1 ? "complemento" : "complementos"}`;
}

if ("IntersectionObserver" in window) {
  let passouHero = false;
  let botaoVisivel = false;
  const sincronizar = () => dock.classList.toggle("is-visible", passouHero && !botaoVisivel);

  new IntersectionObserver(([e]) => { passouHero = !e.isIntersecting; sincronizar(); },
    { threshold: 0 }).observe(hero);

  new IntersectionObserver(([e]) => { botaoVisivel = e.isIntersecting; sincronizar(); },
    { threshold: 0 }).observe(botaoEnviar);
}

/* ---------------------------------------------------------
   9. Foto que não carrega não deixa buraco branco
   --------------------------------------------------------- */
document.querySelectorAll("img").forEach((img) => {
  img.addEventListener("error", () => {
    (img.closest("figure, .hero__media") || img).classList.add("img-off");
  });
});

escreverResumo();
