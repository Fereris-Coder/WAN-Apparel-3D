// Cloudflare Worker para WAN Apparel 3D (Static Assets + D1)
import { GARMENTS, PAYMENT_CONFIG } from './catalog.js';
import { sanitizeAndAnalyzeSvg } from './svg-validator.js';

const STARTER_SVGS = [
  { id: 'svg-wan-master', name: 'WAN Logo Oficial B&W', category: 'Marca WAN', technique: 'AMBOS', min_width_cm: 4, url: '/svgs/wan-logo-master.svg', color_count: 1 },
  { id: 'svg-wan-crown', name: 'WAN Emblema Core', category: 'Marca WAN', technique: 'AMBOS', min_width_cm: 4, url: '/svgs/wan-emblema.svg', color_count: 1 },
  { id: 'svg-street-star', name: 'Estrella Y2K Street', category: 'Streetwear', technique: 'AMBOS', min_width_cm: 5, url: '/svgs/street-star.svg', color_count: 1 },
  { id: 'svg-ec-condor', name: 'Crest Andino Minimal', category: 'Ecuador', technique: 'BORDADO', min_width_cm: 5, url: '/svgs/crest-andino.svg', color_count: 2 },
  { id: 'svg-heavy-stamp', name: 'Sello Heavyweight 400G', category: 'Tipografía', technique: 'DTF_TEXTIL', min_width_cm: 8, url: '/svgs/stamp-heavyweight.svg', color_count: 2 }
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

function isAdmin(request, env) {
  const expected = env.WAN_ADMIN_PIN || '2026';
  const url = new URL(request.url);
  const pin = request.headers.get('x-admin-pin') || url.searchParams.get('pin');
  return pin === expected;
}

async function ensureStarterSvgs(db) {
  const countRow = await db.prepare('SELECT COUNT(*) as c FROM svgs').first();
  if (countRow && countRow.c > 0) return;

  const now = new Date().toISOString();
  const stmts = STARTER_SVGS.map(s =>
    db.prepare(
      `INSERT OR IGNORE INTO svgs (id, name, category, technique, min_width_cm, url, active, embroidery_ready, path_count, color_count, warnings_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1, 4, ?, '[]', ?)`
    ).bind(s.id, s.name, s.category, s.technique, s.min_width_cm, s.url, s.color_count, now)
  );
  await db.batch(stmts);
}

function rowToSvg(r) {
  let warnings = [];
  try { warnings = JSON.parse(r.warnings_json || '[]'); } catch {}
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    technique: r.technique,
    minWidthCm: r.min_width_cm,
    url: r.url,
    active: Boolean(r.active),
    embroideryReady: Boolean(r.embroidery_ready),
    pathCount: r.path_count,
    colorCount: r.color_count,
    warnings,
    createdAt: r.created_at
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

    // Ruta amigable /admin -> /admin.html
    if (pathname === '/admin' || pathname === '/admin/') {
      const adminUrl = new URL('/admin.html', url.origin);
      return env.ASSETS.fetch(new Request(adminUrl, request));
    }

    // Servir SVGs subidos desde Admin (almacenados en D1)
    if (pathname.startsWith('/uploads/svgs/') && method === 'GET') {
      const id = pathname.replace('/uploads/svgs/', '').replace(/\.svg$/i, '');
      const row = await env.DB.prepare('SELECT svg_content FROM svgs WHERE id = ?').bind(id).first();
      if (!row || !row.svg_content) return new Response('Not found', { status: 404 });
      return new Response(row.svg_content, {
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=604800'
        }
      });
    }

    // Servir preview 3D PNG de una orden desde D1
    if (pathname.startsWith('/uploads/orders/') && method === 'GET') {
      const id = pathname.replace('/uploads/orders/', '').replace(/_preview\.png$/i, '');
      const row = await env.DB.prepare('SELECT preview_data_url FROM orders WHERE id = ?').bind(id).first();
      if (!row || !row.preview_data_url) return new Response('Not found', { status: 404 });
      const b64 = row.preview_data_url.replace(/^data:image\/png;base64,/, '');
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      return new Response(bin, {
        headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' }
      });
    }

    // ==================== API PÚBLICA ====================
    if (pathname === '/api/catalog' && method === 'GET') {
      return json({ garments: GARMENTS, payment: PAYMENT_CONFIG });
    }

    if (pathname === '/api/svgs' && method === 'GET') {
      await ensureStarterSvgs(env.DB);
      const technique = url.searchParams.get('technique');
      const { results } = await env.DB.prepare('SELECT * FROM svgs WHERE active = 1 ORDER BY created_at DESC').all();
      let svgs = (results || []).map(rowToSvg);
      if (technique === 'BORDADO') {
        svgs = svgs.filter(s => s.technique === 'BORDADO' || s.technique === 'AMBOS');
      } else if (technique === 'DTF_TEXTIL') {
        svgs = svgs.filter(s => s.technique === 'DTF_TEXTIL' || s.technique === 'AMBOS');
      }
      return json({ svgs });
    }

    if (pathname === '/api/orders' && method === 'POST') {
      try {
        const body = await request.json();
        const {
          garmentId, colorId, colorName, colorHex, size,
          quantity = 1, shippingId, customer, pieces, previewDataUrl
        } = body;

        const garment = GARMENTS[garmentId];
        if (!garment) return json({ error: 'Prenda no válida.' }, 400);
        if (!customer || !customer.name || !customer.phone) {
          return json({ error: 'Nombre y WhatsApp del cliente son obligatorios.' }, 400);
        }

        const activePieceIds = Object.keys(pieces || {}).filter(pid => pieces[pid]?.hasContent);
        if (activePieceIds.length === 0) {
          return json({ error: 'Agrega al menos un diseño en alguna pieza de la prenda.' }, 400);
        }

        const baseUnitPrice = garment.promoActive ? garment.pricePromo : garment.priceRegular;
        const extraPieces = Math.max(0, activePieceIds.length - 1);
        const unitPrice = Number((baseUnitPrice + extraPieces * garment.extraPiecePrice).toFixed(2));
        const qty = Math.max(1, Math.min(100, parseInt(quantity, 10) || 1));

        const shipOpt = PAYMENT_CONFIG.shippingOptions.find(s => s.id === shippingId) || PAYMENT_CONFIG.shippingOptions[0];
        const subtotal = Number((unitPrice * qty).toFixed(2));
        const total = Number((subtotal + shipOpt.cost).toFixed(2));

        const shortNum = Math.floor(1000 + Math.random() * 9000);
        const orderCode = `WAN-TX-${shortNum}`;
        const orderId = `${orderCode}_${Date.now()}`;
        const createdAt = new Date().toISOString();

        const hasPreview = typeof previewDataUrl === 'string' && previewDataUrl.startsWith('data:image/png;base64,') && previewDataUrl.length < 1800000;
        const previewUrl = hasPreview ? `/uploads/orders/${orderId}_preview.png` : null;

        const order = {
          id: orderId,
          orderCode,
          status: 'PENDING_PAYMENT',
          createdAt,
          paidAt: null,
          garmentId,
          garmentName: garment.name,
          technique: garment.technique,
          colorId,
          colorName,
          colorHex,
          size: size || garment.sizes[0],
          quantity: qty,
          activePieceIds,
          pieces,
          pricing: {
            baseUnitPrice, extraPieces, extraPiecePrice: garment.extraPiecePrice,
            unitPrice, subtotal, shippingLabel: shipOpt.label, shippingCost: shipOpt.cost, total
          },
          customer: {
            name: String(customer.name).trim(),
            phone: String(customer.phone).trim(),
            city: String(customer.city || '').trim(),
            notes: String(customer.notes || '').trim()
          },
          previewUrl
        };

        await env.DB.prepare(
          `INSERT INTO orders (id, order_code, status, created_at, paid_at, garment_id, garment_name, technique, total, customer_name, customer_phone, preview_data_url, order_json)
           VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          orderId, orderCode, order.status, createdAt, garmentId, garment.name, garment.technique,
          total, order.customer.name, order.customer.phone, hasPreview ? previewDataUrl : null, JSON.stringify(order)
        ).run();

        const pieceLabels = activePieceIds
          .map(pid => garment.pieces.find(p => p.id === pid)?.label || pid)
          .join(', ');

        const waLines = [
          `Hola WAN! Quiero confirmar mi pedido *${orderCode}*`,
          `• Prenda: *${garment.name}* (${garment.technique === 'BORDADO' ? 'Bordado' : 'DTF Textil'})`,
          `• Color: ${colorName} | Talla: ${order.size} | Cant: ${qty}`,
          `• Piezas diseñadas: ${pieceLabels}`,
          `• Envío: ${shipOpt.label} ($${shipOpt.cost.toFixed(2)})`,
          `• *TOTAL A PAGAR: $${total.toFixed(2)} USD*`,
          `• Cliente: ${order.customer.name} (${order.customer.city || 'Ecuador'})`,
          ``,
          `Adjunto comprobante de DeUna / Banco del Pichincha para iniciar producción.`
        ];
        const whatsappUrl = `https://wa.me/${PAYMENT_CONFIG.whatsappPhone}?text=${encodeURIComponent(waLines.join('\n'))}`;

        return json({
          order: { id: order.id, orderCode: order.orderCode, status: order.status, pricing: order.pricing, previewUrl: order.previewUrl },
          payment: PAYMENT_CONFIG,
          whatsappUrl
        }, 201);
      } catch (err) {
        return json({ error: 'No se pudo crear el pedido: ' + (err.message || err) }, 500);
      }
    }

    // ==================== API ADMIN ====================
    if (pathname.startsWith('/api/admin/')) {
      if (!isAdmin(request, env)) {
        return json({ error: 'PIN de administrador inválido.' }, 401);
      }

      if (pathname === '/api/admin/verify' && method === 'GET') {
        return json({ ok: true });
      }

      if (pathname === '/api/admin/svgs' && method === 'GET') {
        await ensureStarterSvgs(env.DB);
        const { results } = await env.DB.prepare('SELECT * FROM svgs ORDER BY created_at DESC').all();
        return json({ svgs: (results || []).map(rowToSvg) });
      }

      if (pathname === '/api/admin/svgs' && method === 'POST') {
        try {
          const form = await request.formData();
          const file = form.get('svgFile');
          if (!file || typeof file.text !== 'function') {
            return json({ error: 'Adjunta un archivo .SVG.' }, 400);
          }

          const rawSvg = await file.text();
          const { sanitizedSvg, analysis } = sanitizeAndAnalyzeSvg(rawSvg);

          const rand = crypto.randomUUID().slice(0, 8);
          const id = `svg-${rand}`;
          const name = String(form.get('name') || file.name?.replace(/\.svg$/i, '') || id).trim();
          const category = String(form.get('category') || 'General').trim();
          const rawTech = String(form.get('technique') || 'AMBOS');
          const technique = ['DTF_TEXTIL', 'BORDADO', 'AMBOS'].includes(rawTech) ? rawTech : 'AMBOS';
          const minWidthCm = Math.max(2, Number(form.get('minWidthCm')) || 4);
          const svgUrl = `/uploads/svgs/${id}.svg`;
          const createdAt = new Date().toISOString();

          await env.DB.prepare(
            `INSERT INTO svgs (id, name, category, technique, min_width_cm, url, svg_content, active, embroidery_ready, path_count, color_count, warnings_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`
          ).bind(
            id, name, category, technique, minWidthCm, svgUrl, sanitizedSvg,
            analysis.embroideryReady ? 1 : 0, analysis.pathCount, analysis.colorCount,
            JSON.stringify(analysis.warnings || []), createdAt
          ).run();

          return json({
            svg: { id, name, category, technique, minWidthCm, url: svgUrl, active: true, ...analysis, createdAt }
          }, 201);
        } catch (err) {
          return json({ error: err.message || 'Error al procesar el SVG.' }, 400);
        }
      }

      const svgMatch = pathname.match(/^\/api\/admin\/svgs\/([^/]+)$/);
      if (svgMatch) {
        const id = decodeURIComponent(svgMatch[1]);
        if (method === 'PATCH') {
          const body = await request.json();
          const row = await env.DB.prepare('SELECT * FROM svgs WHERE id = ?').bind(id).first();
          if (!row) return json({ error: 'SVG no encontrado.' }, 404);
          const active = typeof body.active === 'boolean' ? (body.active ? 1 : 0) : row.active;
          const name = typeof body.name === 'string' ? body.name.trim() : row.name;
          const category = typeof body.category === 'string' ? body.category.trim() : row.category;
          const technique = ['DTF_TEXTIL', 'BORDADO', 'AMBOS'].includes(body.technique) ? body.technique : row.technique;
          await env.DB.prepare('UPDATE svgs SET active = ?, name = ?, category = ?, technique = ? WHERE id = ?')
            .bind(active, name, category, technique, id).run();
          const updated = await env.DB.prepare('SELECT * FROM svgs WHERE id = ?').bind(id).first();
          return json({ svg: rowToSvg(updated) });
        }
        if (method === 'DELETE') {
          await env.DB.prepare('DELETE FROM svgs WHERE id = ?').bind(id).run();
          return json({ ok: true });
        }
      }

      if (pathname === '/api/admin/orders' && method === 'GET') {
        const status = url.searchParams.get('status');
        const stmt = (status && status !== 'ALL')
          ? env.DB.prepare('SELECT order_json FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT 100').bind(status)
          : env.DB.prepare('SELECT order_json FROM orders ORDER BY created_at DESC LIMIT 100');
        const { results } = await stmt.all();
        const orders = (results || []).map(r => JSON.parse(r.order_json));
        return json({ orders });
      }

      const ordMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/status$/);
      if (ordMatch && method === 'PATCH') {
        const id = decodeURIComponent(ordMatch[1]);
        const body = await request.json();
        const allowed = ['PENDING_PAYMENT', 'PAID_PRODUCTION', 'IN_PRODUCTION', 'SHIPPED', 'CANCELLED'];
        if (!allowed.includes(body.status)) return json({ error: 'Estado de orden no válido.' }, 400);

        const row = await env.DB.prepare('SELECT order_json FROM orders WHERE id = ?').bind(id).first();
        if (!row) return json({ error: 'Orden no encontrada.' }, 404);

        const order = JSON.parse(row.order_json);
        order.status = body.status;
        if (body.status === 'PAID_PRODUCTION' && !order.paidAt) {
          order.paidAt = new Date().toISOString();
        }
        if (typeof body.adminNotes === 'string') order.adminNotes = body.adminNotes.trim();

        await env.DB.prepare('UPDATE orders SET status = ?, paid_at = ?, order_json = ? WHERE id = ?')
          .bind(order.status, order.paidAt, JSON.stringify(order), id).run();

        return json({ order });
      }
    }

    // Fallback a Static Assets (index.html, css, js, models/*.glb, svgs/*.svg, vendor/*)
    return env.ASSETS.fetch(request);
  }
};
