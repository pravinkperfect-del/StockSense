# StockSense
Backend (create the MySQL database `stocksense` first):

    cd backend
    pip install -r requirements.txt
    cp .env.example .env    # set your MySQL password
    python seed.py          # demo data, wipes these tables
    uvicorn main:app --reload

Frontend (second terminal, repo root): `npm install && npm run dev`
