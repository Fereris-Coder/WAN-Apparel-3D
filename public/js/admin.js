import { downloadProductionPackage } from '/js/production-exporter.js';

let adminPin = sessionStorage.getItem('wan_apparel_admin_pin') || '';
let ordersCache = [];

const els = {
  pinGate: document.getElementById('pin-gate'),
  dashboard: document.getElementById('admin-dashboard'),
  pinInput: document.getElementById('admin-pin-input'),
  pinError: document.getElementById('pin-error'),
  btnLogin: document.getElementById('btn-login'),
  btnLogout: document.getElementById('btn-logout'),
  tabOrders: document.getElementById('tab-orders'),
  tabSvgs: document.getElementById('tab-svgs'),
  statusFilter: document.getElementById('order-status-filter'),
  ordersGrid: document.getElementById('orders-grid'),
  ordersCounter: document.getElementById('orders-counter'),
  svgUploadForm: document.getElementById('svg-upload-form'),
  svgUploadMsg: document.getElementById('svg-upload-msg'),
  adminSvgsGrid: document.getElementById('admin-svgs-grid')
};

function authHeaders(extra = {}) {
  return { 'x-admin-pin': adminPin, ...extra };
}

async function verifyAndEnter(pin) {
  const res = await fetch('/api/admin/verify', { headers: { 'x-admin-pin': pin } });
  if (!res.ok) {
    els.pinError.textContent = 'PIN incorrecto.';
    return false;
  }
  adminPin = pin;
  sessionStorage.setItem('wan_apparel_admin_pin', pin);
  els.pinGate.style.display = 'none';
  els.dashboard.style.display = 'block';
  els.btnLogout.style.display = 'inline-block';
  await Promise.all([loadOrders(), loadAdminSvgs()]);
  return true;
}

async function loadOrders() {
  const status = els.statusFilter.value;
  const res = await fetch(`/api/admin/orders?status=${encodeURIComponent(status)}`, {
    headers: authHeaders()
  });
  const data = await res.json();
  ordersCache = data.orders || [];
  els.ordersCounter.textContent = `${ordersCache.length} órdenes`;

  if (ordersCache.length === 0) {
    els.ordersGrid.innerHTML = `<p style="color:#94A3B8;font-size:13px;">No hay órdenes en este estado todavía.</p>`;
    return;
  }

  els.ordersGrid.innerHTML = ordersCache.map(o => {
    const piecesList = (o.activePieceIds || []).join(', ');
    const waLink = `https://wa.me/593${o.customer.phone.replace(/\D/g, '').replace(/^0/, '')}?text=${encodeURIComponent(`Hola ${o.customer.name}, tu pedido ${o.orderCode} de WAN ya fue confirmado y pasa a producción.`)}`;

    return `
      <article class="order-card">
        <div class="inline-row" style="justify-content:space-between;">
          <strong style="font-size:15px;">${o.orderCode}</strong>
          <span class="status-badge status-${o.status}">${o.status.replace('_', ' ')}</span>
        </div>

        <div class="inline-row" style="align-items:flex-start;gap:12px;">
          ${o.previewUrl ? `<img src="${o.previewUrl}" alt="3D" style="width:74px;height:74px;object-fit:cover;border-radius:10px;border:1px solid #2A2A33;background:#0B0B0D;" />` : ''}
          <div style="font-size:12px;line-height:1.5;flex:1;">
            <div><strong>${o.garmentName}</strong></div>
            <div style="color:#94A3B8;">Color: ${o.colorName} · Talla: ${o.size} · Cant: ${o.quantity}</div>
            <div style="color:#94A3B8;">Piezas: ${piecesList}</div>
            <div><strong>Total: $${o.pricing.total.toFixed(2)} USD</strong></div>
          </div>
        </div>

        <div style="font-size:12px;color:#CBD5E1;border-top:1px solid #2A2A33;padding-top:8px;">
          <div>👤 ${o.customer.name} · 📱 ${o.customer.phone}</div>
          <div style="color:#94A3B8;">📍 ${o.customer.city || 'Sin ciudad'} · ${o.pricing.shippingLabel}</div>
        </div>

        <div class="inline-row" style="gap:6px;margin-top:4px;">
          ${o.status === 'PENDING_PAYMENT'
            ? `<button class="btn-ruby" data-confirm-pay="${o.id}" style="flex:1;padding:8px;font-size:12px;">✅ Confirmar Pago WhatsApp</button>`
            : ''
          }
          <button class="btn-ghost" data-export-order="${o.id}" style="flex:1;padding:8px;font-size:12px;border-color:#34D399;color:#34D399;">
            ⬇ ZIP Producción
          </button>
        </div>

        <div class="inline-row" style="gap:6px;">
          <a href="${waLink}" target="_blank" rel="noopener" class="btn-ghost" style="flex:1;text-align:center;font-size:11px;">💬 Avisar Cliente</a>
          <select class="input" data-status-select="${o.id}" style="flex:1;padding:6px;font-size:11px;">
            <option value="PENDING_PAYMENT" ${o.status === 'PENDING_PAYMENT' ? 'selected' : ''}>Pendiente Pago</option>
            <option value="PAID_PRODUCTION" ${o.status === 'PAID_PRODUCTION' ? 'selected' : ''}>Pagado · Producción</option>
            <option value="IN_PRODUCTION" ${o.status === 'IN_PRODUCTION' ? 'selected' : ''}>En Producción</option>
            <option value="SHIPPED" ${o.status === 'SHIPPED' ? 'selected' : ''}>Enviado</option>
            <option value="CANCELLED" ${o.status === 'CANCELLED' ? 'selected' : ''}>Cancelado</option>
          </select>
        </div>
      </article>
    `;
  }).join('');
}

