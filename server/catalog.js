// Fuente única de verdad — Catálogo Oficial de Ropa WAN (confirmado 25-dic-2026 en catalog-data.js)
// Prendas lisas de catálogo (Camiseta $16.50, Buzo $24.90, Hoodie $29.00, Gorra Bordada $18.00)

const VOLUME_TIERS = [
  { minQty: 1, maxQty: 1, discountPercent: 0, label: 'Precio online' },
  { minQty: 2, maxQty: 2, discountPercent: 10, label: 'Lleva 2 (-10%)' },
  { minQty: 3, maxQty: 5, discountPercent: 15, label: 'Lleva 3 a 5 (-15%)' },
  { minQty: 6, maxQty: 11, discountPercent: 20, label: 'Pack Amigos 6+ (-20%)' },
  { minQty: 12, maxQty: 23, discountPercent: 22, label: 'Mayorista Docena (-22%)' },
  { minQty: 24, maxQty: 9999, discountPercent: 25, label: 'Corporativo 24+ (-25%)' }
];

const GARMENTS = {
  tshirt: {
    id: 'tshirt',
    name: 'Camiseta Personalizada (Algodón)',
    shortName: 'Camiseta',
    subtitle: 'Algodón · 1 estampado incluido (+$1.50 área extra)',
    technique: 'DTF_TEXTIL',
    techniqueLabel: 'DTF Textil (300 DPI)',
    modelUrl: '/models/tshirt.glb',
    priceRegular: 16.50,
    pricePromo: 16.50,
    promoActive: false,
    extraPiecePrice: 1.50,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'blanco', name: 'Blanco', hex: '#f7f7f5' },
      { id: 'negro', name: 'Negro', hex: '#141414' },
      { id: 'beige-hueso', name: 'Beige hueso', hex: '#e8dfcf' },
      { id: 'arena', name: 'Arena', hex: '#c9cbcf' },
      { id: 'chocolate', name: 'Chocolate', hex: '#b48b5e' },
      { id: 'azul-petroleo', name: 'Azul petróleo', hex: '#1d2b44' },
      { id: 'vino', name: 'Vino', hex: '#6e1630' },
      { id: 'fucsia', name: 'Fucsia', hex: '#d81b72' },
      { id: 'rosado-bebe', name: 'Rosado bebé', hex: '#f2b6cb' }
    ],
    pieces: [
      {
        id: 'front',
        label: 'Pecho',
        widthCm: 28,
        heightCm: 36,
        canvasW: 560,
        canvasH: 720,
        offsetTopCm: 7,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [0, 0.04, 2.5], rayDir: [0, 0, -1], size: [0.58, 0.75, 0.85], camPos: [0, 0.08, 2.7] }
      },
      {
        id: 'back',
        label: 'Espalda',
        widthCm: 30,
        heightCm: 40,
        canvasW: 600,
        canvasH: 800,
        offsetTopCm: 8,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [0, 0.04, -2.5], rayDir: [0, 0, 1], size: [0.60, 0.80, 0.85], camPos: [0, 0.08, -2.7] }
      },
      {
        id: 'sleeve_left',
        label: 'Manga Izq.',
        widthCm: 10,
        heightCm: 10,
        canvasW: 400,
        canvasH: 400,
        offsetTopCm: 12,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [2.5, 0.22, 0], rayDir: [-1, 0, 0], size: [0.24, 0.24, 0.65], camPos: [2.5, 0.25, 0.6] }
      },
      {
        id: 'sleeve_right',
        label: 'Manga Der.',
        widthCm: 10,
        heightCm: 10,
        canvasW: 400,
        canvasH: 400,
        offsetTopCm: 12,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [-2.5, 0.22, 0], rayDir: [1, 0, 0], size: [0.24, 0.24, 0.65], camPos: [-2.5, 0.25, 0.6] }
      }
    ]
  },

  buzo: {
    id: 'buzo',
    name: 'Buzo Cuello Redondo (Poliéster)',
    shortName: 'Buzo',
    subtitle: 'Poliéster · 1 estampado incluido (+$1.50 área extra)',
    technique: 'DTF_TEXTIL',
    techniqueLabel: 'DTF Textil (300 DPI)',
    modelUrl: '/models/hoodie.glb',
    priceRegular: 24.90,
    pricePromo: 24.90,
    promoActive: false,
    extraPiecePrice: 1.50,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'blanco', name: 'Blanco', hex: '#f7f7f5' },
      { id: 'crema', name: 'Crema', hex: '#f1ead8' },
      { id: 'rojo', name: 'Rojo', hex: '#d62f3a' },
      { id: 'fucsia', name: 'Fucsia', hex: '#e5337d' },
      { id: 'lila', name: 'Lila', hex: '#d5b4e3' },
      { id: 'verde-oliva', name: 'Verde oliva', hex: '#a3ad6a' }
    ],
    pieces: [
      {
        id: 'front',
        label: 'Pecho',
        widthCm: 28,
        heightCm: 34,
        canvasW: 560,
        canvasH: 680,
        offsetTopCm: 8,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [0, 0.20, 2.5], rayDir: [0, 0, -1], size: [0.36, 0.44, 0.90], camPos: [0, 0.14, 2.15] }
      },
      {
        id: 'back',
        label: 'Espalda',
        widthCm: 30,
        heightCm: 38,
        canvasW: 600,
        canvasH: 760,
        offsetTopCm: 9,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [0, 0.12, -2.5], rayDir: [0, 0, 1], size: [0.40, 0.50, 0.90], camPos: [0, 0.12, -2.15] }
      },
      {
        id: 'sleeve_left',
        label: 'Manga Izq.',
        widthCm: 10,
        heightCm: 28,
        canvasW: 320,
        canvasH: 720,
        offsetTopCm: 14,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [2.5, 0.02, 0], rayDir: [-1, 0, 0], size: [0.24, 0.65, 0.6], camPos: [2.6, 0.15, 0.6] }
      },
      {
        id: 'sleeve_right',
        label: 'Manga Der.',
        widthCm: 10,
        heightCm: 28,
        canvasW: 320,
        canvasH: 720,
        offsetTopCm: 14,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [-2.5, 0.02, 0], rayDir: [1, 0, 0], size: [0.24, 0.65, 0.6], camPos: [-2.6, 0.15, 0.6] }
      }
    ]
  },

  hoodie: {
    id: 'hoodie',
    name: 'Hoodie Personalizado (Poliéster)',
    shortName: 'Hoodie',
    subtitle: 'Poliéster · 1 estampado incluido (+$1.50 área extra)',
    technique: 'DTF_TEXTIL',
    techniqueLabel: 'DTF Textil (300 DPI)',
    modelUrl: '/models/hoodie.glb',
    priceRegular: 29.00,
    pricePromo: 29.00,
    promoActive: false,
    extraPiecePrice: 1.50,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'crema', name: 'Crema', hex: '#efe9dc' },
      { id: 'gris-oscuro', name: 'Gris oscuro', hex: '#555559' },
      { id: 'verde-militar', name: 'Verde militar', hex: '#4b5a3c' },
      { id: 'camel', name: 'Camel', hex: '#c08a4a' },
      { id: 'vino', name: 'Vino', hex: '#6d1a36' },
      { id: 'rojo', name: 'Rojo', hex: '#d3262e' },
      { id: 'lila', name: 'Lila', hex: '#b89be0' },
      { id: 'amarillo', name: 'Amarillo', hex: '#f2b81c' },
      { id: 'verde-limon', name: 'Verde limón', hex: '#a6e22e' },
      { id: 'rosado', name: 'Rosado', hex: '#f4b6c6' }
    ],
    pieces: [
      {
        id: 'front',
        label: 'Pecho',
        widthCm: 26,
        heightCm: 30,
        canvasW: 520,
        canvasH: 600,
        offsetTopCm: 8,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [0, 0.20, 2.5], rayDir: [0, 0, -1], size: [0.35, 0.40, 0.90], camPos: [0, 0.14, 2.15] }
      },
      {
        id: 'back',
        label: 'Espalda',
        widthCm: 30,
        heightCm: 38,
        canvasW: 600,
        canvasH: 760,
        offsetTopCm: 10,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [0, 0.12, -2.5], rayDir: [0, 0, 1], size: [0.40, 0.50, 0.90], camPos: [0, 0.12, -2.15] }
      },
      {
        id: 'sleeve_left',
        label: 'Manga Izq.',
        widthCm: 10,
        heightCm: 28,
        canvasW: 320,
        canvasH: 720,
        offsetTopCm: 14,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [2.5, 0.02, 0], rayDir: [-1, 0, 0], size: [0.24, 0.65, 0.6], camPos: [2.6, 0.15, 0.6] }
      },
      {
        id: 'sleeve_right',
        label: 'Manga Der.',
        widthCm: 10,
        heightCm: 28,
        canvasW: 320,
        canvasH: 720,
        offsetTopCm: 14,
        technique: 'DTF_TEXTIL',
        decal: { rayOrigin: [-2.5, 0.02, 0], rayDir: [1, 0, 0], size: [0.24, 0.65, 0.6], camPos: [-2.6, 0.15, 0.6] }
      }
    ]
  },

  cap: {
    id: 'cap',
    name: 'Gorra Trucker / Drill Bordada',
    shortName: 'Gorra Bordada',
    subtitle: 'Estructurada · Bordado Alta Densidad (+$4.00 zona extra)',
    technique: 'BORDADO',
    techniqueLabel: 'Bordado Vectorial (SVG → Wilcom/DST)',
    modelUrl: '/models/cap.glb',
    priceRegular: 18.00,
    pricePromo: 18.00,
    promoActive: false,
    extraPiecePrice: 4.00,
    sizes: ['Única Ajustable'],
    colors: [
      { id: 'blanco', name: 'Blanco', hex: '#f4f4f2' },
      { id: 'negro', name: 'Negro', hex: '#1c1c1e' },
      { id: 'gris', name: 'Gris', hex: '#8e8e93' },
      { id: 'marino', name: 'Marino', hex: '#1f2a44' },
      { id: 'arena', name: 'Arena', hex: '#d8cfc0' }
    ],
    pieces: [
      {
        id: 'cap_front',
        label: 'Frontal (Bordado)',
        widthCm: 11,
        heightCm: 5.5,
        canvasW: 660,
        canvasH: 330,
        offsetTopCm: 2,
        technique: 'BORDADO',
        maxThreadColors: 6,
        decal: { rayOrigin: [0, 0.18, 2.5], rayDir: [0, -0.05, -1], size: [0.68, 0.34, 0.85], camPos: [0, 0.25, 2.2] }
      },
      {
        id: 'cap_left',
        label: 'Lateral Izq.',
        widthCm: 5,
        heightCm: 4,
        canvasW: 400,
        canvasH: 320,
        offsetTopCm: 2,
        technique: 'BORDADO',
        maxThreadColors: 4,
        decal: { rayOrigin: [2.5, 0.12, -0.05], rayDir: [-1, 0, 0], size: [0.36, 0.28, 0.55], camPos: [2.2, 0.22, 0.4] }
      },
      {
        id: 'cap_right',
        label: 'Lateral Der.',
        widthCm: 5,
        heightCm: 4,
        canvasW: 400,
        canvasH: 320,
        offsetTopCm: 2,
        technique: 'BORDADO',
        maxThreadColors: 4,
        decal: { rayOrigin: [-2.5, 0.12, -0.05], rayDir: [1, 0, 0], size: [0.36, 0.28, 0.55], camPos: [-2.2, 0.22, 0.4] }
      },
      {
        id: 'cap_back',
        label: 'Trasero (Arco)',
        widthCm: 8,
        heightCm: 3,
        canvasW: 560,
        canvasH: 210,
        offsetTopCm: 3,
        technique: 'BORDADO',
        maxThreadColors: 3,
        decal: { rayOrigin: [0, 0.15, -2.5], rayDir: [0, 0, 1], size: [0.56, 0.22, 0.55], camPos: [0, 0.25, -2.2] }
      }
    ]
  }
};

const PAYMENT_CONFIG = {
  whatsappPhone: '593983824038',
  deunaPhone: '0983824038',
  deunaHolder: 'Renato Ricaurte Solís / WAN',
  bankName: 'Banco del Pichincha',
  bankAccountType: 'Ahorros',
  bankAccountNumber: '2205716717',
  bankIdNumber: '0504414533',
  bankEmail: 'wonderarticlesnation@gmail.com',
  deliveryLeadTime: '~5 días laborables a nivel nacional',
  volumeTiers: VOLUME_TIERS,
  shippingOptions: [
    { id: 'latacunga_salcedo_ambato', label: 'Latacunga / Salcedo / Ambato (Entrega Gratis)', cost: 0 },
    { id: 'servientrega_ec', label: 'Servientrega Nacional Ecuador (24-48h)', cost: 6.00 },
    { id: 'servientrega_especial', label: 'Parroquia Especial / Oriente', cost: 7.50 },
    { id: 'galapagos', label: 'Galápagos (Servientrega Aéreo)', cost: 11.00 }
  ]
};

module.exports = { GARMENTS, PAYMENT_CONFIG, VOLUME_TIERS };
