// ESM sanitizador y validador de SVG para Cloudflare Worker

export function sanitizeAndAnalyzeSvg(rawSvg) {
  if (!rawSvg || typeof rawSvg !== 'string') {
    throw new Error('Archivo SVG vacío o inválido.');
  }

  let svg = rawSvg.trim();
  if (!/<svg[\s>]/i.test(svg)) {
    throw new Error('El archivo no contiene una etiqueta raíz <svg> válida.');
  }

  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/javascript:/gi, '');

  const viewBoxMatch = svg.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  let viewBox = viewBoxMatch ? viewBoxMatch[1].trim() : null;

  if (!viewBox) {
    const wMatch = svg.match(/<svg[^>]*\swidth\s*=\s*["']([\d.]+)/i);
    const hMatch = svg.match(/<svg[^>]*\sheight\s*=\s*["']([\d.]+)/i);
    if (wMatch && hMatch) {
      viewBox = `0 0 ${wMatch[1]} ${hMatch[1]}`;
      svg = svg.replace(/<svg/i, `<svg viewBox="${viewBox}"`);
    }
  }

  const warnings = [];
  const hasUnoutlinedText = /<text[\s>]/i.test(svg);
  const hasRasterImage = /<image[\s>]/i.test(svg);
  const hasGradients = /<(linearGradient|radialGradient)[\s>]/i.test(svg);
  const pathCount = (svg.match(/<(path|polygon|rect|circle|ellipse|polyline)\b/gi) || []).length;

  if (!viewBox) warnings.push('Sin atributo viewBox: puede escalar de forma impredecible.');
  if (hasUnoutlinedText) warnings.push('Contiene <text> sin convertir a curvas (outlines).');
  if (hasRasterImage) warnings.push('Contiene imagen raster (<image>) incrustada. No es vector puro para bordado.');
  if (hasGradients) warnings.push('Contiene degradados: apto para DTF Textil, pero simplificar para Bordado.');

  const colorMatches = svg.match(/#[0-9a-fA-F]{3,6}\b/g) || [];
  const uniqueColors = [...new Set(colorMatches.map(c => c.toUpperCase()))];
  const embroideryReady = !hasRasterImage && !hasGradients && uniqueColors.length <= 8;

  return {
    sanitizedSvg: svg,
    analysis: {
      viewBox: viewBox || '0 0 500 500',
      pathCount,
      uniqueColors,
      colorCount: uniqueColors.length,
      hasUnoutlinedText,
      hasRasterImage,
      hasGradients,
      embroideryReady,
      warnings
    }
  };
}
