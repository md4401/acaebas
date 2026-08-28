/* =========================================================
   Painel de pedidos do Açaébas
   Só quem faz login com a conta de dono enxerga alguma coisa —
   a trava está no servidor, não aqui.
   ========================================================= */

const SUPABASE_URL = "https://uvnulnxwngihkrqbkkcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_nOoENTdjUffAGXJDHyibqg_AIOtNkB3";
const GUARDA = "acaebas:sessao";

const telaLogin  = document.getElementById("telaLogin");
const telaPainel = document.getElementById("telaPainel");
const formLogin  = document.getElementById("formLogin");
const erroLogin  = document.getElementById("erroLogin");
const btEntrar   = document.getElementById("btEntrar");
const corpo      = document.getElementById("corpo");
const vazio      = document.getElementById("vazio");
const avisoPainel = document.getElementById("avisoPainel");

let sessao = null;      // { access_token, refresh_token, email }
let pedidos = [];
let ordem = { campo: "dia", crescente: true };

/* ---------------------------------------------------------
   Sessão
   --------------------------------------------------------- */

/* Onde a sessão fica guardada depende da caixa "Manter conectado":

   marcada    → localStorage:   continua valendo depois de fechar o navegador.
   desmarcada → sessionStorage: some quando a aba fecha.

   Isso importa porque o que fica guardado é o token de acesso — quem pegasse
   o token entraria sem precisar da senha. Em computador da escola ou de outra
   pessoa, desmarque: nada fica gravado no aparelho depois que você fecha. */
let cofre = null;

function acharCofre() {
  try {
    if (localStorage.getItem(GUARDA)) return localStorage;
    if (sessionStorage.getItem(GUARDA)) return sessionStorage;
  } catch { /* navegação anônima pode bloquear o armazenamento */ }
  return null;
}

function guardarSessao(dados, onde) {
  sessao = {
    access_token: dados.access_token,
    refresh_token: dados.refresh_token,
    email: dados.user?.email || sessao?.email || ""
  };
  // Ao renovar o token não vem `onde`: mantém o cofre que já estava em uso.
  cofre = onde || cofre || sessionStorage;
  try { cofre.setItem(GUARDA, JSON.stringify(sessao)); } catch { /* idem */ }
}

function esquecerSessao() {
  sessao = null;
  cofre = null;
  // limpa os dois, para não sobrar token em lugar nenhum
  try { localStorage.removeItem(GUARDA); sessionStorage.removeItem(GUARDA); } catch {}
}

async function entrar(email, senha, lembrar) {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: senha })
  });
  const dados = await r.json();
  if (!r.ok) {
    const cru = `${dados.error_code || ""} ${dados.error_description || dados.msg || ""}`.toLowerCase();
    let recado = "Não consegui entrar. Tente de novo.";
    if (cru.includes("rate") || cru.includes("many")) {
      recado = "Muitas tentativas seguidas. Espere um minuto.";
    } else if (cru.includes("invalid") || cru.includes("credentials") || cru.includes("not confirmed")) {
      /* "senha errada" e "conta não confirmada" mostram o MESMO texto de
         propósito. Textos diferentes contariam a quem estivesse tentando
         adivinhar que aquele e-mail existe de verdade. Como só existe uma
         conta dona, e ela é confirmada, não se perde nada em juntar as duas. */
      recado = "E-mail ou senha incorretos.";
    }
    throw new Error(recado);
  }
  guardarSessao(dados, lembrar ? localStorage : sessionStorage);
}

async function renovarSessao() {
  if (!sessao?.refresh_token) return false;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: sessao.refresh_token })
  });
  if (!r.ok) return false;
  guardarSessao(await r.json());
  return true;
}

/* Chama a API já com o token; se expirou, renova e tenta de novo. */
async function api(caminho, opcoes = {}, jaTentou = false) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1${caminho}`, {
    ...opcoes,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${sessao.access_token}`,
      "Content-Type": "application/json",
      ...(opcoes.headers || {})
    }
  });
  if ((r.status === 401 || r.status === 403) && !jaTentou) {
    if (await renovarSessao()) return api(caminho, opcoes, true);
    esquecerSessao();
    mostrarLogin("Sua sessão expirou. Entre de novo.");
    throw new Error("sessão expirada");
  }
  return r;
}

/* ---------------------------------------------------------
   Telas
   --------------------------------------------------------- */
function mostrarLogin(mensagem) {
  telaPainel.hidden = true;
  telaLogin.hidden = false;
  if (mensagem) { erroLogin.textContent = mensagem; erroLogin.hidden = false; }
}

function mostrarPainel() {
  telaLogin.hidden = true;
  telaPainel.hidden = false;
  document.getElementById("quemEsta").textContent = sessao.email;
}

function avisar(texto, ok = false) {
  avisoPainel.textContent = texto;
  avisoPainel.className = ok ? "aviso aviso--ok" : "aviso";
  avisoPainel.hidden = false;
  clearTimeout(avisar._t);
  avisar._t = setTimeout(() => { avisoPainel.hidden = true; }, 4000);
}

/* ---------------------------------------------------------
   Carregar e desenhar
   --------------------------------------------------------- */