async function loadAdminSvgs() {
  const res = await fetch('/api/admin/svgs', { headers: authHeaders() });
  const data = await res.json();
  const svgs = data.svgs || [];

  els.adminSvgsGrid.innerHTML = svgs.map(s => `
    <article class="order-card">
      <div class="inline-row" style="justify-content:space-between;">
        <strong>${s.name}</strong>
        <span class="tech-badge ${s.technique === 'BORDADO' ? 'bordado' : 'dtf'}">${s.technique}</span>
      </div>
      <div style="background:#0B0B0D;border:1px solid #2A2A33;border-radius:10px;height:110px;display:grid;place-items:center;padding:10px;">
        <img src="${s.url}" alt="${s.name}" style="max-height:90px;max-width:100%;object-fit:contain;" />
      </div>
      <div style="font-size:11px;color:#94A3B8;line-height:1.5;">
        <div>Cat: ${s.category} · Mín: ${s.minWidthCm} cm · Colores: ${s.colorCount ?? '-'}</div>
        <div>Bordado Ready: <strong style="color:${s.embroideryReady ? '#34D399' : '#FBBF24'};">${s.embroideryReady ? 'SÍ' : 'Revisar'}</strong></div>
        ${(s.warnings && s.warnings.length) ? `<div style="color:#FBBF24;">⚠ ${s.warnings.join(' ')}</div>` : ''}
      </div>
      <div class="inline-row" style="justify-content:space-between;margin-top:4px;">
        <button class="btn-ghost" data-toggle-svg="${s.id}" data-active="${s.active}" style="font-size:11px;">
          ${s.active ? '👁 Activo (Ocultar)' : '🚫 Oculto (Activar)'}
        </button>
        <a href="${s.url}" download class="btn-ghost" style="font-size:11px;">⬇ SVG</a>
        <button class="btn-ghost" data-delete-svg="${s.id}" style="font-size:11px;color:#F87171;">Eliminar</button>
      </div>
    </article>
  `).join('');
}

