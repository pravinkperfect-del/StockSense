# StockSense: smart inventory and demand forecasting

Small retailers lose money by overstocking what doesn’t sell and running out of what does. StockSense tracks stock and sales, forecasts demand and suggests what to reorder.

## Features
- Add, edit and delete products
- Record sales and restock, with a full sales history
- Low-stock and critical alerts
- Demand forecast and reorder suggestions
- Dashboard and analytics charts
- Login and settings pages

## Tech stack
React (Vite), Recharts, FastAPI, SQLAlchemy, MySQL, NumPy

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

5. Open http://localhost:5173. On a fresh database, log in with `admin@stocksense.com` / `admin123`.

`import_data.py` replaces all products and sales, so run it only for setup or a reset. `python seed.py` loads a small demo set instead. API docs are at http://localhost:8000/docs.

## How the forecast works
A linear trend is fitted to up to six months of each product’s sales, including the current month. The suggested order covers the supplier lead time plus 30 days, with a 20% safety buffer, minus current stock.

## Data
The imported sales are based on the Online Retail II dataset (UCI Machine Learning Repository). We selected 30 products, moved May to November 2011 to June to December 2026, and simulated stock levels. Prices are the original pound values, shown with a ₹ symbol.

## Limitations
- The forecast ignores seasonality, and a partly finished month can lower it
- Login protects the screens, but the product and sales APIs don’t require it
- Built as a hackathon prototype
