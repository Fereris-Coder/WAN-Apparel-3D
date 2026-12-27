CREATE TABLE IF NOT EXISTS svgs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  technique TEXT NOT NULL,
  min_width_cm REAL DEFAULT 4,
  url TEXT NOT NULL,
  svg_content TEXT,
  active INTEGER DEFAULT 1,
  embroidery_ready INTEGER DEFAULT 1,
  path_count INTEGER DEFAULT 0,
  color_count INTEGER DEFAULT 1,
  warnings_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
  created_at TEXT NOT NULL,
  paid_at TEXT,
  garment_id TEXT NOT NULL,
  garment_name TEXT NOT NULL,
  technique TEXT NOT NULL,
  total REAL NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  preview_data_url TEXT,
  order_json TEXT NOT NULL
);
