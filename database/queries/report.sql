-- Сначала сворачиваем обе связи 1:N до одной строки на продажу.
WITH costs AS (
  SELECT a.sale_id, CAST(SUM(a.quantity*r.price) AS bigint) AS cost
  FROM sale_allocations a JOIN receipts r ON r.id=a.receipt_id
  GROUP BY a.sale_id
), fees AS (
  SELECT sale_id,
    MAX(CASE WHEN kind='commission' THEN amount ELSE 0 END) AS commission,
    MAX(CASE WHEN kind='logistics' THEN amount ELSE 0 END) AS logistics,
    MAX(CASE WHEN kind='advertising' THEN amount ELSE 0 END) AS advertising,
    CAST(SUM(amount) AS bigint) AS expenses
  FROM expenses GROUP BY sale_id
)
SELECT s.id, CAST(s.date AS text) AS date, m.product_id AS "productId",
  m.marketplace_id AS "marketplaceId", s.quantity, s.price,
  s.price*s.quantity AS revenue, c.cost, f.commission, f.logistics, f.advertising,
  f.expenses, s.price*s.quantity-c.cost-f.expenses AS profit
FROM sales s JOIN marketplace_products m ON m.id=s.listing_id
JOIN costs c ON c.sale_id=s.id JOIN fees f ON f.sale_id=s.id
ORDER BY s.date, s.id
