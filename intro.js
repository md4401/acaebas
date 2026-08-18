/* Roda antes da página desenhar: quem já viu a abertura nesta visita não vê de novo.
   Fica em arquivo separado (e não embutido no HTML) para o site poder usar uma
   política de segurança que proíbe script solto na página. */
try {
  if (sessionStorage.getItem("acaebas:intro")) {
    document.documentElement.classList.add("sem-intro");
  }
  sessionStorage.setItem("acaebas:intro", "1");
} catch (e) {
  /* navegação anônima pode bloquear o sessionStorage — sem problema */
}
