# Enterprise Inventory Management System

A full-stack inventory management system built with Django REST Framework (backend) and React + TypeScript + shadcn/ui (frontend).

## Features

- **Product & Category Management** — hierarchical categories, SKU-based products
- **Multi-Warehouse Inventory** — stock tracking with reorder alerts
- **Supplier Management** — contact info, purchase history
- **Purchase Orders** — create, submit, receive with auto-stock-update
- **Sales Orders** — create, confirm, ship with stock validation
- **Barcode Generation & Scanning** — Code 128 and QR code support with lookup API
- **PDF & Excel Reports** — inventory and sales reports via ReportLab + OpenPyXL
- **JWT Authentication** — access + refresh tokens with auto-refresh on frontend
- **Dashboard** — stat cards, sales chart, low-stock alerts
- **Django Admin** — staff interface for all models

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python, Django 5, Django REST Framework |
| Database | PostgreSQL (production) / SQLite (dev) |
| Auth | SimpleJWT (access + refresh tokens) |
| Barcodes | python-barcode (Code 128), qrcode (QR) |
| Reports | ReportLab (PDF), OpenPyXL (Excel) |
| Frontend | React 18, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui, Recharts |
| HTTP | Axios, TanStack React Query |

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 20+
- PostgreSQL (optional — SQLite used by default)

### Backend Setup

```bash
cd backend
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
```

Copy `.env.example` to `.env` and adjust settings:

```bash
copy .env.example .env
```

Run migrations and create a superuser:

```bash
.\venv\Scripts\python manage.py migrate
.\venv\Scripts\python manage.py createsuperuser
```

Start the dev server:

```bash
.\venv\Scripts\python manage.py runserver
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` requests to `http://localhost:8000`.

### Using PostgreSQL

Set the `DB_ENGINE` environment variable to enable PostgreSQL:

```env
DB_ENGINE=postgresql
DB_NAME=inventory
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432
```

When `DB_ENGINE` is unset or not `postgresql`, SQLite is used automatically.

## Project Structure

```
inventory/
├── backend/
│   ├── config/            # Django settings, URLs, WSGI/ASGI
│   ├── products/          # Product and Category models
│   ├── inventory/         # Warehouse and Stock models
│   ├── suppliers/         # Supplier model
│   ├── purchases/         # Purchase orders and receiving
│   ├── sales/             # Sales orders and shipping
│   ├── barcodes/          # Barcode generation and lookup
│   ├── reports/           # PDF/Excel report exports
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/    # Layout shell, sidebar
│   │   ├── pages/         # All page components
│   │   ├── lib/           # API client with JWT interceptor
│   │   ├── types/         # TypeScript interfaces
│   │   └── main.tsx       # Entry point
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
└── README.md
```

## API Endpoints

| Endpoint | Description |
|---|---|
| `POST /api/token/` | Obtain JWT pair |
| `POST /api/token/refresh/` | Refresh access token |
| `GET/POST /api/v1/products/` | List/create products |
| `GET/POST /api/v1/categories/` | List/create categories |
| `GET/POST /api/v1/warehouses/` | List/create warehouses |
| `GET/POST /api/v1/stock/` | List stock levels |
| `PATCH /api/v1/stock/:id/adjust/` | Adjust stock quantity |
| `GET /api/v1/stock/alerts/` | Low-stock alerts |
| `GET/POST /api/v1/suppliers/` | List/create suppliers |
| `GET/POST /api/v1/purchase-orders/` | List/create purchase orders |
| `POST /api/v1/purchase-orders/:id/receive/` | Receive a purchase order |
| `GET/POST /api/v1/sales-orders/` | List/create sales orders |
| `POST /api/v1/sales-orders/:id/ship/` | Ship a sales order |
| `GET/POST /api/v1/barcodes/` | List/generate barcodes |
| `GET /api/v1/barcodes/:code/lookup/` | Lookup product by barcode |
| `GET /api/v1/reports/inventory/` | Download inventory report |
| `GET /api/v1/reports/sales/` | Download sales report |

## Running Tests

```bash
cd backend
.\venv\Scripts\python manage.py test products inventory suppliers purchases sales barcodes reports -v 2
```

## License

MIT
