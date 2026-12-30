# Olist E-Commerce Analysis

**Just 7% of parcels are late, but over half of those get one star.** This project uses 99,441 real orders from Olist, a Brazilian online marketplace (September 2016 to October 2018), to find what hurts customers most and what the company could do about it.

### [Interactive story](https://adityavaidya-data.github.io/olist-ecommerce-analysis/) · [Tableau dashboard](https://public.tableau.com/views/Olist_dashboard_17986557327250/Olistdashboard) · [Report (PDF)](report/Olist_Ecommerce_Report.pdf) · [Excel dashboard](excel/Olist_dashboard.xlsx)

[![99,441 orders, one point of light each, forming a map of Brazil](images/01_map.jpg)](https://adityavaidya-data.github.io/olist-ecommerce-analysis/)

## What the data says

| Finding | Number |
|---|---|
| Orders and customers | **99,441** orders from **96,096** people |
| Revenue | **R$16.0 million** |
| Delivered late | **6.8%** |
| One-star reviews, late orders | **53.7%** |
| One-star reviews, on-time orders | **6.6%** |
| Average wait in São Paulo state | **8.7 days** |
| Average wait in Alagoas | **24.5 days** |
| Orders shipped from São Paulo state | **71%** |
| Customers who ordered again | **3.1%** |

## What Olist could do

1. **Protect the promised date**, above all in peak months. 12% of November 2017 orders and 19% of March 2018 orders were late.
2. **Bring sellers closer to the north and northeast.** When the seller is in the same state, delivery takes 8 days instead of 15 and freight costs 43% less per item.
3. **Give people a reason to return.** 97 in 100 customers never ordered again.

These are patterns in past orders. They do not prove that lateness alone causes a bad review.

## The charts

| | |
|---|---|
| ![Late orders and reviews](images/04_late_reviews.jpg) | ![Delivery days and reviews](images/05_days_reviews.jpg) |
| ![Waiting time across Brazil](images/03_waiting.jpg) | ![Where parcels start](images/02_sellers.jpg) |
| ![Orders per day](images/06_black_friday.jpg) | |

## The dashboards

**Tableau** ([open it live](https://public.tableau.com/views/Olist_dashboard_17986557327250/Olistdashboard))

[![Tableau dashboard](images/dashboard_tableau.png)](https://public.tableau.com/views/Olist_dashboard_17986557327250/Olistdashboard)

**Power BI** ([download the `.pbix` file, 53 MB](https://drive.google.com/file/d/1m6wOYt3Gyvow6Ac3TCNLpNcqNUwPzCWa/view))

![Power BI overview page](images/dashboard_powerbi_overview.png)
![Power BI delivery page](images/dashboard_powerbi_delivery.png)

**Excel** ([download](excel/Olist_dashboard.xlsx))

![Excel dashboard](images/dashboard_excel.png)

## What's in this repository

| Folder | What it holds |
|---|---|
| [`sql`](sql) | Setup and 14 business questions in MySQL |
| [`report`](report) | Every question with its query, result and meaning |
| [`excel`](excel) | Dashboard with year and state dropdowns, driven by formulas |
| [`docs`](docs) | The interactive story (plain HTML, CSS, JavaScript and WebGL) |
| [`images`](images) | Charts used on this page |

## How things are counted

- **Late:** the parcel arrived after the date promised at checkout. Undelivered orders are left out.
- **Revenue:** what customers paid, including freight, in Brazilian reais (R$).
- **Customers:** people, matched on `customer_unique_id`. Olist gives every order a new `customer_id`, so counting that column counts orders.
- **One row per order:** payments, reviews and items are summed to the order before joining. Joining them directly counts some orders several times.

**Why Power BI differs a little:** it holds the 96,476 delivered orders and a sample of 9,646 reviews. Every other part of this project uses all 99,441 orders and 99,224 reviews. Power BI also counts only full days in delivery time (12.1 days instead of 12.5).

## Run it yourself

1. Download the [Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) from Kaggle.
2. Load the CSV files into MySQL 8 with the table names listed in `sql/01_setup.sql`.
3. Run `sql/01_setup.sql`, then `sql/02_analysis.sql`.

---

**Aditya Vaidya**, data analyst in Pune · [Portfolio](https://adityavaidya-data.github.io/) · [LinkedIn](https://www.linkedin.com/in/aaditya1305)
