(() => {
  const key = 'ordolio-services-v1';
  const sessionKey = 'ordolio-standard-account';
  const emptyData = () => ({
    accounts: [],
    products: [],
    orders: [],
    appointments: [],
    messages: [],
    sellerWhatsapp: '',
    catalogSeeded: false
  });
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '{}');
      return {
        accounts: Array.isArray(value.accounts) ? value.accounts : [],
        products: Array.isArray(value.products) ? value.products : [],
        orders: Array.isArray(value.orders) ? value.orders : [],
        appointments: Array.isArray(value.appointments) ? value.appointments : [],
        messages: Array.isArray(value.messages) ? value.messages : [],
        sellerWhatsapp: typeof value.sellerWhatsapp === 'string' ? value.sellerWhatsapp : '',
        catalogSeeded: value.catalogSeeded === true
      };
    } catch {
      return emptyData();
    }
  };
  const save = data => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const id = () => window.crypto?.randomUUID?.() || `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const $ = selector => document.querySelector(selector);
  const readForm = form => Object.fromEntries(new FormData(form).entries());
  const note = (node, text, error = false) => {
    node.textContent = text;
    node.classList.toggle('error', error);
  };
  const data = read();
  const signup = $('#standard-signup');
  const select = $('#standard-account-select');
  const returnToCheckout = new URLSearchParams(window.location.search).get('retour') === 'commande.html';
  const destination = returnToCheckout ? 'commande.html' : 'espace-standard.html';
  if (!signup || !select) return;

  function renderAccounts() {
    select.innerHTML = data.accounts.length
      ? '<option value="">Sélectionnez votre profil</option>' +
        data.accounts.map(account => `<option value="${esc(account.id)}">${esc(account.name)} · ${esc(account.email)}</option>`).join('')
      : '<option value="">Aucun profil standard</option>';
  }
  renderAccounts();

  signup.addEventListener('submit', event => {
    event.preventDefault();
    const form = readForm(signup);
    const email = form.email.trim().toLocaleLowerCase('fr');
    if (data.accounts.some(account => account.email === email)) {
      note($('#signup-feedback'), 'Un profil utilise déjà cet e-mail. Retrouvez-le dans la section « Déjà inscrit ».', true);
      return;
    }
    const account = {
      id: id(),
      name: form.name.trim(),
      email,
      phone: form.phone.trim(),
      city: form.city.trim(),
      createdAt: new Date().toISOString()
    };
    data.accounts.push(account);
    if (!save(data)) {
      note($('#signup-feedback'), 'Impossible de conserver ce profil dans le navigateur. Ouvrez le site sur localhost.', true);
      return;
    }
    localStorage.setItem(sessionKey, account.id);
    window.location.href = destination;
  });
  $('#standard-login').addEventListener('submit', event => {
    event.preventDefault();
    const account = data.accounts.find(item => item.id === select.value);
    if (!account) {
      note($('#login-feedback'), 'Sélectionnez un compte standard déjà enregistré.', true);
      return;
    }
    localStorage.setItem(sessionKey, account.id);
    window.location.href = destination;
  });
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    Object.assign(data, read());
    renderAccounts();
  });
})();