async function carregar() {
  const r = await api("/pedidos?select=*&order=dia.asc");
  if (!r.ok) { avisar("Não consegui carregar os pedidos."); return false; }
  pedidos = await r.json();
  desenhar();
  return true;
}

function dataBR(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function horaBR(iso) {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function filtrados() {
  const dia = document.getElementById("fDia").value;
  const status = document.getElementById("fStatus").value;
  const busca = document.getElementById("fBusca").value.trim().toLowerCase();

  let lista = pedidos.filter((p) =>
    (!dia || p.dia === dia) &&
    (!status || p.status === status) &&
    (!busca || p.nome.toLowerCase().includes(busca))
  );

  const s = ordem.crescente ? 1 : -1;
  lista.sort((a, b) => {
    const x = a[ordem.campo] ?? "", y = b[ordem.campo] ?? "";
    return x > y ? s : x < y ? -s : 0;
  });
  return lista;
}

/* O banco guarda "entregue"; na tela e no Excel mostramos "Retirado".
   Mudar o valor gravado exigiria migrar os pedidos que já existem.
   Fica no escopo do arquivo porque a tabela E a exportação usam. */
const STATUS = [["novo","Novo"],["confirmado","Confirmado"],["entregue","Retirado"],["cancelado","Cancelado"]];
const rotuloStatus = (v) => (STATUS.find((s) => s[0] === v) || [v, v])[1];

function desenhar() {
  const lista = filtrados();

  // resumo
  const ativos = lista.filter((p) => p.status !== "cancelado");
  const entregues = lista.filter((p) => p.status === "entregue").length;
  const pendentes = ativos.length - entregues;
  const dinheiro = ativos.reduce((s, p) => s + Number(p.total || 0), 0);

  document.getElementById("mTotal").textContent = lista.length;
  document.getElementById("mPendentes").textContent = pendentes;
  document.getElementById("mEntregues").textContent = entregues;
  document.getElementById("mDinheiro").textContent =
    dinheiro.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  // linhas
  corpo.textContent = "";
  vazio.hidden = lista.length > 0;


  /* Nada aqui usa innerHTML: cada célula é criada como nó e o texto entra por
     textContent. Assim nenhum dado vindo do banco pode virar HTML, mesmo que
     um dia alguém consiga gravar "<script>" no nome. */
  const celula = (classe, texto) => {
    const td = document.createElement("td");
    if (classe) td.className = classe;
    td.textContent = texto;
    return td;
  };

  lista.forEach((p) => {
    const tr = document.createElement("tr");
    if (p.status === "cancelado") tr.className = "cancelado";

    tr.appendChild(celula("dia-cel", dataBR(p.dia)));
    tr.appendChild(celula("nome-cel", p.nome));
    tr.appendChild(celula("turma-cel", p.turma || "—"));
    tr.appendChild(celula("comp-cel", p.complementos_texto || "— puro —"));
    tr.appendChild(celula("intervalo-cel", p.intervalo === 2 ? "2º" : "1º"));
    tr.appendChild(celula("recado-cel", p.recado || "—"));

    const tdStatus = document.createElement("td");
    const sel = document.createElement("select");
    sel.className = "sel-status";
    sel.dataset.v = p.status;
    sel.dataset.id = p.id;
    STATUS.forEach(([v, rotulo]) => {
      const op = document.createElement("option");
      op.value = v;
      op.textContent = rotulo;
      sel.appendChild(op);
    });
    sel.value = p.status;
    tdStatus.appendChild(sel);
    tr.appendChild(tdStatus);

    const tdObs = document.createElement("td");
    tdObs.className = "obs-cel";
    const campo = document.createElement("input");
    campo.type = "text";
    campo.placeholder = "anotar…";
    campo.maxLength = 100;
    campo.dataset.id = p.id;
    campo.value = p.observacao || "";
    tdObs.appendChild(campo);
    tr.appendChild(tdObs);

    tr.appendChild(celula("recebido-cel", horaBR(p.criado_em)));

    const tdAcoes = document.createElement("td");
    tdAcoes.className = "acoes";
    const apagar = document.createElement("button");
    apagar.type = "button";
    apagar.className = "bt-apagar";
    apagar.dataset.id = p.id;
    apagar.title = "Apagar pedido";
    apagar.textContent = "🗑";
    tdAcoes.appendChild(apagar);
    tr.appendChild(tdAcoes);

    corpo.appendChild(tr);
  });
}

/* ---------------------------------------------------------
   Alterações
   --------------------------------------------------------- */
async function salvar(id, campos) {
  const r = await api(`/pedidos?id=eq.${id}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(campos)
  });
  if (!r.ok) { avisar("Não consegui salvar essa alteração."); return false; }
  const alvo = pedidos.find((p) => p.id === id);
  if (alvo) Object.assign(alvo, campos);
  return true;
}

corpo.addEventListener("change", async (e) => {
  const sel = e.target.closest(".sel-status");
  if (sel) {
    const id = Number(sel.dataset.id);
    sel.dataset.v = sel.value;
    if (await salvar(id, { status: sel.value })) { avisar("Status atualizado.", true); desenhar(); }
    return;
  }
  const obs = e.target.closest(".obs-cel input");
  if (obs) {
    const id = Number(obs.dataset.id);
    if (await salvar(id, { observacao: obs.value.trim() || null })) avisar("Observação salva.", true);
  }
});

corpo.addEventListener("click", async (e) => {
  const bt = e.target.closest(".bt-apagar");
  if (!bt) return;
  const id = Number(bt.dataset.id);
  const alvo = pedidos.find((p) => p.id === id);
  if (!confirm(`Apagar o pedido de ${alvo?.nome}? Isso não tem volta.`)) return;

  bt.closest("tr").classList.add("saindo");
  const r = await api(`/pedidos?id=eq.${id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
  if (!r.ok) { avisar("Não consegui apagar."); bt.closest("tr").classList.remove("saindo"); return; }
  pedidos = pedidos.filter((p) => p.id !== id);
  desenhar();
  avisar("Pedido apagado.", true);
});

/* ---------------------------------------------------------
   Filtros, ordenação e exportar
   --------------------------------------------------------- */
["fDia", "fStatus", "fBusca"].forEach((id) =>
  document.getElementById(id).addEventListener("input", desenhar));

document.getElementById("btLimpar").addEventListener("click", () => {
  document.getElementById("fDia").value = "";
  document.getElementById("fStatus").value = "";
  document.getElementById("fBusca").value = "";
  desenhar();
});

document.querySelectorAll("th.ord").forEach((th) => {
  th.addEventListener("click", () => {
    const campo = th.dataset.ord;
    ordem = { campo, crescente: ordem.campo === campo ? !ordem.crescente : true };
    document.querySelectorAll("th.ord").forEach((o) => o.classList.remove("asc", "desc"));
    th.classList.add(ordem.crescente ? "asc" : "desc");
    desenhar();
  });
});

document.getElementById("btCsv").addEventListener("click", () => {
  const lista = filtrados();
  if (!lista.length) { avisar("Não há nada para exportar com esses filtros."); return; }

  const cabecalho = ["Dia", "Nome", "Turma", "Complementos", "Retira", "Recado do cliente", "Status", "Sua anotação", "Total", "Recebido em"];

  /* Um nome como  =cmd|'/c calc'!A1  vira FÓRMULA quando o Excel abre o arquivo.
     Como qualquer aluno escolhe o próprio nome no site, isso seria um jeito de
     executar comando no seu computador. O apóstrofo na frente neutraliza:
     o Excel passa a tratar a célula como texto puro. */
  const semFormula = (v) => {
    const t = String(v ?? "");
    return /^[=+\-@\t\r\n|]/.test(t) ? "'" + t : t;
  };
  const escapar = (v) => `"${semFormula(v).replace(/"/g, '""')}"`;
  const linhas = lista.map((p) => [
    dataBR(p.dia), p.nome, p.turma || "", p.complementos_texto || "",
    p.intervalo === 2 ? "2º intervalo" : "1º intervalo", p.recado || "",
    rotuloStatus(p.status), p.observacao || "", Number(p.total).toFixed(2).replace(".", ","), horaBR(p.criado_em)
  ].map(escapar).join(";"));

  // ponto-e-vírgula + BOM = abre certinho no Excel em português
  const csv = "﻿" + [cabecalho.map(escapar).join(";"), ...linhas].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `pedidos-acaebas-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("btImprimir").addEventListener("click", () => window.print());
document.getElementById("btAtualizar").addEventListener("click", carregar);
document.getElementById("btSair").addEventListener("click", () => {
  esquecerSessao();
  location.reload();
});

/* ---------------------------------------------------------
   Entrada
   --------------------------------------------------------- */
formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  erroLogin.hidden = true;
  btEntrar.disabled = true;
  btEntrar.textContent = "Entrando…";
  try {
    await entrar(document.getElementById("email").value.trim(),
                 document.getElementById("senha").value,
                 document.getElementById("lembrar").checked);
    mostrarPainel();
    await carregar();
  } catch (erro) {
    erroLogin.textContent = erro.message;
    erroLogin.hidden = false;
  } finally {
    btEntrar.disabled = false;
    btEntrar.textContent = "Entrar";
  }
});

(async function iniciar() {
  cofre = acharCofre();
  const salva = cofre && cofre.getItem(GUARDA);
  if (!salva) return;

  /* A ordem aqui é de propósito: carrega PRIMEIRO, mostra o painel DEPOIS.
     Antes era o contrário, e quem escrevesse qualquer coisa no armazenamento
     do navegador via a moldura do painel aparecer (vazia, mas aparecia).
     Agora quem decide se a tela abre é o servidor, não o que está guardado. */
  try {
    sessao = JSON.parse(salva);
    if (!sessao || !sessao.access_token) throw new Error("sessão inválida");
    if (!await carregar()) throw new Error("token recusado");
    mostrarPainel();
  } catch {
    esquecerSessao();
    mostrarLogin();
  }
})();

// recarrega sozinho a cada 60s, para novos pedidos aparecerem
setInterval(() => { if (sessao && !telaPainel.hidden) carregar(); }, 60000);
