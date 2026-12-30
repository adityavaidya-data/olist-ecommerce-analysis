-- Author: Aditya Vaidya
-- Olist E-Commerce Analysis: setup
-- Load the nine Olist CSV files into the tables below first, then run this file once (MySQL 8).
-- Tables: orders_dataset, order_item_dataset, order_payments_dataset, order_reviews_dataset,
--         customers_dataset, products_dataset, sellers_dataset, category_translation

USE ecommerce;

CREATE INDEX ix_items_order    ON order_item_dataset (order_id);
CREATE INDEX ix_payments_order ON order_payments_dataset (order_id);
CREATE INDEX ix_reviews_order  ON order_reviews_dataset (order_id);
CREATE INDEX ix_items_product  ON order_item_dataset (product_id);
CREATE INDEX ix_customers      ON customers_dataset (customer_id);
CREATE INDEX ix_products       ON products_dataset (product_id);
CREATE INDEX ix_sellers        ON sellers_dataset (seller_id);
CREATE INDEX ix_translation    ON category_translation (product_category_name);

-- One row per order. Payments, reviews and items are each summed to the order
-- BEFORE joining, so an order with 3 items and 2 payments is never counted 6 times.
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
    o.order_purchase_timestamp                                                    AS ordered_at,
    DATEDIFF(o.order_delivered_customer_date, o.order_purchase_timestamp)         AS delivery_days,
    CASE WHEN o.order_delivered_customer_date IS NOT NULL
         THEN DATE(o.order_delivered_customer_date) > DATE(o.order_estimated_delivery_date)
    END                                                                           AS is_late,
    pay.paid,
    rev.review_score,
    item.price,
    item.freight,
    item.items
FROM orders_dataset o
JOIN customers_dataset c USING (customer_id)
LEFT JOIN pay  USING (order_id)
LEFT JOIN rev  USING (order_id)
LEFT JOIN item USING (order_id);

CREATE INDEX ix_facts ON order_facts (order_id);
