// Motor de Exportación de Producción WAN Apparel 3D
// Genera un .ZIP por orden con:
// - DTF Textil (Camiseta/Hoodie): PNG transparente 300 DPI a tamaño real en cm + SVG vectorial
// - Bordado (Gorra): SVG vectorial puro calibrado en cm (listo para Wilcom/Hatch) + PNG referencia
// - TECH_PACK.html imprimible con preview 3D, medidas y datos del cliente

const CM_PER_INCH = 2.54;
const TARGET_DPI = 300;

export async function downloadProductionPackage(order, onProgress) {
  const notify = onProgress || (() => {});
  const zip = new window.JSZip();
  const folder = zip.folder(order.orderCode);

  const pieces = Object.values(order.pieces || {}).filter(p => p && p.hasContent && p.fabricJson);
  if (pieces.length === 0) {
    throw new Error('Esta orden no tiene piezas con diseño para exportar.');
  }

  const pieceSummaryRows = [];

  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i];
    notify(`Renderizando pieza ${i + 1}/${pieces.length}: ${piece.label}...`);

    const { svgString, pngBlob, pxW, pxH } = await renderPieceHighRes(piece);
    const cleanLabel = piece.pieceId.toUpperCase();
    const dimsTag = `${piece.widthCm}x${piece.heightCm}cm`;

    // Siempre incluir SVG vectorial limpio calibrado en cm reales
    folder.file(`${order.orderCode}_${cleanLabel}_${dimsTag}_VECTOR.svg`, svgString);

    // Incluir PNG 300 DPI transparente (clave para DTF Textil y referencia visual en Bordado)
    const pngSuffix = piece.technique === 'BORDADO' ? 'REF_BORDADO.png' : 'DTF_300DPI.png';
    folder.file(`${order.orderCode}_${cleanLabel}_${dimsTag}_${pngSuffix}`, pngBlob);

    pieceSummaryRows.push({
      label: piece.label,
      technique: piece.technique === 'BORDADO' ? 'Bordado (SVG → Wilcom/DST)' : 'DTF Textil (PNG 300 DPI)',
      dims: `${piece.widthCm} × ${piece.heightCm} cm`,
      pixels: `${pxW} × ${pxH} px`,
      offsetTopCm: `${piece.offsetTopCm} cm desde costura`
    });
  }

  // Incluir Ficha Técnica (Tech Pack HTML imprimible)
  notify('Generando Ficha Técnica (Tech Pack)...');
  const techPackHtml = buildTechPackHtml(order, pieceSummaryRows);
  folder.file(`${order.orderCode}_TECH_PACK.html`, techPackHtml);

  // Incluir JSON crudo de respaldo
  folder.file(`${order.orderCode}_ORDER_DATA.json`, JSON.stringify(order, null, 2));

  notify('Empaquetando ZIP de producción...');
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${order.orderCode}_PRODUCCION_WAN.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  notify('');
}

async function renderPieceHighRes(piece) {
  const tempCanvasEl = document.createElement('canvas');
  tempCanvasEl.width = piece.canvasW;
  tempCanvasEl.height = piece.canvasH;

  const fc = new window.fabric.StaticCanvas(tempCanvasEl, {
    width: piece.canvasW,
    height: piece.canvasH,
    backgroundColor: 'transparent'
  });

  await new Promise((resolve) => {
    fc.loadFromJSON(piece.fabricJson, () => {
      fc.renderAll();
      resolve();
    });
  });

  // 1. SVG Vectorial puro con dimensiones físicas exactas en cm
  const svgString = fc.toSVG({
    width: `${piece.widthCm}cm`,
    height: `${piece.heightCm}cm`,
    viewBox: {
      x: 0,
      y: 0,
      width: piece.canvasW,
      height: piece.canvasH
    }
  });

  // 2. PNG 300 DPI calculado a partir de los cm reales
  const targetPxW = Math.round((piece.widthCm / CM_PER_INCH) * TARGET_DPI);
  const targetPxH = Math.round((piece.heightCm / CM_PER_INCH) * TARGET_DPI);
  // Tope de seguridad de navegador (máx 4500px lado mayor para evitar OOM en equipos con poca RAM)
  const safeScale = Math.min(targetPxW / piece.canvasW, 4500 / Math.max(piece.canvasW, piece.canvasH));

  const pngDataUrl = fc.toDataURL({
    format: 'png',
    multiplier: safeScale,
    enableRetinaScaling: false
  });

  const pngBlob = await (await fetch(pngDataUrl)).blob();
  fc.dispose();

  return {
    svgString,
    pngBlob,
    pxW: Math.round(piece.canvasW * safeScale),
    pxH: Math.round(piece.canvasH * safeScale)
  };
}

function buildTechPackHtml(order, rows) {
  const previewBlock = order.previewUrl
    ? `<img src="${window.location.origin}${order.previewUrl}" style="max-width:260px;border-radius:12px;border:1px solid #ddd;" />`
    : '<p><em>Sin captura 3D</em></p>';

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Tech Pack ${order.orderCode} — WAN Apparel</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111; max-width: 820px; margin: 24px auto; padding: 0 16px; }
    h1 { margin: 0 0 4px; border-bottom: 3px solid #D70308; padding-bottom: 8px; }
    .grid { display: flex; gap: 24px; margin: 18px 0; align-items: flex-start; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    th, td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; font-size: 13px; }
    th { background: #111; color: #fff; }
    .swatch { display: inline-block; width: 14px; height: 14px; border-radius: 50%; border: 1px solid #333; vertical-align: middle; margin-right: 6px; }
  </style>
</head>
<body>
  <h1>FICHA DE PRODUCCIÓN · ${order.orderCode}</h1>
  <p>Fecha: ${new Date(order.createdAt).toLocaleString()} | Estado: <strong>${order.status}</strong></p>

  <div class="grid">
    <div>${previewBlock}</div>
    <div style="flex:1;">
      <h3>Especificaciones de Prenda</h3>
      <p><strong>Prenda:</strong> ${order.garmentName}</p>
      <p><strong>Técnica Principal:</strong> ${order.technique}</p>
      <p><strong>Color:</strong> <span class="swatch" style="background:${order.colorHex};"></span>${order.colorName} (${order.colorHex})</p>
      <p><strong>Talla:</strong> ${order.size} &nbsp;|&nbsp; <strong>Cantidad:</strong> ${order.quantity}</p>
      <h3>Cliente & Envío</h3>
      <p><strong>Cliente:</strong> ${order.customer.name} (${order.customer.phone})</p>
      <p><strong>Ciudad/Dir:</strong> ${order.customer.city || 'No especificada'}</p>
      <p><strong>Envío:</strong> ${order.pricing.shippingLabel}</p>
      <p><strong>Notas:</strong> ${order.customer.notes || 'Ninguna'}</p>
    </div>
  </div>

  <h3>Piezas a Producir</h3>
  <table>
    <thead>
      <tr>
        <th>Pieza</th>
        <th>Técnica / Archivo</th>
        <th>Tamaño Físico</th>
        <th>Resolución PNG</th>
        <th>Ubicación Referencia</th>
      </tr>
    </thead>
    <tbody>
      ${rows.map(r => `
        <tr>
          <td><strong>${r.label}</strong></td>
          <td>${r.technique}</td>
          <td>${r.dims}</td>
          <td>${r.pixels}</td>
          <td>${r.offsetTopCm}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
</body>
</html>`;
}
