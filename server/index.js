const express = require('express');
const compression = require('compression');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { GARMENTS, PAYMENT_CONFIG } = require('./catalog');
const { sanitizeAndAnalyzeSvg } = require('./svg-validator');

const app = express();
const PORT = process.env.PORT || 4000;
const ADMIN_PIN = process.env.WAN_ADMIN_PIN || '2026';

const ROOT_DIR = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_SVG_DIR = path.join(__dirname, 'uploads', 'svgs');
const UPLOAD_ORDER_DIR = path.join(__dirname, 'uploads', 'orders');

const SVGS_DB_PATH = path.join(DATA_DIR, 'svgs.json');
const ORDERS_DB_PATH = path.join(DATA_DIR, 'orders.json');

for (const dir of [DATA_DIR, UPLOAD_SVG_DIR, UPLOAD_ORDER_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

// Helpers JSON DB (ligero, migrable 1:1 a Cloudflare D1)
function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// Inicializar catálogo starter de SVGs si está vacío
function ensureStarterSvgs() {
  const existing = readJson(SVGS_DB_PATH, null);
  if (existing && Array.isArray(existing) && existing.length > 0) return;

  const starters = [
    {
      id: 'svg-wan-crown',
      name: 'WAN Emblema Core',
      category: 'Marca WAN',
      technique: 'AMBOS',
      minWidthCm: 4,
      url: '/svgs/wan-emblema.svg',
      active: true,
      embroideryReady: true,
      colorCount: 1,
      warnings: [],
      createdAt: new Date().toISOString()
    },
    {
      id: 'svg-street-star',
      name: 'Estrella Y2K Street',
      category: 'Streetwear',
      technique: 'AMBOS',
      minWidthCm: 5,
      url: '/svgs/street-star.svg',
      active: true,
      embroideryReady: true,
      colorCount: 1,
      warnings: [],
      createdAt: new Date().toISOString()
    },
    {
      id: 'svg-ec-condor',
      name: 'Crest Andino Minimal',
      category: 'Ecuador',
      technique: 'BORDADO',
      minWidthCm: 5,
      url: '/svgs/crest-andino.svg',
      active: true,
      embroideryReady: true,
      colorCount: 2,
      warnings: [],
      createdAt: new Date().toISOString()
    },
    {
      id: 'svg-heavy-stamp',
      name: 'Sello Heavyweight 400G',
      category: 'Tipografía',
      technique: 'DTF_TEXTIL',
      minWidthCm: 8,
      url: '/svgs/stamp-heavyweight.svg',
      active: true,
      embroideryReady: true,
      colorCount: 2,
      warnings: [],
      createdAt: new Date().toISOString()
    }
  ];

  // Si copiamos el logo master de WAN, incluirlo primero
  const masterLogoPath = path.join(PUBLIC_DIR, 'svgs', 'wan-logo-master.svg');
  if (fs.existsSync(masterLogoPath)) {
    starters.unshift({
      id: 'svg-wan-master',
      name: 'WAN Logo Oficial B&W',
      category: 'Marca WAN',
      technique: 'AMBOS',
      minWidthCm: 4,
      url: '/svgs/wan-logo-master.svg',
      active: true,
      embroideryReady: true,
      colorCount: 1,
      warnings: [],
      createdAt: new Date().toISOString()
    });
  }

  writeJson(SVGS_DB_PATH, starters);
}

ensureStarterSvgs();

// Middleware con compresión y caché agresiva para modelos 3D (.glb) y SVGs (Web Perf)
app.use(compression());
app.use(express.json({ limit: '25mb' }));
app.use('/models', express.static(path.join(PUBLIC_DIR, 'models'), { maxAge: '30d', immutable: true }));
app.use('/svgs', express.static(path.join(PUBLIC_DIR, 'svgs'), { maxAge: '7d' }));
app.use('/uploads/svgs', express.static(UPLOAD_SVG_DIR, { maxAge: '7d' }));
app.use('/uploads/orders', express.static(UPLOAD_ORDER_DIR, { maxAge: '1d' }));
app.use(express.static(PUBLIC_DIR, { maxAge: '1h' }));

function requireAdmin(req, res, next) {
  const pin = req.headers['x-admin-pin'] || req.query.pin;
  if (pin !== ADMIN_PIN) {
    return res.status(401).json({ error: 'PIN de administrador inválido.' });
  }
  next();
}

const uploadSvg = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'image/svg+xml' || file.originalname.toLowerCase().endsWith('.svg')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos .SVG en alta calidad.'));
    }
  }
});

