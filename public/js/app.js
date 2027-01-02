import { GarmentViewer3D } from '/js/viewer3d.js';
import { PieceArtboardManager } from '/js/artboard.js';

const state = {
  catalog: null,
  payment: null,
  svgs: [],
  garmentId: 'tshirt',
  colorId: 'obsidian',
  size: 'M',
  activePieceId: 'front',
  pieceHasArt: new Set()
};

const els = {
  garmentStrip: document.getElementById('garment-strip'),
  garmentTitle: document.getElementById('garment-title'),
  garmentTechBadge: document.getElementById('garment-tech-badge'),
  threeStatus: document.getElementById('three-status'),
  threeContainer: document.getElementById('three-container'),
  colorSwatches: document.getElementById('color-swatches'),
  pieceTabs: document.getElementById('piece-tabs'),
  artboardCanvas: document.getElementById('artboard-canvas'),
  artboardFrame: document.getElementById('artboard-frame'),
  artboardMeta: document.getElementById('artboard-meta'),
  guideDimTop: document.getElementById('guide-dim-top'),
  guideDimLeft: document.getElementById('guide-dim-left'),
  clipWarningPill: document.getElementById('clip-warning-pill'),
  embroideryNotice: document.getElementById('embroidery-notice'),
  svgGrid: document.getElementById('svg-grid'),
  svgCount: document.getElementById('svg-count'),
  sizePills: document.getElementById('size-pills'),
  topbarPrice: document.getElementById('topbar-price'),
  textInput: document.getElementById('text-input'),
  customDesignColor: document.getElementById('custom-design-color'),
  uploadInput: document.getElementById('upload-image-input'),
  checkoutModal: document.getElementById('checkout-modal'),
  checkoutFormStep: document.getElementById('checkout-form-step'),
  checkoutPaymentStep: document.getElementById('checkout-payment-step'),
  checkoutSummary: document.getElementById('checkout-summary'),
  custName: document.getElementById('cust-name'),
  custPhone: document.getElementById('cust-phone'),
  custCity: document.getElementById('cust-city'),
  custShipping: document.getElementById('cust-shipping'),
  custQty: document.getElementById('cust-qty'),
  custNotes: document.getElementById('cust-notes'),
  createdOrderCode: document.getElementById('created-order-code'),
  createdOrderTotal: document.getElementById('created-order-total'),
  paymentBankDetails: document.getElementById('payment-bank-details'),
  btnWhatsappConfirm: document.getElementById('btn-whatsapp-confirm')
};

const viewer3D = new GarmentViewer3D(els.threeContainer, (msg) => {
  els.threeStatus.textContent = msg;
  els.threeStatus.style.display = msg ? 'block' : 'none';
});

const artboard = new PieceArtboardManager(
  els.artboardCanvas,
  (piece, offscreenCanvas, hasContent) => {
    if (hasContent) state.pieceHasArt.add(piece.id);
    else state.pieceHasArt.delete(piece.id);

    viewer3D.updatePieceTexture(piece, offscreenCanvas, hasContent);
    renderPieceTabDots();
    updatePriceDisplay();
  },
  (isClipping) => {
    els.artboardFrame.classList.toggle('is-clipping', isClipping);
    els.clipWarningPill.style.display = isClipping ? 'inline-block' : 'none';
  }
);

function currentGarment() {
  return state.catalog[state.garmentId];
}

function currentColor() {
  const g = currentGarment();
  return g.colors.find(c => c.id === state.colorId) || g.colors[0];
}

function computePricing() {
  const g = currentGarment();
  const base = g.promoActive ? g.pricePromo : g.priceRegular;
  const activeCount = state.pieceHasArt.size;
  const extraPieces = Math.max(0, activeCount - 1);
  const unitPrice = base + extraPieces * g.extraPiecePrice;
  const qty = Math.max(1, parseInt(els.custQty.value, 10) || 1);
  const shipOpt = state.payment.shippingOptions.find(s => s.id === els.custShipping.value) || state.payment.shippingOptions[0];
  return {
    base,
    activeCount,
    extraPieces,
    unitPrice,
    qty,
    shippingCost: shipOpt.cost,
    shippingLabel: shipOpt.label,
    total: unitPrice * qty + shipOpt.cost
  };
}

function updatePriceDisplay() {
  if (!state.catalog) return;
  const p = computePricing();
  els.topbarPrice.textContent = `$${p.unitPrice.toFixed(2)}`;
}

