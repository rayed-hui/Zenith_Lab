(() => {
  const CART_KEY = 'zenith_store_cart_v1';
  const USD_TO_BDT = 112;
  const PAYMENT_METHODS = ['Card', 'PayPal', 'bKash', 'Nagad', 'Binance Pay', 'Stripe'];

  const currencyUSD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const currencyBDT = new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 0 });

  /* ── Storage crash protection ── */
  let _cartMem = null;
  function safeRead(key) {
    try { return sessionStorage.getItem(key); }
    catch { return _cartMem; }
  }
  function safeWrite(key, value) {
    try { sessionStorage.setItem(key, value); }
    catch { _cartMem = value; }
  }

  function readCart() {
    try {
      const parsed = JSON.parse(safeRead(CART_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveCart(cart) {
    safeWrite(CART_KEY, JSON.stringify(cart));
  }

  function findProductData(button) {
    const card = button.closest('[data-product-id]');
    if (!card) return null;

    return {
      id: card.dataset.productId,
      name: card.dataset.productName,
      price: Number(card.dataset.productPrice || 0),
      category: card.dataset.productCategory || 'Asset'
    };
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isPublishedAsset(asset) {
    if (typeof asset.published === 'boolean') return asset.published;
    if (typeof asset.status === 'string') return asset.status.toLowerCase() === 'published';
    return true;
  }

  function normalizePrice(asset) {
    const price = Number(asset.priceUSD || asset.price_usd || asset.price || 0);
    return Number.isFinite(price) ? price : 0;
  }

  function assetImage(asset, fallback) {
    return asset.imageUrl || asset.image_url || fallback;
  }

  function renderStandardStoreAssets(container, assets) {
    container.innerHTML = assets.map((asset) => {
      const price = normalizePrice(asset);
      return `
        <article class="product-card group bg-light rounded-2xl border border-[rgba(255,255,255,0.07)] overflow-hidden hover:shadow-xl transition-all hover:border-primary/30" data-product-id="${escapeHtml(asset.id)}" data-product-name="${escapeHtml(asset.name || 'Asset')}" data-product-price="${price}" data-product-category="${escapeHtml(asset.category || 'Asset')}">
          <div class="relative h-56 bg-light overflow-hidden">
            <img src="${escapeHtml(assetImage(asset, 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80'))}" alt="${escapeHtml(asset.name || 'Asset')}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
            <div class="absolute top-4 right-4 bg-primary text-[#f0f0ee] font-black px-3 py-1 rounded-full shadow-lg">$${price}</div>
          </div>
          <div class="p-6">
            <h3 class="font-syne font-bold text-xl mb-1 text-[#f0f0ee] group-hover:text-primary transition-colors">${escapeHtml(asset.name || 'Untitled Asset')}</h3>
            <p class="text-sm text-[#555558] mb-6">${escapeHtml(asset.description || 'Premium digital asset pack.')}</p>
            <button class="add-to-cart w-full py-3 bg-light text-[#f0f0ee] font-bold border border-[rgba(255,255,255,0.07)] rounded-xl group-hover:bg-primary group-hover:text-[#f0f0ee] group-hover:border-primary transition-all flex justify-center items-center gap-2">
              Add to Cart <i class="fa-solid fa-cart-plus"></i>
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderPremiumStoreAssets(container, assets) {
    container.innerHTML = assets.map((asset, idx) => {
      const price = normalizePrice(asset);
      const glowFrom = idx % 2 === 0 ? 'from-primary to-secondary' : 'from-secondary to-accent';
      return `
        <div class="group relative" data-product-id="${escapeHtml(asset.id)}" data-product-name="${escapeHtml(asset.name || 'Asset')}" data-product-price="${price}" data-product-category="${escapeHtml(asset.category || 'Asset')}">
          <div class="absolute -inset-1 bg-gradient-to-r ${glowFrom} rounded-3xl blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
          <div class="relative bg-[#0F0F16] border border-[rgba(255,255,255,0.07)] rounded-3xl p-8 h-full flex flex-col justify-between overflow-hidden">
            <div class="relative h-80 bg-dark/50 rounded-2xl mb-8 overflow-hidden">
              <img src="${escapeHtml(assetImage(asset, 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80'))}" alt="${escapeHtml(asset.name || 'Asset')}" class="w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-100 transition-all duration-700">
            </div>
            <div>
              <div class="flex justify-between items-start mb-4 gap-4">
                <div>
                  <h3 class="text-3xl font-syne font-bold mb-2">${escapeHtml(asset.name || 'Untitled Asset')}</h3>
                  <p class="text-[#555558] font-space mb-4 max-w-md">${escapeHtml(asset.description || 'Exclusive premium vault asset.')}</p>
                </div>
                <div class="text-right shrink-0">
                  <p class="text-3xl font-black text-[#f0f0ee]">$${price}</p>
                </div>
              </div>
              <button class="add-to-cart btn-primary w-full py-4 rounded-xl font-bold uppercase tracking-widest text-sm">Add to Cart</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  async function renderCatalogFromSupabase() {
    const grid = document.querySelector('.data-stagger');
    if (!grid || !window.ZenithSupabase) return;

    const assets = await window.ZenithSupabase.getRows('assets', {
      fallbackCollection: 'storeAssets',
      orderBy: 'createdAt',
      ascending: false
    });
    const publishedAssets = assets.filter(isPublishedAsset);
    if (!publishedAssets.length) return;

    const isPremium = document.body.classList.contains('bg-dark') && !!document.getElementById('premium-assets');
    if (isPremium) {
      renderPremiumStoreAssets(grid, publishedAssets);
      return;
    }

    renderStandardStoreAssets(grid, publishedAssets);
  }

  function usdToBdt(value) {
    return value * USD_TO_BDT;
  }

  function subtotal(cart) {
    return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function cartCount(cart) {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await renderCatalogFromSupabase();

    const cartToggle = document.getElementById('cart-toggle');
    const sideCart = document.getElementById('side-cart');
    const closeCart = document.getElementById('close-cart');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartBadge = document.getElementById('cart-badge');
    const cartItems = document.getElementById('cart-items');
    const totalUsd = document.getElementById('cart-total-usd');
    const totalBdt = document.getElementById('cart-total-bdt');
    const checkoutButton = document.getElementById('checkout-trigger');

    const checkoutModal = document.getElementById('checkout-modal');
    const checkoutClose = document.getElementById('checkout-close');
    const checkoutBack = document.getElementById('checkout-back');
    const checkoutNext = document.getElementById('checkout-next');
    const checkoutFinish = document.getElementById('checkout-finish');
    const checkoutRestart = document.getElementById('checkout-restart');

    const stepSummary = document.getElementById('checkout-step-summary');
    const stepMethod = document.getElementById('checkout-step-method');
    const stepDetails = document.getElementById('checkout-step-details');
    const stepDone = document.getElementById('checkout-step-done');
    const stepDots = Array.from(document.querySelectorAll('[data-step-dot]'));

    const paymentGrid = document.getElementById('payment-method-grid');
    const paymentFields = document.getElementById('payment-fields');
    const summaryPanel = document.getElementById('checkout-summary-items');
    const summaryTotals = document.getElementById('checkout-summary-totals');
    const orderIdEl = document.getElementById('order-id');

    if (!cartToggle || !sideCart || !closeCart || !cartOverlay || !cartBadge || !cartItems || !totalUsd || !totalBdt || !checkoutButton ||
      !checkoutModal || !checkoutClose || !checkoutBack || !checkoutNext || !checkoutFinish || !checkoutRestart ||
      !stepSummary || !stepMethod || !stepDetails || !stepDone || !paymentGrid || !paymentFields || !summaryPanel || !summaryTotals || !orderIdEl) {
      return;
    }

    let cart = readCart();
    let currentStep = 1;
    let selectedMethod = 'Card';

    function openCartPanel() {
      sideCart.classList.remove('translate-x-full');
      cartOverlay.classList.remove('opacity-0', 'pointer-events-none');
      document.body.style.overflow = 'hidden';
    }

    function closeCartPanel() {
      sideCart.classList.add('translate-x-full');
      cartOverlay.classList.add('opacity-0', 'pointer-events-none');
      document.body.style.overflow = '';
    }

    function syncBadge() {
      const count = cartCount(cart);
      cartBadge.textContent = String(count);
      cartBadge.classList.toggle('hidden', count === 0);

      // Also update any navbar cart badges elsewhere on the page
      document.querySelectorAll('[data-cart-count]').forEach(el => {
        el.textContent = String(count);
        el.style.display = count > 0 ? 'flex' : 'none';
      });
    }

    function renderCartItems() {
      syncBadge();
      const sum = subtotal(cart);
      totalUsd.textContent = currencyUSD.format(sum);
      totalBdt.textContent = currencyBDT.format(usdToBdt(sum));

      checkoutButton.disabled = cart.length === 0;
      checkoutButton.classList.toggle('opacity-50', cart.length === 0);
      checkoutButton.classList.toggle('cursor-not-allowed', cart.length === 0);

      if (!cart.length) {
        cartItems.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-[#555558] text-center py-14">
            <i class="fa-solid fa-basket-shopping text-5xl mb-4 opacity-40"></i>
            <p class="font-semibold">Your cart is empty.</p>
            <p class="text-xs mt-2">Add premium assets to continue.</p>
          </div>
        `;
        return;
      }

      cartItems.innerHTML = cart.map((item) => `
        <div class="border border-[rgba(255,255,255,0.07)] rounded-xl p-4 bg-light">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-bold text-sm text-[#f0f0ee]">${item.name}</p>
              <p class="text-[11px] text-[#555558] uppercase tracking-widest mt-1">${item.category}</p>
            </div>
            <button class="text-[#555558] hover:text-red-500 transition-colors" data-action="remove" data-id="${item.id}" aria-label="Remove item">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div class="flex justify-between items-center mt-4">
            <div class="inline-flex items-center bg-light rounded-full p-1 gap-1">
              <button class="w-7 h-7 rounded-full bg-light text-[#8a8a8a] hover:bg-elevated transition-colors" data-action="dec" data-id="${item.id}">-</button>
              <span class="w-8 text-center text-sm font-bold">${item.qty}</span>
              <button class="w-7 h-7 rounded-full bg-light text-[#8a8a8a] hover:bg-elevated transition-colors" data-action="inc" data-id="${item.id}">+</button>
            </div>
            <div class="text-right">
              <p class="text-sm font-bold text-[#f0f0ee]">${currencyUSD.format(item.price * item.qty)}</p>
              <p class="text-[11px] text-[#555558]">${currencyBDT.format(usdToBdt(item.price * item.qty))}</p>
            </div>
          </div>
        </div>
      `).join('');
    }

    function upsertProduct(product) {
      const existing = cart.find((item) => item.id === product.id);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({ ...product, qty: 1 });
      }
      saveCart(cart);
      renderCartItems();
    }

    function changeQty(id, delta) {
      cart = cart.map((item) => {
        if (item.id !== id) return item;
        return { ...item, qty: Math.max(1, item.qty + delta) };
      });
      saveCart(cart);
      renderCartItems();
    }

    function removeItem(id) {
      cart = cart.filter((item) => item.id !== id);
      saveCart(cart);
      renderCartItems();
    }

    function renderPaymentMethods() {
      paymentGrid.innerHTML = PAYMENT_METHODS.map((method) => `
        <button class="payment-method-card border rounded-xl p-4 text-left transition-all ${selectedMethod === method ? 'border-primary bg-primary/5 shadow-sm' : 'border-[rgba(255,255,255,0.07)] hover:border-primary/40'}" data-method="${method}">
          <p class="font-bold text-sm text-[#f0f0ee]">${method}</p>
          <p class="text-xs text-[#555558] mt-1">${method === 'Card' ? 'Visa / Mastercard' : `Pay securely via ${method}`}</p>
        </button>
      `).join('');
    }

    function paymentFieldsTemplate(method) {
      if (method === 'Card') {
        return `
          <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">Card Number</label>
          <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark mb-4" placeholder="4242 4242 4242 4242" />
          <div class="grid grid-cols-2 gap-4">
            <div><label class="block text-sm font-semibold text-[#8a8a8a] mb-2">Expiry</label><input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark" placeholder="MM/YY" /></div>
            <div><label class="block text-sm font-semibold text-[#8a8a8a] mb-2">CVV</label><input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark" placeholder="123" /></div>
          </div>
          <p class="text-[11px] text-[#555558] mt-3">Card tokenization API key integration would be wired here.</p>`;
      }
      if (method === 'PayPal') {
        return `
          <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">PayPal Email</label>
          <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark" placeholder="you@paypal.com" />
          <p class="text-[11px] text-[#555558] mt-3">PayPal client ID and redirect callback would be integrated here.</p>`;
      }
      if (method === 'bKash' || method === 'Nagad') {
        return `
          <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">${method} Number</label>
          <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark mb-4" placeholder="01XXXXXXXXX" />
          <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">Transaction Ref (Optional)</label>
          <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark" placeholder="TXN12345" />
          <p class="text-[11px] text-[#555558] mt-3">${method} merchant credentials and verification endpoint would be added here.</p>`;
      }
      if (method === 'Binance Pay') {
        return `
          <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">Binance Pay ID</label>
          <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark mb-4" placeholder="Pay ID" />
          <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">Wallet Email</label>
          <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark" placeholder="wallet@email.com" />
          <p class="text-[11px] text-[#555558] mt-3">Binance checkout QR and webhook validation would be connected here.</p>`;
      }
      return `
        <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">Billing Email</label>
        <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark mb-4" placeholder="billing@company.com" />
        <label class="block text-sm font-semibold text-[#8a8a8a] mb-2">Name on Account</label>
        <input class="w-full rounded-lg border-[rgba(255,255,255,0.07)] bg-dark" placeholder="John Doe" />
        <p class="text-[11px] text-[#555558] mt-3">Stripe publishable key and payment intent client secret would be configured here.</p>`;
    }

    function renderPaymentFields() {
      paymentFields.innerHTML = paymentFieldsTemplate(selectedMethod);
    }

    function renderCheckoutSummary() {
      const sum = subtotal(cart);
      summaryPanel.innerHTML = cart.map((item) => `
        <div class="flex justify-between items-start gap-4 text-sm">
          <div><p class="font-semibold text-[#f0f0ee]">${item.name}</p><p class="text-xs text-[#555558]">Qty ${item.qty}</p></div>
          <div class="text-right">
            <p class="font-semibold text-[#f0f0ee]">${currencyUSD.format(item.price * item.qty)}</p>
            <p class="text-xs text-[#555558]">${currencyBDT.format(usdToBdt(item.price * item.qty))}</p>
          </div>
        </div>
      `).join('');
      summaryTotals.innerHTML = `
        <div class="border-t border-[rgba(255,255,255,0.07)] pt-4 mt-4">
          <div class="flex justify-between text-sm mb-2"><span class="text-[#8a8a8a]">Subtotal (USD)</span><strong>${currencyUSD.format(sum)}</strong></div>
          <div class="flex justify-between text-sm"><span class="text-[#8a8a8a]">Total (BDT)</span><strong>${currencyBDT.format(usdToBdt(sum))}</strong></div>
        </div>`;
    }

    function setStep(step) {
      currentStep = step;
      const steps = [stepSummary, stepMethod, stepDetails, stepDone];
      steps.forEach((panel, idx) => { panel.classList.toggle('hidden', idx !== currentStep - 1); });
      stepDots.forEach((dot) => {
        const dotStep = Number(dot.dataset.stepDot);
        dot.classList.toggle('bg-primary', dotStep <= currentStep);
        dot.classList.toggle('bg-elevated', dotStep > currentStep);
      });
      checkoutBack.classList.toggle('hidden', currentStep === 1 || currentStep === 4);
      checkoutNext.classList.toggle('hidden', currentStep === 4);
      checkoutFinish.classList.toggle('hidden', currentStep !== 3);
      if (currentStep === 1) renderCheckoutSummary();
      if (currentStep === 2) renderPaymentMethods();
      if (currentStep === 3) renderPaymentFields();
      if (currentStep === 4) {
        const id = `ZL-${Date.now().toString().slice(-8)}`;
        orderIdEl.textContent = id;
      }
    }

    function openCheckout() {
      if (!cart.length) return;
      checkoutModal.classList.remove('hidden');
      checkoutModal.classList.add('flex');
      setStep(1);
    }

    function closeCheckout() {
      checkoutModal.classList.add('hidden');
      checkoutModal.classList.remove('flex');
      setStep(1);
    }

    document.querySelectorAll('.add-to-cart').forEach((button) => {
      button.addEventListener('click', () => {
        const data = findProductData(button);
        if (!data) return;
        upsertProduct(data);
        openCartPanel();
      });
    });

    cartItems.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const action = button.dataset.action;
      const id = button.dataset.id;
      if (action === 'inc') changeQty(id, 1);
      if (action === 'dec') changeQty(id, -1);
      if (action === 'remove') removeItem(id);
    });

    paymentGrid.addEventListener('click', (event) => {
      const button = event.target.closest('[data-method]');
      if (!button) return;
      selectedMethod = button.dataset.method;
      renderPaymentMethods();
    });

    cartToggle.addEventListener('click', openCartPanel);
    closeCart.addEventListener('click', closeCartPanel);
    cartOverlay.addEventListener('click', closeCartPanel);

    checkoutButton.addEventListener('click', openCheckout);
    checkoutClose.addEventListener('click', closeCheckout);

    checkoutBack.addEventListener('click', () => setStep(Math.max(1, currentStep - 1)));
    checkoutNext.addEventListener('click', () => setStep(Math.min(4, currentStep + 1)));

    checkoutFinish.addEventListener('click', () => {
      setStep(4);
      cart = [];
      saveCart(cart);
      renderCartItems();
      closeCartPanel();
    });

    checkoutRestart.addEventListener('click', closeCheckout);

    renderPaymentMethods();
    renderCartItems();
  });
})();