// ==================== API PÚBLICA (APP MÓVIL) ====================

app.get('/api/catalog', (_req, res) => {
  res.json({
    garments: GARMENTS,
    payment: PAYMENT_CONFIG
  });
});

app.get('/api/svgs', (req, res) => {
  const technique = req.query.technique; // opcional: BORDADO | DTF_TEXTIL
  let svgs = readJson(SVGS_DB_PATH, []).filter(s => s.active !== false);
  if (technique === 'BORDADO') {
    svgs = svgs.filter(s => s.technique === 'BORDADO' || s.technique === 'AMBOS');
  } else if (technique === 'DTF_TEXTIL') {
    svgs = svgs.filter(s => s.technique === 'DTF_TEXTIL' || s.technique === 'AMBOS');
  }
  res.json({ svgs });
});

app.post('/api/orders', (req, res) => {
  try {
    const {
      garmentId,
      colorId,
      colorName,
      colorHex,
      size,
      quantity = 1,
      shippingId,
      customer,
      pieces, // { front: { fabricJson, hasContent, widthCm, heightCm, technique }, ... }
      previewDataUrl
    } = req.body;

    const garment = GARMENTS[garmentId];
    if (!garment) return res.status(400).json({ error: 'Prenda no válida.' });
    if (!customer || !customer.name || !customer.phone) {
      return res.status(400).json({ error: 'Nombre y WhatsApp del cliente son obligatorios.' });
    }

    const activePieceIds = Object.keys(pieces || {}).filter(pid => pieces[pid]?.hasContent);
    if (activePieceIds.length === 0) {
      return res.status(400).json({ error: 'Agrega al menos un diseño en alguna pieza de la prenda.' });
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

    // Guardar preview 3D PNG en disco si fue enviado
    let previewUrl = null;
    if (previewDataUrl && typeof previewDataUrl === 'string' && previewDataUrl.startsWith('data:image/png;base64,')) {
      const base64Data = previewDataUrl.replace(/^data:image\/png;base64,/, '');
      const fileName = `${orderId}_preview.png`;
      fs.writeFileSync(path.join(UPLOAD_ORDER_DIR, fileName), Buffer.from(base64Data, 'base64'));
      previewUrl = `/uploads/orders/${fileName}`;
    }

    const order = {
      id: orderId,
      orderCode,
      status: 'PENDING_PAYMENT', // PENDING_PAYMENT | PAID_PRODUCTION | IN_PRODUCTION | SHIPPED | CANCELLED
      createdAt: new Date().toISOString(),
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
        baseUnitPrice,
        extraPieces,
        extraPiecePrice: garment.extraPiecePrice,
        unitPrice,
        subtotal,
        shippingLabel: shipOpt.label,
        shippingCost: shipOpt.cost,
        total
      },
      customer: {
        name: String(customer.name).trim(),
        phone: String(customer.phone).trim(),
        city: String(customer.city || '').trim(),
        notes: String(customer.notes || '').trim()
      },
      previewUrl
    };

    const orders = readJson(ORDERS_DB_PATH, []);
    orders.unshift(order);
    writeJson(ORDERS_DB_PATH, orders);

    // Construir mensaje de WhatsApp listo para confirmar pago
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

    res.status(201).json({
      order: {
        id: order.id,
        orderCode: order.orderCode,
        status: order.status,
        pricing: order.pricing,
        previewUrl: order.previewUrl
      },
      payment: PAYMENT_CONFIG,
      whatsappUrl
    });
  } catch (err) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'No se pudo crear el pedido.' });
  }
});

// ==================== API ADMIN (SVGs + ÓRDENES + PRODUCCIÓN) ====================

