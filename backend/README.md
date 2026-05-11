HRM Backend (FastAPI)

Setup:

1. Clone repo
2. Create venv
  -python -m venv venv
  -venv\Scripts\activate
3. Install dependencies
   -pip install -r requirements.txt
   -db setup:
     -Create database:

      CREATE DATABASE hrm;

      Run migrations:

      alembic upgrade head
4. Setup .env
5. Run server
    -uvicorn app.main:app --reload