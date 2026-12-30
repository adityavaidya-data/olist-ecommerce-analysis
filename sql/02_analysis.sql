-- Author: Aditya Vaidya
-- Olist E-Commerce Analysis: 14 business questions
-- Run 01_setup.sql first. Money is in Brazilian reais (R$).

-- Q1. What are the headline numbers?
SELECT
    COUNT(*)                                 AS orders,
    COUNT(DISTINCT customer_unique_id)       AS customers,
    ROUND(SUM(paid), 2)                      AS revenue,
    ROUND(AVG(paid), 2)                      AS avg_order_value,
    ROUND(AVG(review_score), 2)              AS avg_review,
    ROUND(AVG(delivery_days), 1)             AS avg_delivery_days,
    ROUND(AVG(is_late) * 100, 2)             AS late_pct
FROM order_facts;

-- Q2. Do people spend more on weekdays or weekends?
SELECT
    CASE WHEN DAYOFWEEK(ordered_at) IN (1, 7) THEN 'Weekend' ELSE 'Weekday' END AS day_type,
    COUNT(*)                                 AS orders,
    ROUND(SUM(paid), 2)                      AS revenue,
    ROUND(AVG(paid), 2)                      AS avg_order_value
FROM order_facts
GROUP BY day_type
ORDER BY day_type;

-- Q3. How many five-star orders were paid by credit card?
SELECT COUNT(DISTINCT r.order_id)            AS five_star_card_orders
FROM order_reviews_dataset r
JOIN order_payments_dataset p USING (order_id)
WHERE r.review_score = 5
  AND p.payment_type = 'credit_card';

-- Q4. How long does a pet shop order take to arrive?
SELECT
    COUNT(*)                                 AS delivered_orders,
    ROUND(AVG(f.delivery_days), 2)           AS avg_delivery_days
FROM order_facts f
WHERE f.delivery_days IS NOT NULL
  AND EXISTS (
      SELECT 1
      FROM order_item_dataset i
      JOIN products_dataset p USING (product_id)
      WHERE i.order_id = f.order_id
        AND p.product_category_name = 'pet_shop'
  );

-- Q5. What do customers in Sao Paulo city pay?
SELECT
    COUNT(*)                                 AS orders,
    ROUND(SUM(price) / SUM(items), 2)        AS avg_item_price,
    ROUND(AVG(paid), 2)                      AS avg_order_value
FROM order_facts
WHERE customer_city = 'sao paulo';

-- Q6. Does a longer wait mean a lower review?
SELECT
    ROUND(review_score)                      AS review_score,
    COUNT(*)                                 AS orders,
    ROUND(AVG(delivery_days), 1)             AS avg_delivery_days,
    ROUND(AVG(is_late) * 100, 1)             AS late_pct
FROM order_facts
WHERE review_score IS NOT NULL
  AND delivery_days IS NOT NULL
GROUP BY ROUND(review_score)
ORDER BY review_score;

-- Q7. What does one late parcel do to a review?
SELECT
    CASE WHEN is_late = 1 THEN 'Late' ELSE 'On time' END AS arrival,
    COUNT(*)                                 AS orders,
    ROUND(AVG(review_score), 2)              AS avg_review,
    ROUND(AVG(review_score = 1) * 100, 1)    AS one_star_pct,
    ROUND(AVG(review_score = 5) * 100, 1)    AS five_star_pct
FROM order_facts
WHERE is_late IS NOT NULL
  AND review_score IS NOT NULL
GROUP BY arrival
ORDER BY arrival;

-- Q8. Which states wait longest?
SELECT
    customer_state,
    COUNT(*)                                 AS orders,
    ROUND(AVG(delivery_days), 1)             AS avg_delivery_days,
    ROUND(AVG(is_late) * 100, 1)             AS late_pct,
    ROUND(AVG(freight), 2)                   AS avg_freight
FROM order_facts
GROUP BY customer_state
HAVING COUNT(*) >= 300
ORDER BY avg_delivery_days DESC
LIMIT 10;

-- Q9. Which categories sell the most?
SELECT
    COALESCE(t.product_category_name_english, p.product_category_name) AS category,
    COUNT(DISTINCT i.order_id)               AS orders,
    ROUND(SUM(i.price), 2)                   AS sales
FROM order_item_dataset i
JOIN products_dataset p USING (product_id)
LEFT JOIN category_translation t USING (product_category_name)
WHERE p.product_category_name IS NOT NULL
GROUP BY category
ORDER BY sales DESC
LIMIT 10;

-- Q10. How did orders grow month by month?
WITH monthly AS (
    SELECT
        DATE_FORMAT(ordered_at, '%Y-%m')     AS order_month,
        COUNT(*)                             AS orders,
        SUM(paid)                            AS revenue,
        AVG(is_late)                         AS late_share
    FROM order_facts
    WHERE ordered_at >= '2017-01-01' AND ordered_at < '2018-09-01'
    GROUP BY order_month
)
SELECT
    order_month,
    orders,
    ROUND(revenue, 2)                        AS revenue,
    ROUND((orders / LAG(orders) OVER (ORDER BY order_month) - 1) * 100, 1) AS growth_pct,
    ROUND(late_share * 100, 1)               AS late_pct
FROM monthly
ORDER BY order_month;

-- Q11. How do people pay?
SELECT
    payment_type,
    COUNT(*)                                 AS payments,
    ROUND(SUM(payment_value), 2)             AS paid,
    ROUND(SUM(payment_value) * 100 / SUM(SUM(payment_value)) OVER (), 1) AS share_pct,
    ROUND(AVG(payment_installments), 1)      AS avg_installments
FROM order_payments_dataset
WHERE payment_type <> 'not_defined'
GROUP BY payment_type
ORDER BY paid DESC;

-- Q12. Do customers come back?
WITH per_customer AS (
    SELECT customer_unique_id, COUNT(*) AS orders
    FROM order_facts
    GROUP BY customer_unique_id
)
SELECT
    COUNT(*)                                 AS customers,
    SUM(orders > 1)                          AS came_back,
    ROUND(AVG(orders > 1) * 100, 2)          AS came_back_pct
FROM per_customer;

-- Q13. How much of the sales come from the top sellers?
WITH ranked AS (
    SELECT
        seller_id,
        SUM(price)                                       AS sales,
        ROW_NUMBER() OVER (ORDER BY SUM(price) DESC)     AS rn,
        COUNT(*)     OVER ()                             AS sellers
    FROM order_item_dataset
    GROUP BY seller_id
)
SELECT
    MAX(sellers)                             AS sellers,
    ROUND(SUM(CASE WHEN rn <= sellers * 0.01 THEN sales END) * 100 / SUM(sales), 1) AS top_1_pct_share,
    ROUND(SUM(CASE WHEN rn <= sellers * 0.10 THEN sales END) * 100 / SUM(sales), 1) AS top_10_pct_share
FROM ranked;

-- Q14. Is a seller in the same state faster and cheaper?
SELECT
    CASE WHEN s.seller_state = f.customer_state THEN 'Same state' ELSE 'Different state' END AS route,
    COUNT(DISTINCT f.order_id)               AS orders,
    ROUND(AVG(f.delivery_days), 1)           AS avg_delivery_days,
    ROUND(AVG(i.freight_value), 2)           AS avg_freight_per_item
FROM order_facts f
JOIN order_item_dataset i USING (order_id)
JOIN sellers_dataset s USING (seller_id)
GROUP BY route
ORDER BY route DESC;
