// Editor 2D por piezas con Fabric.js: mantiene un estado independiente por cada pieza de la prenda
// y sincroniza en tiempo real el canvas resultante hacia el visor 3D.

export class PieceArtboardManager {
  constructor(canvasEl, onUpdate, onClipChange) {
    this.canvasEl = canvasEl;
    this.onUpdate = onUpdate || (() => {});
    this.onClipChange = onClipChange || (() => {});
    this.pieceStates = new Map(); // pieceId -> fabricJSON
    this.pieceCanvasCache = new Map(); // pieceId -> HTMLCanvasElement snapshot
    this.currentPiece = null;
    this.clipRectBounds = null; // { left, top, right, bottom }
    this.syncTimer = null;

    this.fabricCanvas = new window.fabric.Canvas(canvasEl, {
      width: 560,
      height: 720,
      backgroundColor: 'transparent',
      preserveObjectStacking: true,
      controlsAboveOverlay: true,
      allowTouchScrolling: false,
      selectionColor: 'rgba(215, 3, 8, 0.14)',
      selectionBorderColor: '#D70308',
      selectionLineWidth: 2
    });

    // Estilo de controles táctiles amplios para manejo cómodo con 1 pulgar en móvil
    window.fabric.Object.prototype.set({
      cornerColor: '#D70308',
      cornerStrokeColor: '#FFFFFF',
      cornerStyle: 'circle',
      cornerSize: window.innerWidth < 980 ? 20 : 14,
      touchCornerSize: 36,
      transparentCorners: false,
      borderColor: '#D70308',
      padding: 8
    });

    const triggerSync = () => this._scheduleSync();
    this.fabricCanvas.on('object:modified', triggerSync);
    this.fabricCanvas.on('object:added', triggerSync);
    this.fabricCanvas.on('object:removed', triggerSync);
    this.fabricCanvas.on('object:moving', triggerSync);
    this.fabricCanvas.on('object:scaling', (e) => {
      // Protección anti-pixelación para imágenes raster (scale-down only si supera 1.0x nativo)
      const obj = e.target;
      if (obj && obj.wanMaxScale && obj.type === 'image') {
        if (obj.scaleX > obj.wanMaxScale) obj.scaleX = obj.wanMaxScale;
        if (obj.scaleY > obj.wanMaxScale) obj.scaleY = obj.wanMaxScale;
      }
      triggerSync();
    });
    this.fabricCanvas.on('object:rotating', triggerSync);
    window.addEventListener('resize', () => this.fitToViewport());
    const wrapEl = this.canvasEl.closest('.artboard-wrap');
    if (wrapEl && typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this.fitToViewport());
      this._resizeObserver.observe(wrapEl);
    }
  }

  fitToViewport() {
    if (!this.currentPiece) return;
    const wrap = this.canvasEl.closest('.artboard-wrap');
    if (!wrap || wrap.clientWidth < 40 || wrap.clientHeight < 40) return;
    const isMobile = window.innerWidth < 980;
    const padW = isMobile ? 42 : 64;
    const padH = isMobile ? 44 : 86;
    const availW = Math.max(120, wrap.clientWidth - padW);
    const availH = Math.max(120, wrap.clientHeight - padH);
    const scale = Math.min(availW / this.currentPiece.canvasW, availH / this.currentPiece.canvasH, 1);
    const cssW = Math.round(this.currentPiece.canvasW * scale);
    const cssH = Math.round(this.currentPiece.canvasH * scale);
    this.fabricCanvas.setDimensions({ width: `${cssW}px`, height: `${cssH}px` }, { cssOnly: true });
    this.fabricCanvas.calcOffset();
  }

  resetAllPieces() {
    this.pieceStates.clear();
    this.pieceCanvasCache.clear();
    this.currentPiece = null;
    this.fabricCanvas.clear();
  }

  async selectPiece(piece) {
    // Guardar pieza anterior antes de cambiar
    if (this.currentPiece) {
      this._saveCurrentPieceState();
    }

    this.currentPiece = piece;
    this.fabricCanvas.setDimensions({ width: piece.canvasW, height: piece.canvasH });
    this.fabricCanvas.clear();
    this.fitToViewport();

    // Aplicar ClipPath real exactamente al 4% de margen (coincide 1:1 con .guide-cut-line)
    // Así el usuario ve en vivo dónde se corta el diseño si sale del área imprimible/bordable.
    const padX = Math.round(piece.canvasW * 0.04);
    const padY = Math.round(piece.canvasH * 0.04);
    const clipW = piece.canvasW - padX * 2;
    const clipH = piece.canvasH - padY * 2;
    this.clipRectBounds = { left: padX, top: padY, right: padX + clipW, bottom: padY + clipH };
    this.fabricCanvas.clipPath = new window.fabric.Rect({
      left: padX,
      top: padY,
      width: clipW,
      height: clipH,
      absolutePositioned: true
    });

    const savedJson = this.pieceStates.get(piece.id);
    if (savedJson) {
      await new Promise((resolve) => {
        this.fabricCanvas.loadFromJSON(savedJson, () => {
          this.fabricCanvas.clipPath = new window.fabric.Rect({
            left: padX,
            top: padY,
            width: clipW,
            height: clipH,
            absolutePositioned: true
          });
          this.fabricCanvas.renderAll();
          resolve();
        });
      });
    } else {
      this.fabricCanvas.renderAll();
    }

    this._emitSyncNow();
  }

  _saveCurrentPieceState() {
    if (!this.currentPiece) return;
    const json = this.fabricCanvas.toJSON(['wanSvgUrl', 'wanSvgId', 'wanMaxScale', 'wanTechnique']);
    this.pieceStates.set(this.currentPiece.id, json);
  }

  _scheduleSync() {
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => this._emitSyncNow(), 45);
  }

  _emitSyncNow() {
    if (!this.currentPiece) return;
    this._saveCurrentPieceState();

    const objs = this.fabricCanvas.getObjects();
    const hasContent = objs.length > 0;

    // Detectar si algún objeto cruza el límite de corte (clipRectBounds)
    let isClipping = false;
    if (this.clipRectBounds && objs.length > 0) {
      const b = this.clipRectBounds;
      for (const o of objs) {
        const rect = o.getBoundingRect(true, true);
        if (
          rect.left < b.left - 1 ||
          rect.top < b.top - 1 ||
          rect.left + rect.width > b.right + 1 ||
          rect.top + rect.height > b.bottom + 1
        ) {
          isClipping = true;
          break;
        }
      }
    }
    this.onClipChange(isClipping);

    // Render limpio sin bordes de selección para proyectar al 3D
    const activeObj = this.fabricCanvas.getActiveObject();
    if (activeObj) this.fabricCanvas.discardActiveObject();
    this.fabricCanvas.renderAll();

    const offscreen = document.createElement('canvas');
    offscreen.width = this.currentPiece.canvasW;
    offscreen.height = this.currentPiece.canvasH;
    const ctx = offscreen.getContext('2d');
    const src = this.fabricCanvas.lowerCanvasEl;
    // Escalar explícitamente de src.width×src.height (Retina DPR 2x/3x en móviles) a canvasW×canvasH
    ctx.drawImage(src, 0, 0, src.width, src.height, 0, 0, offscreen.width, offscreen.height);

    if (activeObj) {
      this.fabricCanvas.setActiveObject(activeObj);
      this.fabricCanvas.renderAll();
    }

    this.pieceCanvasCache.set(this.currentPiece.id, offscreen);
    this.onUpdate(this.currentPiece, offscreen, hasContent);
  }

  addSvgFromUrl(svgRecord, tintColor = null) {
    if (!this.currentPiece) return;
    window.fabric.loadSVGFromURL(svgRecord.url, (objects, options) => {
      if (!objects || !objects.length) return;
      const group = window.fabric.util.groupSVGElements(objects, options);
      const maxW = this.currentPiece.canvasW * 0.58;
      const maxH = this.currentPiece.canvasH * 0.58;
      const scale = Math.min(maxW / (group.width || 200), maxH / (group.height || 200));

      group.set({
        left: this.currentPiece.canvasW / 2,
        top: this.currentPiece.canvasH / 2,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
        wanSvgUrl: svgRecord.url,
        wanSvgId: svgRecord.id,
        wanTechnique: this.currentPiece.technique
      });

      if (tintColor) {
        this._applyColorToObject(group, tintColor);
      }

      this.fabricCanvas.add(group);
      this.fabricCanvas.setActiveObject(group);
      this.fabricCanvas.renderAll();
      this._emitSyncNow();
    });
  }

  addText(textValue, colorHex = '#FFFFFF', fontFamily = 'Impact, Arial Black, sans-serif') {
    if (!this.currentPiece || !textValue.trim()) return;
    const itext = new window.fabric.IText(textValue.trim(), {
      left: this.currentPiece.canvasW / 2,
      top: this.currentPiece.canvasH / 2,
      originX: 'center',
      originY: 'center',
      fill: colorHex,
      fontFamily,
      fontSize: Math.round(this.currentPiece.canvasW * 0.11),
      fontWeight: 'bold',
      textAlign: 'center',
      wanTechnique: this.currentPiece.technique
    });
    this.fabricCanvas.add(itext);
    this.fabricCanvas.setActiveObject(itext);
    this.fabricCanvas.renderAll();
    this._emitSyncNow();
  }

  addUploadedImage(dataUrl) {
    if (!this.currentPiece) return;
    window.fabric.Image.fromURL(dataUrl, (img) => {
      const maxW = this.currentPiece.canvasW * 0.65;
      const maxH = this.currentPiece.canvasH * 0.65;
      const fitScale = Math.min(maxW / img.width, maxH / img.height, 1);

      img.set({
        left: this.currentPiece.canvasW / 2,
        top: this.currentPiece.canvasH / 2,
        originX: 'center',
        originY: 'center',
        scaleX: fitScale,
        scaleY: fitScale,
        wanMaxScale: Math.min(1.15, fitScale * 1.4),
        wanTechnique: this.currentPiece.technique
      });

      this.fabricCanvas.add(img);
      this.fabricCanvas.setActiveObject(img);
      this.fabricCanvas.renderAll();
      this._emitSyncNow();
    });
  }

  recolorSelected(hex) {
    const obj = this.fabricCanvas.getActiveObject();
    if (!obj) return false;
    this._applyColorToObject(obj, hex);
    this.fabricCanvas.renderAll();
    this._emitSyncNow();
    return true;
  }

  _applyColorToObject(obj, hex) {
    if (obj.type === 'i-text' || obj.type === 'text') {
      obj.set('fill', hex);
    } else if (obj._objects && Array.isArray(obj._objects)) {
      for (const child of obj._objects) {
        if (child.fill && child.fill !== 'none' && child.fill !== 'transparent') {
          child.set('fill', hex);
        }
        if (child.stroke && child.stroke !== 'none') {
          child.set('stroke', hex);
        }
      }
    } else {
      if (obj.fill && obj.fill !== 'none') obj.set('fill', hex);
      if (obj.stroke && obj.stroke !== 'none') obj.set('stroke', hex);
    }
  }

  centerSelected() {
    const obj = this.fabricCanvas.getActiveObject();
    if (!obj) return;
    obj.center();
    obj.setCoords();
    this.fabricCanvas.renderAll();
    this._emitSyncNow();
  }

  deleteSelected() {
    const obj = this.fabricCanvas.getActiveObject();
    if (!obj) return;
    this.fabricCanvas.remove(obj);
    this.fabricCanvas.renderAll();
    this._emitSyncNow();
  }

  clearCurrentPiece() {
    this.fabricCanvas.clear();
    this.fabricCanvas.renderAll();
    this._emitSyncNow();
  }

  getPiecesPayload(garment) {
    if (this.currentPiece) this._saveCurrentPieceState();
    const payload = {};
    for (const p of garment.pieces) {
      const json = this.pieceStates.get(p.id);
      const hasContent = Boolean(json && Array.isArray(json.objects) && json.objects.length > 0);
      payload[p.id] = {
        pieceId: p.id,
        label: p.label,
        widthCm: p.widthCm,
        heightCm: p.heightCm,
        canvasW: p.canvasW,
        canvasH: p.canvasH,
        offsetTopCm: p.offsetTopCm,
        technique: p.technique,
        hasContent,
        fabricJson: hasContent ? json : null
      };
    }
    return payload;
  }
}
