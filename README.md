# GigNest

Freelance marketplace: Django REST backend (port 8000) + React/Vite frontend (port 3000).
Open two terminals and leave both running.

## Terminal 1 - backend
```bash
cd backend
python -m venv env
env\Scripts\activate          # Mac/Linux: source env/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_gigs    # add --with-orders for 6 finished orders so the dashboard has data
python manage.py runserver 8000
```

## Terminal 2 - frontend
```bash
cd frontend
npm install
npm run dev
```
`frontend/.env` holds the only server address: `VITE_API_BASE_URL=http://localhost:8000` (restart Vite after changing it).

## Demo accounts (password `secret123`)
- **Priya** - freelancer, owns all 54 gigs
- **Arjun** - client

## The 21 endpoints
- Users: POST `/api/users/register/`, `/login/`, `/logout/`, `/token/refresh/`
- Gigs: GET `/api/gigs/`, POST `/api/gigs/`, GET / PATCH / DELETE `/api/gigs/<id>/`
- Cart: GET `/api/cart/`, POST `/api/cart/add/`, PATCH / DELETE `/api/cart/items/<row_id>/`
- Orders: GET + POST `/api/orders/` (list, checkout), GET `/api/orders/<id>/`, POST `/api/orders/<id>/cancel/`
- Freelancer: GET `/api/freelancer/gigs/`, GET `/api/freelancer/orders/`, PATCH `/api/freelancer/orders/<item_id>/`, GET `/api/freelancer/dashboard/`

## Rules baked in
- The server decides who sees what: Featured Gigs answer 401 without a valid token; editing someone else's gig answers 403; someone else's order answers 404.
- `apiFetch` in `src/api.js` is the only place that talks to the server, and it sends `Authorization` only when a token exists.
- Orders copy the gig's title, studio, days, image and price; the total is computed on the server from the server's cart.
- An order moves at the pace of its slowest row; COD orders become paid only when delivered.
