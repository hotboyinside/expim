CREATE TABLE IF NOT EXISTS products (
  id integer PRIMARY KEY,
  name text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS marketplaces (
  id integer PRIMARY KEY,
  name text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS marketplace_products (
  id integer PRIMARY KEY,
  product_id integer NOT NULL REFERENCES products,
  marketplace_id integer NOT NULL REFERENCES marketplaces,
  external_id text NOT NULL,
  UNIQUE (marketplace_id,external_id),
  UNIQUE (product_id,marketplace_id)
);
CREATE TABLE IF NOT EXISTS receipts (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id integer NOT NULL REFERENCES products,
  date date NOT NULL,
  quantity integer NOT NULL CHECK(quantity > 0),
  price bigint NOT NULL CHECK(price >= 0)
);
CREATE TABLE IF NOT EXISTS sales (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id integer NOT NULL REFERENCES marketplace_products,
  date date NOT NULL,
  quantity integer NOT NULL CHECK(quantity > 0),
  price bigint NOT NULL CHECK(price >= 0),
  external_id text,
  UNIQUE(listing_id,external_id)
);
CREATE TABLE IF NOT EXISTS expenses (
  sale_id integer NOT NULL REFERENCES sales,
  kind text NOT NULL CHECK(kind IN ('commission','logistics','advertising')),
  amount bigint NOT NULL CHECK(amount >= 0),
  PRIMARY KEY(sale_id,kind)
);
CREATE TABLE IF NOT EXISTS sale_allocations (
  sale_id integer NOT NULL REFERENCES sales,
  receipt_id integer NOT NULL REFERENCES receipts,
  quantity integer NOT NULL CHECK(quantity > 0),
  PRIMARY KEY(sale_id,receipt_id)
);
CREATE INDEX IF NOT EXISTS receipts_product_date ON receipts(product_id,date,id);
CREATE INDEX IF NOT EXISTS sales_listing_date ON sales(listing_id,date,id);
CREATE INDEX IF NOT EXISTS allocations_receipt ON sale_allocations(receipt_id);