// Eventos
els.btnLogin.addEventListener('click', () => verifyAndEnter(els.pinInput.value.trim()));
els.pinInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') verifyAndEnter(els.pinInput.value.trim());
});

els.btnLogout.addEventListener('click', () => {
  sessionStorage.removeItem('wan_apparel_admin_pin');
  location.reload();
});

document.querySelectorAll('[data-admin-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.adminTab;
    els.tabOrders.style.display = tab === 'orders' ? 'block' : 'none';
    els.tabSvgs.style.display = tab === 'svgs' ? 'block' : 'none';
    document.querySelectorAll('[data-admin-tab]').forEach(b => {
      b.className = b === btn ? 'btn-ruby' : 'btn-ghost';
    });
  });
});

els.statusFilter.addEventListener('change', loadOrders);
document.getElementById('btn-refresh-orders').addEventListener('click', loadOrders);

els.ordersGrid.addEventListener('click', async (e) => {
  const confirmBtn = e.target.closest('[data-confirm-pay]');
  if (confirmBtn) {
    const id = confirmBtn.dataset.confirmPay;
    await fetch(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status: 'PAID_PRODUCTION' })
    });
    await loadOrders();
    return;
  }

  const exportBtn = e.target.closest('[data-export-order]');
  if (exportBtn) {
    const id = exportBtn.dataset.exportOrder;
    const order = ordersCache.find(o => o.id === id);
    if (!order) return;
    const origText = exportBtn.textContent;
    exportBtn.disabled = true;
    try {
      await downloadProductionPackage(order, (msg) => {
        exportBtn.textContent = msg || origText;
      });
    } catch (err) {
      alert(err.message);
    } finally {
      exportBtn.disabled = false;
      exportBtn.textContent = origText;
    }
  }
});

els.ordersGrid.addEventListener('change', async (e) => {
  const sel = e.target.closest('[data-status-select]');
  if (!sel) return;
  await fetch(`/api/admin/orders/${encodeURIComponent(sel.dataset.statusSelect)}/status`, {
    method: 'PATCH',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ status: sel.value })
  });
  await loadOrders();
});

els.svgUploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const file = document.getElementById('svg-file').files?.[0];
  if (!file) return;

  const fd = new FormData();
  fd.append('name', document.getElementById('svg-name').value.trim());
  fd.append('category', document.getElementById('svg-category').value.trim());
  fd.append('technique', document.getElementById('svg-technique').value);
  fd.append('minWidthCm', document.getElementById('svg-min-cm').value);
  fd.append('svgFile', file);

  const res = await fetch('/api/admin/svgs', {
    method: 'POST',
    headers: authHeaders(),
    body: fd
  });
  const data = await res.json();
  if (!res.ok) {
    els.svgUploadMsg.style.color = '#F87171';
    els.svgUploadMsg.textContent = data.error || 'Error subiendo SVG';
    return;
  }

  els.svgUploadMsg.style.color = '#34D399';
  els.svgUploadMsg.textContent = `SVG "${data.svg.name}" subido y validado (${data.svg.pathCount} trazados, ${data.svg.colorCount} colores).`;
  els.svgUploadForm.reset();
  await loadAdminSvgs();
});

els.adminSvgsGrid.addEventListener('click', async (e) => {
  const toggleBtn = e.target.closest('[data-toggle-svg]');
  if (toggleBtn) {
    const id = toggleBtn.dataset.toggleSvg;
    const isActive = toggleBtn.dataset.active === 'true';
    await fetch(`/api/admin/svgs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ active: !isActive })
    });
    await loadAdminSvgs();
    return;
  }

  const delBtn = e.target.closest('[data-delete-svg]');
  if (delBtn) {
    if (!confirm('¿Eliminar este SVG del catálogo?')) return;
    await fetch(`/api/admin/svgs/${encodeURIComponent(delBtn.dataset.deleteSvg)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    await loadAdminSvgs();
  }
});

if (adminPin) {
  verifyAndEnter(adminPin);
}
