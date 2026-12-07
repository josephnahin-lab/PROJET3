(() => {
  const key = 'ordolio-services-v1';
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
  const data = read();
  const money = value => `${new Intl.NumberFormat('fr-FR').format(value)} FCFA`;
  const productPrice = product => product?.price !== null && product?.price !== '' && Number.isFinite(Number(product?.price)) && Number(product.price) >= 0
    ? Number(product.price)
    : null;
  const priceLabel = product => productPrice(product) === null ? 'Prix à renseigner' : money(productPrice(product));
  const feedback = (text, error = false) => {
    const node = $('#catalog-feedback');
    node.textContent = text;
    node.classList.toggle('error', error);
  };
  async function prepareImage(file) {
    if (!file) return '';
    if (file.size > 4 * 1024 * 1024) throw new Error('Choisissez une image de moins de 4 Mo.');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Formats image acceptés : JPEG, PNG ou WebP.');
    if (!window.createImageBitmap) throw new Error('La préparation des images nécessite un navigateur récent.');
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    return canvas.toDataURL('image/jpeg', .82);
  }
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
  function createSellerSettings() {
    const form = document.createElement('form');
    form.id = 'seller-whatsapp-form';
    form.className = 'panel seller-whatsapp-form';
    form.innerHTML = `
      <div><span class="eyebrow">CONTACT VENDEUR</span><h3>WhatsApp pour les commandes</h3>
      <p>Le numéro au format international reçoit les demandes envoyées depuis le panier.</p></div>
      <label>Numéro WhatsApp<input name="phone" type="tel" required value="${esc(data.sellerWhatsapp)}" placeholder="Ex. 2376XXXXXXXX" autocomplete="tel"/></label>
      <button class="site-button" type="submit">Enregistrer le numéro <span>→</span></button>
      <p class="service-feedback" id="seller-whatsapp-feedback" role="status"></p>`;
    document.querySelector('.admin-service-layout').after(form);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const phone = new FormData(form).get('phone').trim();
      const digits = phone.replace(/\D/g, '');
      const status = $('#seller-whatsapp-feedback');
      if (digits.length < 8 || digits.length > 15) {
        status.textContent = 'Saisissez un numéro complet avec son indicatif international.';
        status.classList.add('error');
        return;
      }
      data.sellerWhatsapp = phone;
      if (!save(data)) {
        status.textContent = 'Numéro non enregistré. Vérifiez le stockage local.';
        status.classList.add('error');
        return;
      }
      status.textContent = 'Numéro WhatsApp enregistré.';
      status.classList.remove('error');
    });
  }
  function renderCatalog() {
    $('#catalog-count').textContent = String(data.products.filter(item => item.published !== false).length);
    $('#admin-catalog-list').innerHTML = data.products.length
      ? data.products.map(item => `
        <div class="catalog-admin-row">
          ${item.image ? `<img class="catalog-admin-thumb" src="${esc(item.image)}" alt=""/>` : '<span class="catalog-admin-thumb catalog-admin-thumb-empty">◈</span>'}
          <span class="catalog-admin-product"><b>${esc(item.name)}</b><small>${esc(item.category)} · ${esc(item.published === false ? 'Masqué' : 'Publié')}</small></span>
          <label class="catalog-price-editor">Prix (FCFA)<input type="number" min="0" step="1" value="${productPrice(item) ?? ''}" data-edit-price="${esc(item.id)}" aria-label="Prix de ${esc(item.name)}"/></label>
          <span class="catalog-row-actions">
            <button type="button" data-save-price="${esc(item.id)}">Enregistrer prix</button>
            <button type="button" data-toggle-product="${esc(item.id)}">${item.published === false ? 'Publier' : 'Masquer'}</button>
            <button type="button" data-delete-product="${esc(item.id)}">Retirer</button>
          </span>
        </div>`).join('')
      : '<p class="empty-state">Aucun produit. Ajoutez les informations validées par votre établissement.</p>';
    $('#admin-catalog-list').querySelectorAll('[data-save-price]').forEach(button => button.addEventListener('click', () => {
      const item = data.products.find(row => row.id === button.dataset.savePrice);
      const input = [...$('#admin-catalog-list').querySelectorAll('[data-edit-price]')]
        .find(field => field.dataset.editPrice === button.dataset.savePrice);
      if (!item || !input) return;
      const price = input.value.trim() === '' ? null : Number(input.value);
      if (price !== null && (!Number.isFinite(price) || price < 0)) {
        feedback('Saisissez un prix positif ou laissez le champ vide.', true);
        return;
      }
      item.price = price;
      if (!save(data)) {
        feedback('Prix non enregistré. Vérifiez le stockage local.', true);
        return;
      }
      feedback(price === null ? 'Prix effacé : il sera à confirmer.' : 'Prix du produit mis à jour.');
      renderCatalog();
    }));
    $('#admin-catalog-list').querySelectorAll('[data-toggle-product]').forEach(button => button.addEventListener('click', () => {
      const item = data.products.find(row => row.id === button.dataset.toggleProduct);
      if (!item) return;
      item.published = item.published === false;
      if (!save(data)) {
        feedback('Visibilité non modifiée. Vérifiez le stockage local.', true);
        return;
      }
      renderCatalog();
    }));
    $('#admin-catalog-list').querySelectorAll('[data-delete-product]').forEach(button => button.addEventListener('click', () => {
      const item = data.products.find(row => row.id === button.dataset.deleteProduct);
      if (!item || !window.confirm(`Retirer « ${item.name} » du catalogue ?`)) return;
      data.products = data.products.filter(row => row.id !== item.id);
      if (!save(data)) {
        feedback('Produit non retiré. Vérifiez le stockage local.', true);
        return;
      }
      renderCatalog();
    }));
  }
  const catalogAvailable = seedCatalog();
  createSellerSettings();
  if (!catalogAvailable) feedback('Le catalogue n’a pas pu être initialisé dans le stockage local.', true);
  $('#product-image').addEventListener('change', event => {
    const preview = $('#product-image-preview');
    if (preview.dataset.url) URL.revokeObjectURL(preview.dataset.url);
    const file = event.target.files?.[0];
    if (!file) {
      preview.classList.add('hidden');
      return;
    }
    const url = URL.createObjectURL(file);
    preview.src = url;
    preview.dataset.url = url;
    preview.classList.remove('hidden');
  });
  $('#catalog-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const image = await prepareImage(form.image);
      data.products.unshift({
        id: id(),
        name: form.name.trim(),
        category: form.category.trim(),
        price: form.price.trim() === '' ? null : Number(form.price),
        availability: form.availability.trim(),
        description: form.description.trim(),
        image,
        published: event.currentTarget.elements.published.checked,
        createdAt: new Date().toISOString()
      });
      if (!save(data)) {
        feedback('Produit non enregistré. Le stockage local est peut-être plein.', true);
        return;
      }
      event.currentTarget.reset();
      event.currentTarget.elements.published.checked = true;
      $('#product-image-preview').classList.add('hidden');
      feedback('Produit ajouté au catalogue local.');
      renderCatalog();
    } catch (error) {
      feedback(error.message || 'Image impossible à préparer.', true);
    }
  });
  function renderRequests(kind) {
    const isOrder = kind === 'order';
    const list = data[isOrder ? 'orders' : 'appointments'];
    const search = $(isOrder ? '#order-admin-search' : '#appointment-admin-search').value.trim().toLocaleLowerCase('fr');
    const status = $(isOrder ? '#order-admin-status' : '#appointment-admin-status').value;
    const container = $(isOrder ? '#admin-order-list' : '#admin-appointment-list');
    const rows = list.filter(item =>
      `${item.name} ${item.contact} ${isOrder ? item.items.map(product => product.name).join(' ') : item.service}`.toLocaleLowerCase('fr').includes(search) &&
      (status === 'all' || item.status === status)
    );
    if (!rows.length) {
      container.innerHTML = `<p class="empty-state">${list.length ? 'Aucune demande ne correspond à ces filtres.' : isOrder ? 'Aucune demande de commande.' : 'Aucune demande de rendez-vous.'}</p>`;
      return;
    }
    const options = isOrder ? ['Reçue', 'À confirmer', 'Prête', 'Remise', 'Annulée'] : ['Reçue', 'À confirmer', 'Confirmée', 'Terminée', 'Annulée'];
    container.innerHTML = rows.map(item => `
      <article class="request-row request-row-full">
        <span><b>${esc(item.name)} · ${esc(item.contact)}</b>
        <small>${isOrder
          ? `${esc(item.items.map(product => `${product.name} × ${product.quantity || 1}`).join(', '))} · ${item.total === null ? 'Prix à confirmer' : money(item.total)} · ${esc(item.fulfillment)}${item.address ? ` · ${esc(item.address)}` : ''}`
          : `${esc(item.service)} · souhaité le ${esc(item.date)}${item.note ? ` · ${esc(item.note)}` : ''}`}</small>
        <small>Reçue le ${new Date(item.createdAt).toLocaleString('fr-FR')}</small></span>
        <label class="request-status-label">Statut<select data-status-kind="${kind}" data-status-id="${esc(item.id)}">${options.map(option => `<option ${item.status === option ? 'selected' : ''}>${option}</option>`).join('')}</select></label>
      </article>`).join('');
    container.querySelectorAll('[data-status-id]').forEach(select => select.addEventListener('change', () => {
      const source = select.dataset.statusKind === 'order' ? data.orders : data.appointments;
      const item = source.find(row => row.id === select.dataset.statusId);
      if (!item) return;
      item.status = select.value;
      item.updatedAt = new Date().toISOString();
      if (!save(data)) {
        feedback('Statut non enregistré. Vérifiez le stockage local.', true);
        return;
      }
      renderRequests(select.dataset.statusKind);
    }));
  }
  $('#order-admin-search').addEventListener('input', () => renderRequests('order'));
  $('#order-admin-status').addEventListener('change', () => renderRequests('order'));
  $('#appointment-admin-search').addEventListener('input', () => renderRequests('appointment'));
  $('#appointment-admin-status').addEventListener('change', () => renderRequests('appointment'));
  function renderClients() {
    $('#admin-client-list').innerHTML = data.accounts.length
      ? data.accounts.map(account => `<div class="catalog-admin-row"><span><b>${esc(account.name)}</b><small>${esc(account.email)} · ${esc(account.phone || '')} · ${esc(account.city || '')}</small></span></div>`).join('')
      : '<p class="empty-state">Aucun compte standard.</p>';
    $('#admin-message-list').innerHTML = data.messages.length
      ? data.messages.map(item => `<div class="request-row request-row-full"><span><b>${esc(item.name)} · ${esc(item.contact)}</b><small>À l’attention de : ${esc(item.profession || 'Équipe')}</small><small>${esc(item.message)}</small><small>${new Date(item.createdAt).toLocaleString('fr-FR')}</small></span><label class="request-status-label">Statut<select data-message-id="${esc(item.id)}"><option ${item.status === 'Reçue' ? 'selected' : ''}>Reçue</option><option ${item.status === 'Traitée' ? 'selected' : ''}>Traitée</option></select></label></div>`).join('')
      : '<p class="empty-state">Aucun message reçu.</p>';
    $('#admin-message-list').querySelectorAll('[data-message-id]').forEach(select => select.addEventListener('change', () => {
      const message = data.messages.find(item => item.id === select.dataset.messageId);
      if (!message) return;
      message.status = select.value;
      if (!save(data)) {
        feedback('Message non mis à jour. Vérifiez le stockage local.', true);
        return;
      }
      renderClients();
    }));
  }
  renderCatalog();
  renderRequests('order');
  renderRequests('appointment');
  renderClients();
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    Object.assign(data, read());
    $('#seller-whatsapp-form input[name="phone"]').value = data.sellerWhatsapp;
    renderCatalog();
    renderRequests('order');
    renderRequests('appointment');
    renderClients();
  });
})();
