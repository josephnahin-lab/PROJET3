(() => {
  const key = 'ordolio-services-v1';
  const sessionKey = 'ordolio-standard-account';
  const cartKey = 'ordolio-standard-cart-v1';
  const emptyData = () => ({ accounts: [], products: [], orders: [], appointments: [], messages: [], sellerWhatsapp: '', catalogSeeded: false });
  const readData = () => {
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
  const saveData = value => {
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
  const money = value => `${new Intl.NumberFormat('fr-FR').format(value)} FCFA`;
  const productPrice = product => product?.price !== null && product?.price !== '' && Number.isFinite(Number(product?.price)) && Number(product.price) >= 0
    ? Number(product.price)
    : null;
  const data = readData();
  const accountId = localStorage.getItem(sessionKey) || '';
  const account = data.accounts.find(item => item.id === accountId);
  let cart = [];
  try {
    const storedCart = JSON.parse(localStorage.getItem(cartKey) || '[]');
    cart = Array.isArray(storedCart)
      ? storedCart.filter(item => item && typeof item.id === 'string').map(item => ({
        id: item.id,
        name: String(item.name || ''),
        quantity: Math.max(1, Math.min(99, Number.parseInt(item.quantity, 10) || 1))
      }))
      : [];
  } catch {
    cart = [];
  }
  const persistCart = () => {
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
      return true;
    } catch {
      return false;
    }
  };
  const productFor = item => data.products.find(product => product.id === item.id) || item;
  const status = (text, error = false) => {
    $('#checkout-feedback').textContent = text;
    $('#checkout-feedback').classList.toggle('error', error);
  };
  if (account) {
    $('#checkout-name').value = account.name || '';
    $('#checkout-phone').value = account.phone || '';
    $('#checkout-account-note').textContent = 'Vous êtes connecté(e) à votre compte standard.';
  } else {
    $('#checkout-account-note').innerHTML = 'Connectez-vous à votre compte standard pour enregistrer votre demande. <a href="compte-standard.html?retour=commande.html#connexion">Créer un compte ou me connecter</a>';
    $('#checkout-submit').disabled = true;
  }
  $('#checkout-fulfillment').addEventListener('change', event => {
    const delivery = event.target.value === 'Livraison';
    $('#delivery-address-field').classList.toggle('hidden', !delivery);
    $('#checkout-address').required = delivery;
  });
  function renderCart() {
    const rows = cart.map(item => ({ item, product: productFor(item) }));
    const totalKnown = rows.every(({ product }) => productPrice(product) !== null);
    const total = rows.reduce((sum, { item, product }) => sum + (productPrice(product) ?? 0) * item.quantity, 0);
    $('#checkout-cart-items').innerHTML = rows.length
      ? rows.map(({ item, product }) => `
        <div class="checkout-cart-row">
          ${product.image ? `<img src="${esc(product.image)}" alt="" loading="lazy"/>` : '<span class="checkout-cart-placeholder">◈</span>'}
          <span><b>${esc(product.name)}</b><small>${productPrice(product) === null ? 'Prix à confirmer' : money(productPrice(product))} · Quantité : ${item.quantity}</small></span>
          <button type="button" class="cart-remove" data-checkout-remove="${esc(item.id)}" aria-label="Retirer ${esc(product.name)} du panier">Retirer</button>
        </div>`).join('')
      : '<p class="empty-state">Votre panier est vide. <a href="espace-standard.html#medicaments">Retourner au catalogue</a></p>';
    $('#checkout-total').textContent = rows.length
      ? totalKnown ? `Total estimé : ${money(total)}` : 'Total : prix à confirmer avec le vendeur'
      : '';
    $('#checkout-submit').disabled = !rows.length || !account;
    $('#checkout-cart-items').querySelectorAll('[data-checkout-remove]').forEach(button => button.addEventListener('click', () => {
      const previousCart = cart;
      cart = cart.filter(item => item.id !== button.dataset.checkoutRemove);
      if (!persistCart()) {
        cart = previousCart;
        status('Impossible de mettre à jour le panier. Vérifiez le stockage local.', true);
        return;
      }
      renderCart();
    }));
  }
  renderCart();
  $('#checkout-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!account) {
      status('Connectez-vous à votre compte standard avant de continuer.', true);
      return;
    }
    if (!cart.length) {
      status('Votre panier est vide. Retournez au catalogue pour choisir un produit.', true);
      return;
    }
    const whatsapp = data.sellerWhatsapp.replace(/\D/g, '');
    if (whatsapp.length < 8 || whatsapp.length > 15) {
      status('Le numéro WhatsApp du vendeur n’est pas encore configuré. Contactez l’équipe ou réessayez plus tard.', true);
      return;
    }
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    const items = cart.map(cartItem => {
      const product = productFor(cartItem);
      return {
        id: cartItem.id,
        name: product.name,
        price: productPrice(product),
        quantity: cartItem.quantity
      };
    });
    const totalKnown = items.every(item => item.price !== null);
    const total = totalKnown ? items.reduce((sum, item) => sum + item.price * item.quantity, 0) : null;
    const order = {
      id: id(),
      accountId: account.id,
      name: form.name.trim(),
      contact: form.contact.trim(),
      fulfillment: form.fulfillment,
      address: form.fulfillment === 'Livraison' ? form.address.trim() : '',
      items,
      total,
      status: 'Reçue',
      createdAt: new Date().toISOString()
    };
    data.orders.unshift(order);
    const savedCart = localStorage.getItem(cartKey);
    try {
      localStorage.removeItem(cartKey);
    } catch {
      data.orders.shift();
      status('Impossible de vider le panier. Vérifiez le stockage local avant de réessayer.', true);
      return;
    }
    if (!saveData(data)) {
      if (savedCart !== null) {
        try {
          localStorage.setItem(cartKey, savedCart);
        } catch {
          status('La demande n’a pas pu être enregistrée et le panier n’a pas pu être restauré.', true);
          return;
        }
      }
      data.orders.shift();
      status('La demande n’a pas été enregistrée. Vérifiez le stockage local puis réessayez.', true);
      return;
    }
    const lines = [
      'Bonjour, je souhaite commander :',
      ...items.map(item => `- ${item.name} × ${item.quantity}${item.price === null ? ' (prix à confirmer)' : ` — ${money(item.price * item.quantity)}`}`),
      total === null ? 'Total : à confirmer' : `Total estimé : ${money(total)}`,
      `Mode : ${form.fulfillment}`,
      ...(form.fulfillment === 'Livraison' ? [`Adresse : ${form.address.trim()}`] : []),
      `Nom : ${form.name.trim()}`,
      `Téléphone : ${form.contact.trim()}`,
      'Merci de confirmer la disponibilité, le prix final et le délai. Cette demande ne vaut pas confirmation de commande.'
    ];
    const whatsappUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
    cart = [];
    window.location.href = whatsappUrl;
  });
})();