async function init() {
  const res = await fetch('/api/catalog');
  const data = await res.json();
  state.catalog = data.garments;
  state.payment = data.payment;

  // Poblar envíos
  els.custShipping.innerHTML = state.payment.shippingOptions
    .map(s => `<option value="${s.id}">${s.label} — $${s.cost.toFixed(2)}</option>`)
    .join('');

  renderGarmentStrip();
  bindEvents();
  await selectGarment('tshirt');
}

function renderGarmentStrip() {
  els.garmentStrip.innerHTML = Object.values(state.catalog).map(g => {
    const price = g.promoActive ? g.pricePromo : g.priceRegular;
    const isActive = g.id === state.garmentId;
    return `
      <button class="garment-pill ${isActive ? 'active' : ''}" data-garment="${g.id}">
        <span>${g.shortName}</span>
        <span class="tech-badge ${g.technique === 'BORDADO' ? 'bordado' : 'dtf'}">${g.technique === 'BORDADO' ? 'Bordado' : 'DTF'}</span>
        <span class="price-tag">$${price.toFixed(2)}</span>
      </button>
    `;
  }).join('');
}

async function selectGarment(garmentId) {
  state.garmentId = garmentId;
  const g = currentGarment();
  state.colorId = g.colors[0].id;
  state.size = g.sizes.includes('M') ? 'M' : g.sizes[0];
  state.activePieceId = g.pieces[0].id;
  state.pieceHasArt.clear();

  artboard.resetAllPieces();
  renderGarmentStrip();

  els.garmentTitle.textContent = g.name;
  els.garmentTechBadge.textContent = g.technique === 'BORDADO' ? 'Bordado SVG' : 'DTF Textil 300 DPI';
  els.garmentTechBadge.className = `tech-badge ${g.technique === 'BORDADO' ? 'bordado' : 'dtf'}`;
  els.embroideryNotice.style.display = g.technique === 'BORDADO' ? 'block' : 'none';

  renderColorSwatches();
  renderSizePills();
  renderPieceTabs();

  await Promise.all([
    viewer3D.loadGarment(g, currentColor().hex),
    loadSvgsForTechnique(g.technique)
  ]);

  await selectPiece(g.pieces[0].id);
  updatePriceDisplay();
}

function renderColorSwatches() {
  const g = currentGarment();
  els.colorSwatches.innerHTML = g.colors.map(c => `
    <button class="swatch ${c.id === state.colorId ? 'active' : ''}"
      data-color="${c.id}"
      style="background:${c.hex};"
      title="${c.name}"></button>
  `).join('');
  els.artboardFrame.style.backgroundColor = currentColor().hex;
}

function renderSizePills() {
  const g = currentGarment();
  els.sizePills.innerHTML = g.sizes.map(sz => `
    <button class="size-pill ${sz === state.size ? 'active' : ''}" data-size="${sz}">${sz}</button>
  `).join('');
}

function renderPieceTabs() {
  const g = currentGarment();
  els.pieceTabs.innerHTML = g.pieces.map(p => `
    <button class="piece-tab ${p.id === state.activePieceId ? 'active' : ''} ${state.pieceHasArt.has(p.id) ? 'has-art' : ''}" data-piece="${p.id}">
      <span class="piece-dot"></span>
      <span>${p.label}</span>
      <span style="opacity:.65;font-size:10px;">${p.widthCm}×${p.heightCm}cm</span>
    </button>
  `).join('');
}

function renderPieceTabDots() {
  els.pieceTabs.querySelectorAll('.piece-tab').forEach(btn => {
    const pid = btn.dataset.piece;
    btn.classList.toggle('has-art', state.pieceHasArt.has(pid));
  });
}

async function selectPiece(pieceId) {
  const g = currentGarment();
  const piece = g.pieces.find(p => p.id === pieceId) || g.pieces[0];
  state.activePieceId = piece.id;

  renderPieceTabs();
  if (els.guideDimTop) els.guideDimTop.textContent = `${piece.widthCm} cm`;
  if (els.guideDimLeft) els.guideDimLeft.textContent = `${piece.heightCm} cm`;
  els.artboardMeta.innerHTML = `
    <span>Área real: <strong>${piece.widthCm} × ${piece.heightCm} cm</strong></span>
    <span>•</span>
    <span>Ubicación: ${piece.offsetTopCm} cm desde costura</span>
    <span>•</span>
    <span>${piece.technique === 'BORDADO' ? 'Salida: SVG Vectorial (Wilcom)' : 'Salida: PNG 300 DPI + SVG'}</span>
  `;

  await artboard.selectPiece(piece);
  viewer3D.focusPiece(piece);
}

