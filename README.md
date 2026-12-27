# WAN Apparel 3D Studio

App móvil-first (PWA) y panel administrativo para personalización de ropa en 3D pieza por pieza (**Camiseta Heavyweight 240g**, **Hoodie Heavyweight 400g** y **Gorra Bordada**).

## Arranque rápido
- Haz doble clic en `START-APPAREL-3D.bat`, o ejecuta `node server/index.js`.
- **App Cliente:** `http://localhost:4000`
- **Panel Admin:** `http://localhost:4000/admin` (PIN por defecto: `2026`, configurable con `WAN_ADMIN_PIN`).

## Modelos 3D gratuitos incluidos (`public/models/`)
- `tshirt.glb` — Camiseta 3D (repositorio open-source Three.js)
- `hoodie.glb` — Hoodie 3D (repositorio open-source 3D Clothes Project)
- `cap.glb` — Gorra 3D para bordado (repositorio open-source cap-embroidery)

## Flujo de Producción
1. El cliente diseña pieza por pieza en el artboard 2D (`Fabric.js`) con vista en vivo en el modelo 3D (`Three.js` + `DecalGeometry`).
2. Confirma su pedido, recibe su código `WAN-TX-XXXX`, datos de **DeUna / Banco del Pichincha** y abre **WhatsApp** con el resumen listo para enviar comprobante.
3. En `/admin`, validas el pago en 1 clic (**Confirmar Pago WhatsApp**) y descargas el **ZIP de Producción**:
   - **Camiseta / Hoodie (DTF Textil):** PNG transparente a 300 DPI a tamaño real en cm + SVG vectorial.
   - **Gorra Bordada:** SVG vectorial puro calibrado en cm (listo para digitalizar en Wilcom/Hatch a `.DST`/`.PES`) + PNG de referencia.
   - **TECH_PACK.html:** Ficha técnica imprimible con captura 3D, talla, color y medidas exactas.
