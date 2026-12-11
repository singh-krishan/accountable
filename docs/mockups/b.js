// Mockup B: floating top bar shell.
function renderTopbar(active) {
  const nav = [['dashboard', 'Dashboard'], ['orgs', 'Organizations'], ['contacts', 'Contacts'], ['deals', 'Deals'], ['pipeline', 'Pipeline']];
  document.getElementById('topbar').innerHTML = `
    <div class="logo">Account<b>able</b></div>
    <nav class="tabs">${nav.map(([id, n]) => `<a class="${id === active ? 'active' : ''}" href="#">${n}</a>`).join('')}</nav>
    <div class="top-date mono">Mon 7 Dec 2026</div>`;
}
