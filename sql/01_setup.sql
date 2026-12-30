-- Olist e-commerce analysis: setup
-- Aditya Vaidya
-- MySQL 8, import the csv files first
-- tables: orders_dataset, order_item_dataset, order_payments_dataset, order_reviews_dataset,
-- customers_dataset, products_dataset, sellers_dataset, category_translation

USE ecommerce;

CREATE INDEX ix_items_order ON order_item_dataset (order_id);
CREATE INDEX ix_payments_order ON order_payments_dataset (order_id);
CREATE INDEX ix_reviews_order ON order_reviews_dataset (order_id);
CREATE INDEX ix_items_product ON order_item_dataset (product_id);
CREATE INDEX ix_customers ON customers_dataset (customer_id);
CREATE INDEX ix_products ON products_dataset (product_id);
CREATE INDEX ix_sellers ON sellers_dataset (seller_id);
CREATE INDEX ix_translation ON category_translation (product_category_name);

-- one row per order
-- payments, reviews and items are grouped first, otherwise the joins repeat rows and revenue is too high
CREATE TABLE order_facts AS
WITH pay AS (
    SELECT order_id, SUM(payment_value) AS paid
    FROM order_payments_dataset
    GROUP BY order_id
),
rev AS (
    SELECT order_id, AVG(review_score) AS review_score
    FROM order_reviews_dataset
    GROUP BY order_id
),
item AS (
    SELECT order_id, SUM(price) AS price, SUM(freight_value) AS freight, COUNT(*) AS items
    FROM order_item_dataset
    GROUP BY order_id
)
SELECT
    o.order_id,
    c.customer_unique_id,
    c.customer_state,
    c.customer_city,
    o.order_status,
    o.order_purchase_timestamp AS ordered_at,
    DATEDIFF(o.order_delivered_customer_date, o.order_purchase_timestamp) AS delivery_days,
    CASE WHEN o.order_delivered_customer_date IS NOT NULL
         THEN DATE(o.order_delivered_customer_date) > DATE(o.order_estimated_delivery_date)
    END AS is_late,
    pay.paid,
    rev.review_score,
    item.price,
    item.freight,
    item.items
FROM orders_dataset o
JOIN customers_dataset c ON o.customer_id = c.customer_id
LEFT JOIN pay ON o.order_id = pay.order_id
LEFT JOIN rev ON o.order_id = rev.order_id
LEFT JOIN item ON o.order_id = item.order_id;

CREATE INDEX ix_facts ON order_facts (order_id);
