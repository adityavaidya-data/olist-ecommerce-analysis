-- Olist e-commerce analysis
-- Aditya Vaidya
-- run 01_setup.sql before this. amounts are in R$

USE ecommerce;


-- 1. overall numbers
SELECT
    COUNT(*) AS orders,
    COUNT(DISTINCT customer_unique_id) AS customers,
    ROUND(SUM(paid), 2) AS revenue,
    ROUND(AVG(paid), 2) AS avg_order_value,
    ROUND(AVG(review_score), 2) AS avg_review,
    ROUND(AVG(delivery_days), 1) AS avg_delivery_days,
    ROUND(AVG(is_late) * 100, 2) AS late_pct
FROM order_facts;


-- 2. weekday vs weekend payments
SELECT
    CASE WHEN DAYOFWEEK(ordered_at) IN (1, 7) THEN 'Weekend' ELSE 'Weekday' END AS day_type,
    COUNT(*) AS orders,
    ROUND(SUM(paid), 2) AS revenue,
    ROUND(AVG(paid), 2) AS avg_order_value
FROM order_facts
GROUP BY day_type
ORDER BY day_type;


-- 3. orders with 5 star review paid by credit card
SELECT COUNT(DISTINCT r.order_id) AS five_star_card_orders
FROM order_reviews_dataset r
JOIN order_payments_dataset p ON r.order_id = p.order_id
WHERE r.review_score = 5
  AND p.payment_type = 'credit_card';


-- 4. average delivery days for pet shop
SELECT
    COUNT(*) AS delivered_orders,
    ROUND(AVG(f.delivery_days), 2) AS avg_delivery_days
FROM order_facts f
WHERE f.delivery_days IS NOT NULL
  AND EXISTS (
      SELECT 1
      FROM order_item_dataset i
      JOIN products_dataset p ON i.product_id = p.product_id
      WHERE i.order_id = f.order_id
        AND p.product_category_name = 'pet_shop'
  );


-- 5. average price and payment, sao paulo city
SELECT
    COUNT(*) AS orders,
    ROUND(SUM(price) / SUM(items), 2) AS avg_item_price,
    ROUND(AVG(paid), 2) AS avg_order_value
FROM order_facts
WHERE customer_city = 'sao paulo';


-- 6. delivery days by review score
SELECT
    ROUND(review_score) AS review_score,
    COUNT(*) AS orders,
    ROUND(AVG(delivery_days), 1) AS avg_delivery_days,
    ROUND(AVG(is_late) * 100, 1) AS late_pct
FROM order_facts
WHERE review_score IS NOT NULL
  AND delivery_days IS NOT NULL
GROUP BY ROUND(review_score)
ORDER BY review_score;


-- 7. reviews: late vs on time
SELECT
    CASE WHEN is_late = 1 THEN 'Late' ELSE 'On time' END AS arrival,
    COUNT(*) AS orders,
    ROUND(AVG(review_score), 2) AS avg_review,
    ROUND(AVG(review_score = 1) * 100, 1) AS one_star_pct,
    ROUND(AVG(review_score = 5) * 100, 1) AS five_star_pct
FROM order_facts
WHERE is_late IS NOT NULL
  AND review_score IS NOT NULL
GROUP BY arrival
ORDER BY arrival;


-- 8. 10 slowest states (min 300 orders)
SELECT
    customer_state,
    COUNT(*) AS orders,
    ROUND(AVG(delivery_days), 1) AS avg_delivery_days,
    ROUND(AVG(is_late) * 100, 1) AS late_pct,
    ROUND(AVG(freight), 2) AS avg_freight
FROM order_facts
GROUP BY customer_state
HAVING COUNT(*) >= 300
ORDER BY avg_delivery_days DESC
LIMIT 10;


-- 9. top 10 categories by sales
SELECT
    COALESCE(t.product_category_name_english, p.product_category_name) AS category,
    COUNT(DISTINCT i.order_id) AS orders,
    ROUND(SUM(i.price), 2) AS sales
FROM order_item_dataset i
JOIN products_dataset p ON i.product_id = p.product_id
LEFT JOIN category_translation t ON p.product_category_name = t.product_category_name
WHERE p.product_category_name IS NOT NULL
GROUP BY category
ORDER BY sales DESC
LIMIT 10;


-- 10. monthly orders and growth
WITH monthly AS (
    SELECT
        DATE_FORMAT(ordered_at, '%Y-%m') AS order_month,
        COUNT(*) AS orders,
        SUM(paid) AS revenue,
        AVG(is_late) AS late_share
    FROM order_facts
    WHERE ordered_at >= '2017-01-01' AND ordered_at < '2018-09-01'
    GROUP BY order_month
)
SELECT
    order_month,
    orders,
    ROUND(revenue, 2) AS revenue,
    ROUND((orders / LAG(orders) OVER (ORDER BY order_month) - 1) * 100, 1) AS growth_pct,
    ROUND(late_share * 100, 1) AS late_pct
FROM monthly
ORDER BY order_month;


-- 11. payment methods
SELECT
    payment_type,
    COUNT(*) AS payments,
    ROUND(SUM(payment_value), 2) AS paid,
    ROUND(SUM(payment_value) * 100 / SUM(SUM(payment_value)) OVER (), 1) AS share_pct,
    ROUND(AVG(payment_installments), 1) AS avg_installments
FROM order_payments_dataset
WHERE payment_type <> 'not_defined'
GROUP BY payment_type
ORDER BY paid DESC;


-- 12. repeat customers
WITH per_customer AS (
    SELECT customer_unique_id, COUNT(*) AS orders
    FROM order_facts
    GROUP BY customer_unique_id
)
SELECT
    COUNT(*) AS customers,
    SUM(orders > 1) AS came_back,
    ROUND(AVG(orders > 1) * 100, 2) AS came_back_pct
FROM per_customer;


-- 13. sales share of the top sellers
WITH ranked AS (
    SELECT
        seller_id,
        SUM(price) AS sales,
        ROW_NUMBER() OVER (ORDER BY SUM(price) DESC) AS rn,
        COUNT(*) OVER () AS sellers
    FROM order_item_dataset
    GROUP BY seller_id
)
SELECT
    MAX(sellers) AS sellers,
    ROUND(SUM(CASE WHEN rn <= sellers * 0.01 THEN sales END) * 100 / SUM(sales), 1) AS top_1_pct_share,
    ROUND(SUM(CASE WHEN rn <= sellers * 0.10 THEN sales END) * 100 / SUM(sales), 1) AS top_10_pct_share
FROM ranked;


-- 14. seller in same state vs different state
SELECT
    CASE WHEN s.seller_state = f.customer_state THEN 'Same state' ELSE 'Different state' END AS route,
    COUNT(DISTINCT f.order_id) AS orders,
    ROUND(AVG(f.delivery_days), 1) AS avg_delivery_days,
    ROUND(AVG(i.freight_value), 2) AS avg_freight_per_item
FROM order_facts f
JOIN order_item_dataset i ON f.order_id = i.order_id
JOIN sellers_dataset s ON i.seller_id = s.seller_id
GROUP BY route
ORDER BY route DESC;
