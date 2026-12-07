(() => {
  const key = 'ordolio-services-v1';
  const sessionKey = 'ordolio-standard-account';
  const cartKey = 'ordolio-standard-cart-v1';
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
  const save = value => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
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
  const data = read();
  const formData = form => Object.fromEntries(new FormData(form).entries());
  const message = (node, text, error = false) => {
    node.textContent = text;
    node.classList.toggle('error', error);
  };
  const money = value => `${new Intl.NumberFormat('fr-FR').format(value)} FCFA`;
  const productPrice = product => product?.price !== null && product?.price !== '' && Number.isFinite(Number(product?.price)) && Number(product.price) >= 0
    ? Number(product.price)
    : null;
  const priceLabel = product => productPrice(product) === null ? 'Prix à renseigner' : money(productPrice(product));
  const saveCart = () => {
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
      return true;
    } catch {
      return false;
    }
  };
  const readCart = () => {
    try {
      const value = JSON.parse(localStorage.getItem(cartKey) || '[]');
      return Array.isArray(value)
        ? value.filter(item => item && typeof item.id === 'string').map(item => ({
          id: item.id,
          name: String(item.name || ''),
          quantity: Math.max(1, Math.min(99, Number.parseInt(item.quantity, 10) || 1))
        }))
        : [];
    } catch {
      return [];
    }
  };
  let accountId = localStorage.getItem(sessionKey) || '';
  let account = data.accounts.find(item => item.id === accountId);
  let cart = readCart();

  function seedCatalog() {
    const seeds = Array.isArray(window.YnnovixSeedProducts) ? window.YnnovixSeedProducts : [];
    let changed = false;
    seeds.forEach(seed => {
      const existing = data.products.find(product => product.id === seed.id);
      if (existing) {
        if (existing.image !== seed.image) {
          existing.image = seed.image;
          changed = true;
        }
        return;
      }
      const exists = data.products.some(product =>
        product.id === seed.id || String(product.name || '').toLocaleLowerCase('fr') === seed.name.toLocaleLowerCase('fr')
      );
      if (!exists) {
        data.products.push({ ...seed, price: null, availability: 'Disponibilité à confirmer', published: true });
        changed = true;
      }
    });
    if (!data.catalogSeeded) {
      data.catalogSeeded = true;
      changed = true;
    }
    return !changed || save(data);
  }
  const catalogAvailable = seedCatalog();

  if (account) {
    $('#client-greeting').textContent = `Bienvenue, ${account.name.split(' ')[0]}.`;
    $('#client-account-link').textContent = 'Mon compte';
    $('#client-account-link').href = 'compte-standard.html';
    $('#order-name').value = account.name;
    $('#order-contact').value = account.phone || account.email;
  }
  if (!account) {
    const banner = document.createElement('div');
    banner.className = 'client-account-prompt';
    banner.innerHTML = '<b>Un espace client vous permet de retrouver toutes vos demandes.</b><a href="compte-standard.html">Créer un compte ou me connecter <span>→</span></a>';
    document.querySelector('.client-hero')?.after(banner);
  }

  const category = $('#product-category');
  const search = $('#product-search');
  const orderForm = $('#order-form');
  orderForm.classList.add('cart-continue-form');
  orderForm.querySelectorAll('label').forEach(label => label.classList.add('cart-hidden-field'));
  orderForm.querySelectorAll('input, select').forEach(field => { field.disabled = true; });
  orderForm.querySelector('button[type="submit"]').textContent = 'Passer à la commande →';
  const cartItems = document.createElement('div');
  cartItems.className = 'cart-items';
  cartItems.setAttribute('aria-live', 'polite');
  $('#cart-summary').before(cartItems);

  function refreshCategories() {
    const selected = category.value;
    const categories = [...new Set(data.products.filter(item => item.published !== false).map(item => item.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'fr'));
    category.innerHTML = '<option value="all">Toutes catégories</option>' +
      categories.map(item => `<option value="${esc(item)}">${esc(item)}</option>`).join('');
    category.value = categories.includes(selected) ? selected : 'all';
  }

  function renderProducts() {
    const query = search.value.trim().toLocaleLowerCase('fr');
    const selected = category.value;
    const all = data.products.filter(item => item.published !== false);
    const products = all.filter(item =>
      (!query || `${item.name} ${item.category} ${item.description}`.toLocaleLowerCase('fr').includes(query)) &&
      (selected === 'all' || item.category === selected)
    );
    $('#product-grid').innerHTML = products.length
      ? products.map(item => `
        <article class="product-card reveal">
          <div class="product-photo-frame">${item.image
            ? `<img class="product-photo" src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy"/>`
            : '<span class="product-mark" aria-hidden="true">◈</span>'}</div>
          <div class="product-card-copy">
            <span class="product-category">${esc(item.category || 'Produit')}</span>
            <h3>${esc(item.name)}</h3>
            <p>${esc(item.description || item.availability || 'Informations et disponibilité à confirmer auprès de l’équipe.')}</p>
            <b class="product-price">${esc(priceLabel(item))}</b>
            <small class="product-availability">${esc(item.availability || 'Disponibilité à confirmer')}</small>
            <button type="button" data-add-product="${esc(item.id)}">Acheter · ajouter au panier</button>
          </div>
        </article>`).join('')
      : `<div class="empty-catalog"><b>${all.length ? 'Aucun produit ne correspond à votre recherche' : 'Le catalogue est en préparation'}</b><p>${all.length ? 'Essayez un autre nom ou une autre catégorie.' : 'Aucun produit ne peut être affiché. Actualisez la page ou contactez l’équipe.'}</p></div>`;
    document.querySelectorAll('[data-add-product]').forEach(button => button.addEventListener('click', () => {
      const item = data.products.find(product => product.id === button.dataset.addProduct);
      if (!item) return;
      const existing = cart.find(product => product.id === item.id);
      if (existing) existing.quantity = Math.min(99, existing.quantity + 1);
      else cart.push({ id: item.id, name: item.name, quantity: 1 });
      if (!saveCart()) {
        if (existing) existing.quantity -= 1;
        else cart = cart.filter(product => product.id !== item.id);
        message($('#order-feedback'), 'Le panier n’a pas pu être enregistré. Libérez de l’espace dans le stockage local puis réessayez.', true);
        return;
      }
      renderCart();
    }));
  }

  function getCartProduct(cartItem) {
    return data.products.find(item => item.id === cartItem.id) || cartItem;
  }

  function renderCart() {
    const items = cart.map(cartItem => ({ cartItem, product: getCartProduct(cartItem) }));
    const hasUnknownPrice = items.some(({ product }) => productPrice(product) === null);
    const total = items.reduce((sum, { cartItem, product }) => sum + (productPrice(product) ?? 0) * cartItem.quantity, 0);
    const quantity = items.reduce((sum, { cartItem }) => sum + cartItem.quantity, 0);
    $('#cart-summary').textContent = quantity
      ? `${quantity} article${quantity === 1 ? '' : 's'} · ${hasUnknownPrice ? 'prix total à confirmer' : `${money(total)} estimés`}`
      : 'Aucun produit sélectionné.';
    cartItems.innerHTML = items.length
      ? items.map(({ cartItem, product }) => `
        <div class="cart-item">
          <span class="cart-item-copy"><b>${esc(product.name)}</b><small>${esc(priceLabel(product))} · ${esc(product.category || '')}</small></span>
          <span class="cart-quantity">
            <button type="button" data-quantity-change="-1" data-cart-id="${esc(cartItem.id)}" aria-label="Retirer une unité de ${esc(product.name)}">−</button>
            <b>${cartItem.quantity}</b>
            <button type="button" data-quantity-change="1" data-cart-id="${esc(cartItem.id)}" aria-label="Ajouter une unité de ${esc(product.name)}">+</button>
          </span>
          <button type="button" class="cart-remove" data-remove-cart="${esc(cartItem.id)}" aria-label="Retirer ${esc(product.name)} du panier">Retirer</button>
        </div>`).join('')
      : '';
    cartItems.querySelectorAll('[data-quantity-change]').forEach(button => button.addEventListener('click', () => {
      const item = cart.find(product => product.id === button.dataset.cartId);
      if (!item) return;
      const previousCart = cart.map(product => ({ ...product }));
      const next = item.quantity + Number(button.dataset.quantityChange);
      if (next < 1) cart = cart.filter(product => product.id !== item.id);
      else item.quantity = Math.min(99, next);
      if (!saveCart()) {
        cart = previousCart;
        message($('#order-feedback'), 'Le panier n’a pas pu être enregistré.', true);
      }
      renderCart();
    }));
    cartItems.querySelectorAll('[data-remove-cart]').forEach(button => button.addEventListener('click', () => {
      const previousCart = cart;
      cart = cart.filter(item => item.id !== button.dataset.removeCart);
      if (!saveCart()) {
        cart = previousCart;
        message($('#order-feedback'), 'Le panier n’a pas pu être enregistré.', true);
      }
      renderCart();
    }));
    orderForm.querySelector('button[type="submit"]').disabled = !quantity;
  }

  function renderHistory() {
    const belongs = item => !account || item.accountId === account.id;
    const orders = data.orders.filter(belongs);
    const appointments = data.appointments.filter(belongs);
    $('#client-orders').innerHTML = orders.length
      ? orders.map(item => `<div class="request-row"><span><b>${esc(item.items.map(product => `${product.name} × ${product.quantity || 1}`).join(', '))}</b><small>${new Date(item.createdAt).toLocaleString('fr-FR')} · ${item.total === null ? 'Prix à confirmer' : money(item.total)} · ${esc(item.status)}</small></span></div>`).join('')
      : '<p class="empty-state">Aucune demande enregistrée.</p>';
    $('#client-appointments').innerHTML = appointments.length
      ? appointments.map(item => `<div class="request-row"><span><b>${esc(item.service)}</b><small>${esc(item.date)} · ${esc(item.status)}</small></span></div>`).join('')
      : '<p class="empty-state">Aucune demande enregistrée.</p>';
  }

  search.addEventListener('input', renderProducts);
  category.addEventListener('change', renderProducts);
  refreshCategories();
  renderProducts();
  renderCart();
  renderHistory();
  if (!catalogAvailable) message($('#order-feedback'), 'Le catalogue n’a pas pu être initialisé dans le stockage local.', true);

  orderForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!cart.length) {
      message($('#order-feedback'), 'Ajoutez d’abord un article au panier.', true);
      return;
    }
    window.location.href = 'commande.html';
  });

  const today = new Date();
  const dateInput = $('#appointment-form input[name="date"]');
  dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $('#appointment-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!account) {
      message($('#appointment-feedback'), 'Créez ou retrouvez votre compte standard pour enregistrer cette demande.', true);
      return;
    }
    const form = formData(event.currentTarget);
    data.appointments.unshift({
      id: id(), accountId: account.id, name: form.name.trim(), contact: form.contact.trim(),
      service: form.service, date: form.date, note: form.note.trim(), status: 'Reçue', createdAt: new Date().toISOString()
    });
    if (!save(data)) {
      message($('#appointment-feedback'), 'Demande non enregistrée. Vérifiez le stockage local.', true);
      return;
    }
    event.currentTarget.reset();
    message($('#appointment-feedback'), 'Demande enregistrée. L’équipe devra vous confirmer le créneau.');
    renderHistory();
  });
  $('#contact-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!account) {
      message($('#contact-feedback'), 'Créez ou retrouvez votre compte standard pour adresser cette demande.', true);
      return;
    }
    const form = formData(event.currentTarget);
    data.messages.unshift({
      id: id(), accountId: account.id, name: form.name.trim(), contact: form.contact.trim(),
      profession: form.profession, message: form.message.trim(), status: 'Reçue', createdAt: new Date().toISOString()
    });
    if (!save(data)) {
      message($('#contact-feedback'), 'Message non enregistré. Vérifiez le stockage local.', true);
      return;
    }
    event.currentTarget.reset();
    message($('#contact-feedback'), 'Votre demande est enregistrée dans cette démonstration locale.');
  });
  $('#client-logout').addEventListener('click', () => {
    localStorage.removeItem(sessionKey);
    window.location.href = 'compte-standard.html';
  });
  window.addEventListener('storage', event => {
    if (event.key === sessionKey) {
      accountId = localStorage.getItem(sessionKey) || '';
      account = data.accounts.find(item => item.id === accountId);
      if (account) {
        $('#client-greeting').textContent = `Bienvenue, ${account.name.split(' ')[0]}.`;
        $('#client-account-link').textContent = 'Mon compte';
        $('#order-name').value = account.name;
        $('#order-contact').value = account.phone || account.email;
        document.querySelector('.client-account-prompt')?.remove();
      }
      renderHistory();
      return;
    }
    if (event.key === key) {
      Object.assign(data, read());
      refreshCategories();
      renderProducts();
      renderCart();
      renderHistory();
    }
  });
})();
