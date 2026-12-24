<div align="center">

# StockSense

### Smarter stock decisions, before the shelf goes empty

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

</div>

---

## The problem
Small retailers tie up money in slow-moving stock while their bestsellers run out.

## The solution
StockSense turns everyday sales records into restocking decisions: what is running low, what is likely to sell next and how much to order.

```mermaid
flowchart LR
    A[Record sales] --> B[Track stock]
    B --> C[Forecast demand]
    C --> D[Alert and suggest reorder]
    D --> E[Restock]
    E --> A
```

## Key features
| Area | What you can do |
|---|---|
| **Inventory** | Add, edit and delete products, and restock |
| **Sales** | Record sales and review the full history |
| **Alerts** | See low and critical stock at a glance |
| **Forecasting** | Get demand estimates and reorder suggestions |
| **Insights** | Track trends on dashboard and analytics charts |
| **Account** | Sign in and personalise settings |

Built with React, Recharts, FastAPI, SQLAlchemy, MySQL and NumPy.

---

## Run it locally
You need Python, Node.js and MySQL.

1. In MySQL: `CREATE DATABASE stocksense;`
2. Create `backend/.env` containing:

       DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/stocksense

3. Start the backend:

       cd backend
       pip install -r requirements.txt
       python import_data.py
       python -m uvicorn main:app --reload

4. In a second terminal, from the project root:

       npm install
       npm run dev

5. Open http://localhost:5173. On a fresh database, log in with `pravinkperfect@gmail.com` / `12345678`.

`import_data.py` replaces all products and sales, so run it only for setup or a reset. `python seed.py` loads a small demo set instead. API docs are at http://localhost:8000/docs.

## How the forecast works
A linear trend is fitted to up to six months of each product’s sales, including the current month. The suggested order covers the supplier lead time plus 30 days, with a 20% safety buffer, minus current stock.

## Data
The imported sales are based on the Online Retail II dataset (UCI Machine Learning Repository). We selected 30 products, moved May to November 2011 to June to December 2026, and simulated stock levels. Prices are the original pound values, shown with a ₹ symbol.

## Limitations
- The forecast ignores seasonality, and a partly finished month can lower it
- Login protects the screens, but the product and sales APIs don’t require it
- Built as a hackathon prototype
