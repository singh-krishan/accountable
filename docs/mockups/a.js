// Mockup A: Midnight sidebar shell.
function renderSidebar(active) {
  const nav = [['dashboard', 'Dashboard'], ['orgs', 'Organizations'], ['contacts', 'Contacts'], ['deals', 'Deals'], ['pipeline', 'Pipeline']];
  document.getElementById('sidebar').innerHTML = `
    <div class="brand"><span class="mark">A</span>Accountable</div>
    <nav>${nav.map(([id, n]) => `<a class="${id === active ? 'active' : ''}" href="#">${icon(id)}<span>${n}</span></a>`).join('')}</nav>
    <div class="side-foot">Sales CRM · MVP</div>`;
}