app.get('/api/admin/verify', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/admin/svgs', requireAdmin, (_req, res) => {
  res.json({ svgs: readJson(SVGS_DB_PATH, []) });
});

app.post('/api/admin/svgs', requireAdmin, uploadSvg.single('svgFile'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Adjunta un archivo .SVG.' });

    const rawSvg = req.file.buffer.toString('utf8');
    const { sanitizedSvg, analysis } = sanitizeAndAnalyzeSvg(rawSvg);

    const id = `svg-${crypto.randomBytes(4).toString('hex')}`;
    const safeSlug = (req.body.name || req.file.originalname.replace(/\.svg$/i, ''))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || id;

    const fileName = `${id}-${safeSlug}.svg`;
    fs.writeFileSync(path.join(UPLOAD_SVG_DIR, fileName), sanitizedSvg, 'utf8');

    const record = {
      id,
      name: (req.body.name || safeSlug).trim(),
      category: (req.body.category || 'General').trim(),
      technique: ['DTF_TEXTIL', 'BORDADO', 'AMBOS'].includes(req.body.technique) ? req.body.technique : 'AMBOS',
      minWidthCm: Math.max(2, Number(req.body.minWidthCm) || 4),
      url: `/uploads/svgs/${fileName}`,
      active: true,
      ...analysis,
      createdAt: new Date().toISOString()
    };

    const svgs = readJson(SVGS_DB_PATH, []);
    svgs.unshift(record);
    writeJson(SVGS_DB_PATH, svgs);

    res.status(201).json({ svg: record });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Error al procesar el SVG.' });
  }
});

app.patch('/api/admin/svgs/:id', requireAdmin, (req, res) => {
  const svgs = readJson(SVGS_DB_PATH, []);
  const item = svgs.find(s => s.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'SVG no encontrado.' });

  if (typeof req.body.active === 'boolean') item.active = req.body.active;
  if (typeof req.body.name === 'string') item.name = req.body.name.trim();
  if (typeof req.body.category === 'string') item.category = req.body.category.trim();
  if (['DTF_TEXTIL', 'BORDADO', 'AMBOS'].includes(req.body.technique)) item.technique = req.body.technique;

  writeJson(SVGS_DB_PATH, svgs);
  res.json({ svg: item });
});

app.delete('/api/admin/svgs/:id', requireAdmin, (req, res) => {
  const svgs = readJson(SVGS_DB_PATH, []);
  const idx = svgs.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'SVG no encontrado.' });

  const [removed] = svgs.splice(idx, 1);
  if (removed.url && removed.url.startsWith('/uploads/svgs/')) {
    const filePath = path.join(UPLOAD_SVG_DIR, path.basename(removed.url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }

  writeJson(SVGS_DB_PATH, svgs);
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const status = req.query.status;
  let orders = readJson(ORDERS_DB_PATH, []);
  if (status && status !== 'ALL') {
    orders = orders.filter(o => o.status === status);
  }
  res.json({ orders });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const allowed = ['PENDING_PAYMENT', 'PAID_PRODUCTION', 'IN_PRODUCTION', 'SHIPPED', 'CANCELLED'];
  const nextStatus = req.body.status;
  if (!allowed.includes(nextStatus)) {
    return res.status(400).json({ error: 'Estado de orden no válido.' });
  }

  const orders = readJson(ORDERS_DB_PATH, []);
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Orden no encontrada.' });

  order.status = nextStatus;
  if (nextStatus === 'PAID_PRODUCTION' && !order.paidAt) {
    order.paidAt = new Date().toISOString();
  }
  if (typeof req.body.adminNotes === 'string') {
    order.adminNotes = req.body.adminNotes.trim();
  }

  writeJson(ORDERS_DB_PATH, orders);
  res.json({ order });
});

// Rutas SPA / Admin
app.get('/admin', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

app.listen(PORT, () => {
  console.log(`\n🔥 WAN Apparel 3D Studio corriendo en:`);
  console.log(`   📱 App Cliente: http://localhost:${PORT}`);
  console.log(`   🛠️  Panel Admin: http://localhost:${PORT}/admin (PIN por defecto: ${ADMIN_PIN})\n`);
});
