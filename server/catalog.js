// Fuente única de verdad para prendas, precios, tallas y artboards por pieza (cm reales)
const GARMENTS = {
  tshirt: {
    id: 'tshirt',
    name: 'Camiseta Heavyweight 240g',
    shortName: 'Camiseta 240g',
    subtitle: 'Algodón peinado Boxy Fit · DTF Textil',
    technique: 'DTF_TEXTIL',
    techniqueLabel: 'DTF Textil Elástico (300 DPI)',
    modelUrl: '/models/tshirt.glb',
    priceRegular: 22.00,
    pricePromo: 18.00,
    promoActive: true,
    costProduction: 8.00,
    extraPiecePrice: 3.50,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'obsidian', name: 'Negro Obsidiana', hex: '#141416' },
      { id: 'bone', name: 'Blanco Hueso', hex: '#F3F1EC' },
      { id: 'charcoal', name: 'Gris Carbón', hex: '#383A40' },
      { id: 'ruby', name: 'Carmesí WAN', hex: '#9E0B10' },
      { id: 'sand', name: 'Arena Heavy', hex: '#C7B8A1' }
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
        decal: { rayOrigin: [0, 0.08, 2.5], rayDir: [0, 0, -1], size: [0.68, 0.86, 0.65], camPos: [0, 0.1, 2.7] }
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
        decal: { rayOrigin: [0, 0.08, -2.5], rayDir: [0, 0, 1], size: [0.72, 0.94, 0.65], camPos: [0, 0.1, -2.7] }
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
        decal: { rayOrigin: [2.5, 0.22, 0], rayDir: [-1, 0, 0], size: [0.28, 0.28, 0.5], camPos: [2.5, 0.25, 0.6] }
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
        decal: { rayOrigin: [-2.5, 0.22, 0], rayDir: [1, 0, 0], size: [0.28, 0.28, 0.5], camPos: [-2.5, 0.25, 0.6] }
      }
    ]
  },

  hoodie: {
    id: 'hoodie',
    name: 'Hoodie Heavyweight 400g',
    shortName: 'Hoodie 400g',
    subtitle: 'Felpa perchada doble capucha · DTF Textil',
    technique: 'DTF_TEXTIL',
    techniqueLabel: 'DTF Textil Heavy (300 DPI)',
    modelUrl: '/models/hoodie.glb',
    priceRegular: 30.00,
    pricePromo: 25.00,
    promoActive: true,
    costProduction: 12.00,
    extraPiecePrice: 4.00,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'obsidian', name: 'Negro Obsidiana', hex: '#121215' },
      { id: 'heather', name: 'Gris Acero', hex: '#4A4D55' },
      { id: 'bone', name: 'Crudo Heavy', hex: '#ECEAE4' },
      { id: 'ruby', name: 'Carmesí Rubí', hex: '#8F0A0F' },
      { id: 'forest', name: 'Verde Oscuro', hex: '#1E352B' }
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
        decal: { rayOrigin: [0, 0.14, 2.5], rayDir: [0, 0, -1], size: [0.62, 0.72, 0.75], camPos: [0, 0.12, 2.8] }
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
        decal: { rayOrigin: [0, 0.05, -2.5], rayDir: [0, 0, 1], size: [0.72, 0.90, 0.75], camPos: [0, 0.1, -2.8] }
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
    name: 'Gorra Estructurada Bordada',
    shortName: 'Gorra Bordada',
    subtitle: '6 Paneles algodón pesado · Bordado Alta Densidad',
    technique: 'BORDADO',
    techniqueLabel: 'Bordado Vectorial (SVG → Wilcom/DST)',
    modelUrl: '/models/cap.glb',
    priceRegular: 18.00,
    pricePromo: 15.00,
    promoActive: true,
    costProduction: 6.50,
    extraPiecePrice: 3.00,
    sizes: ['Única Ajustable'],
    colors: [
      { id: 'obsidian', name: 'Negro Mate', hex: '#141416' },
      { id: 'ruby', name: 'Carmesí Rubí', hex: '#9E0B10' },
      { id: 'bone', name: 'Beige Arena', hex: '#D8CFC0' },
      { id: 'navy', name: 'Azul Marino', hex: '#1B2840' },
      { id: 'white', name: 'Blanco Puro', hex: '#F5F5F7' }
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
        decal: { rayOrigin: [0, 0.18, 2.5], rayDir: [0, -0.05, -1], size: [0.76, 0.38, 0.7], camPos: [0, 0.25, 2.2] }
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
  shippingOptions: [
    { id: 'latacunga_salcedo', label: 'Latacunga / Salcedo (Entrega Gratis)', cost: 0 },
    { id: 'servientrega_ec', label: 'Servientrega Nacional Ecuador (24-48h)', cost: 6.00 },
    { id: 'servientrega_especial', label: 'Parroquia Especial / Oriente', cost: 7.50 },
    { id: 'galapagos', label: 'Galápagos (Servientrega Aéreo)', cost: 11.00 }
  ]
};

module.exports = { GARMENTS, PAYMENT_CONFIG };