async function loadSvgsForTechnique(technique) {
  const res = await fetch(`/api/svgs?technique=${encodeURIComponent(technique)}`);
  const data = await res.json();
  state.svgs = data.svgs || [];
  els.svgCount.textContent = String(state.svgs.length);

  els.svgGrid.innerHTML = state.svgs.map(s => `
    <button class="svg-tile" data-svg-id="${s.id}" title="${s.name} (${s.category})">
      <img src="${s.url}" alt="${s.name}" loading="lazy" />
      <span>${s.name}</span>
    </button>
  `).join('');
}

function renderCheckoutSummary() {
  const g = currentGarment();
  const col = currentColor();
  const p = computePricing();
  const activeLabels = [...state.pieceHasArt]
    .map(pid => g.pieces.find(x => x.id === pid)?.label || pid)
    .join(', ') || 'Ninguna aún';

  els.checkoutSummary.innerHTML = `
    <div class="summary-row"><span>Prenda</span><strong>${g.name}</strong></div>
    <div class="summary-row"><span>Color / Talla</span><strong>${col.name} · ${state.size}</strong></div>
    <div class="summary-row"><span>Piezas (${p.activeCount})</span><strong>${activeLabels}</strong></div>
    <div class="summary-row"><span>Precio Unitario</span><strong>$${p.unitPrice.toFixed(2)}</strong></div>
    <div class="summary-row"><span>Envío</span><strong>$${p.shippingCost.toFixed(2)}</strong></div>
    <div class="summary-row" style="font-size:15px;border-bottom:0;padding-top:10px;">
      <strong>TOTAL A PAGAR</strong>
      <strong style="color:#D70308;">$${p.total.toFixed(2)} USD</strong>
    </div>
  `;
}

