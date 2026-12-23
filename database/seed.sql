INSERT INTO products VALUES (1,'Товар А'),(2,'Товар Б');
INSERT INTO marketplaces VALUES (1,'Ozon'),(2,'Wildberries');
INSERT INTO marketplace_products VALUES (1,1,1,'oz-a'),(2,1,2,'wb-a'),(3,2,1,'oz-b'),(4,2,2,'wb-b');
INSERT INTO receipts(product_id,date,quantity,price) VALUES
  (1,'2026-12-01',1,80000),(1,'2026-12-03',3,100000),(2,'2026-12-04',5,60000);
INSERT INTO sales(listing_id,date,quantity,price,external_id) VALUES
  (1,'2026-12-05',2,150000,'demo-1'),(2,'2026-12-06',1,150000,'demo-2'),(3,'2026-12-07',2,120000,'demo-3');
INSERT INTO expenses(sale_id,kind,amount)
SELECT id,'commission',CASE external_id WHEN 'demo-1' THEN 30000 WHEN 'demo-2' THEN 15000 ELSE 24000 END FROM sales
UNION ALL SELECT id,'logistics',CASE external_id WHEN 'demo-1' THEN 10000 WHEN 'demo-2' THEN 5000 ELSE 12000 END FROM sales
UNION ALL SELECT id,'advertising',CASE external_id WHEN 'demo-1' THEN 15000 WHEN 'demo-2' THEN 10000 ELSE 8000 END FROM sales;