function bindEvents() {
  // Proporción dinámica en una sola pantalla (3D+ / Split / 2D+)
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.body.dataset.mobileLayout = btn.dataset.layout;
      requestAnimationFrame(() => {
        viewer3D.resize();
        artboard.fitToViewport();
      });
    });
  });

  // Dock inferior móvil -> Bottom-Sheet Drawer (sin salir de la pantalla principal)
  const toolsDrawer = document.getElementById('tools-drawer');
  const drawerTitle = document.getElementById('drawer-title');
  const dockTitles = {
    svgs: 'Biblioteca SVG Alta Calidad',
    color: 'Color del Diseño / Hilo',
    text: 'Agregar Texto',
    upload: 'Subir Tu Logo',
    size: 'Talla de la Prenda'
  };
  let activeDock = null;

  function closeMobileDrawer() {
    activeDock = null;
    if (toolsDrawer) toolsDrawer.classList.remove('drawer-open');
    document.querySelectorAll('.dock-btn').forEach(b => b.classList.remove('active'));
  }

  document.querySelectorAll('.dock-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.dock;
      if (activeDock === target) {
        closeMobileDrawer();
        return;
      }
      activeDock = target;
      document.querySelectorAll('.dock-btn').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('[data-tool-section]').forEach(sec => {
        sec.classList.toggle('section-active', sec.dataset.toolSection === target);
      });
      if (drawerTitle) drawerTitle.textContent = dockTitles[target] || 'Herramientas';
      if (toolsDrawer) toolsDrawer.classList.add('drawer-open');
    });
  });

  document.getElementById('btn-close-drawer')?.addEventListener('click', closeMobileDrawer);

  // Cambio de prenda
  els.garmentStrip.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-garment]');
    if (!btn || btn.dataset.garment === state.garmentId) return;
    selectGarment(btn.dataset.garment);
  });

  // Cambio de color de tela
  els.colorSwatches.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-color]');
    if (!btn) return;
    state.colorId = btn.dataset.color;
    renderColorSwatches();
    viewer3D.setFabricColor(currentColor().hex);
  });

  // Cambio de talla
  els.sizePills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-size]');
    if (!btn) return;
    state.size = btn.dataset.size;
    renderSizePills();
  });

  // Cambio de pieza
  els.pieceTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-piece]');
    if (!btn) return;
    selectPiece(btn.dataset.piece);
  });

  // Agregar SVG del catálogo (en móvil cierra el drawer para editar de inmediato sobre 2D+3D)
  els.svgGrid.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-svg-id]');
    if (!tile) return;
    const rec = state.svgs.find(s => s.id === tile.dataset.svgId);
    if (rec) {
      artboard.addSvgFromUrl(rec);
      closeMobileDrawer();
    }
  });

  // Recolorear diseño/hilo seleccionado
  document.getElementById('design-color-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dcolor]');
    if (!btn) return;
    els.customDesignColor.value = btn.dataset.dcolor;
    artboard.recolorSelected(btn.dataset.dcolor);
  });

  els.customDesignColor.addEventListener('input', (e) => {
    artboard.recolorSelected(e.target.value);
  });

  // Agregar texto
  document.getElementById('btn-add-text').addEventListener('click', () => {
    artboard.addText(els.textInput.value, els.customDesignColor.value);
    els.textInput.value = '';
    closeMobileDrawer();
  });

  // Subir archivo propio (SVG o PNG)
  els.uploadInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
    if (currentGarment().technique === 'BORDADO' && !isSvg) {
      alert('Aviso Bordado: Subiste una imagen PNG/JPG. Para gorras bordadas recomendamos SVG vectorial, pero la cargaremos como referencia.');
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (isSvg) {
        const blobUrl = URL.createObjectURL(file);
        artboard.addSvgFromUrl({ id: 'user-svg', url: blobUrl });
      } else {
        artboard.addUploadedImage(reader.result);
      }
    };
    if (isSvg) reader.readAsText(file);
    else reader.readAsDataURL(file);
    e.target.value = '';
  });

  // Acciones rápidas de artboard y cámara
  document.getElementById('btn-center-obj').addEventListener('click', () => artboard.centerSelected());
  document.getElementById('btn-delete-obj').addEventListener('click', () => artboard.deleteSelected());
  document.getElementById('btn-clear-piece').addEventListener('click', () => artboard.clearCurrentPiece());
  document.getElementById('btn-reset-cam').addEventListener('click', () => {
    const p = currentGarment().pieces.find(x => x.id === state.activePieceId);
    viewer3D.focusPiece(p);
  });

  // Checkout Modal
  document.getElementById('btn-open-checkout').addEventListener('click', () => {
    if (state.pieceHasArt.size === 0) {
      alert('Agrega al menos un gráfico SVG o texto en una pieza de la prenda antes de pedir.');
      return;
    }
    els.checkoutFormStep.style.display = 'block';
    els.checkoutPaymentStep.style.display = 'none';
    renderCheckoutSummary();
    els.checkoutModal.classList.add('open');
  });

  document.getElementById('btn-close-checkout').addEventListener('click', () => {
    els.checkoutModal.classList.remove('open');
  });

  els.custShipping.addEventListener('change', renderCheckoutSummary);
  els.custQty.addEventListener('input', renderCheckoutSummary);

  document.getElementById('btn-submit-order').addEventListener('click', async () => {
    if (!els.custName.value.trim() || !els.custPhone.value.trim()) {
      alert('Ingresa tu nombre y número de WhatsApp para continuar.');
      return;
    }

    const g = currentGarment();
    const col = currentColor();
    const previewDataUrl = viewer3D.captureSnapshotDataUrl();

    const payload = {
      garmentId: g.id,
      colorId: col.id,
      colorName: col.name,
      colorHex: col.hex,
      size: state.size,
      quantity: parseInt(els.custQty.value, 10) || 1,
      shippingId: els.custShipping.value,
      customer: {
        name: els.custName.value.trim(),
        phone: els.custPhone.value.trim(),
        city: els.custCity.value.trim(),
        notes: els.custNotes.value.trim()
      },
      pieces: artboard.getPiecesPayload(g),
      previewDataUrl
    };

    const btn = document.getElementById('btn-submit-order');
    btn.disabled = true;
    btn.textContent = 'Guardando diseño y generando orden...';

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error creando orden');

      els.createdOrderCode.textContent = data.order.orderCode;
      els.createdOrderTotal.textContent = `Total a transferir: $${data.order.pricing.total.toFixed(2)} USD`;

      const pay = data.payment;
      els.paymentBankDetails.innerHTML = `
        <strong>1. DeUna QR (0% Comisión):</strong><br/>
        Celular: <strong>${pay.deunaPhone}</strong> — ${pay.deunaHolder}<br/><br/>
        <strong>2. ${pay.bankName} (${pay.bankAccountType}):</strong><br/>
        Cuenta: <strong>${pay.bankAccountNumber}</strong> · C.I.: ${pay.bankIdNumber}<br/>
        Correo: ${pay.bankEmail}
      `;

      els.btnWhatsappConfirm.href = data.whatsappUrl;
      els.checkoutFormStep.style.display = 'none';
      els.checkoutPaymentStep.style.display = 'block';
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Generar Código de Orden & Ver Datos de Pago';
    }
  });
}

init();
