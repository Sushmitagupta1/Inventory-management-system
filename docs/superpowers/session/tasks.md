# Task List — Inventory Management System

## Backend

### Task 1: Django project scaffolding
Status: ✅ DONE (commit 781d793)
Files: manage.py, config/settings.py, config/urls.py, config/wsgi.py, config/asgi.py, requirements.txt, .gitignore, .env, .env.example
Notes: Quality fixes applied (dotenv loading, SECRET_KEY env, password validators, DB engine selection).

### Task 2: Products app
Status: ✅ DONE (commit 6137db6, fixes in 9fe13ab + b7ad9ce)
Files: products/models.py, admin.py, serializers.py, views.py, urls.py, tests.py, migrations/
Tests: 4/4 passing

### Task 3: Inventory app
Status: ✅ DONE (commit 33e105e)
Files: inventory/models.py, admin.py, serializers.py, views.py, urls.py, tests.py, migrations/
Tests: 3/3 passing

### Task 4: Suppliers app
Status: ❌ NOT COMPLETED — subagent failed
Files needed: suppliers/models.py, admin.py, serializers.py, views.py, tests.py
Code: See plan at docs/superpowers/plans/2026-05-29-inventory-management-system-plan.md

### Task 5: Purchases app
Status: ⬜ NOT STARTED
Files needed: purchases/models.py, admin.py, serializers.py, views.py, tests.py
Code: See plan

### Task 6: Sales app
Status: ⬜ NOT STARTED
Files needed: sales/models.py, admin.py, serializers.py, views.py, tests.py
Code: See plan

### Task 7: Barcode app
Status: ⬜ NOT STARTED
Files needed: barcode/models.py, admin.py, serializers.py, views.py, urls.py, tests.py
Code: See plan

### Task 8: Reports app
Status: ⬜ NOT STARTED
Files needed: reports/views.py, urls.py, tests.py
Code: See plan

## Frontend

### Task 9: Frontend scaffolding
Status: ⬜ NOT STARTED
Files needed: package.json, vite.config.ts, tsconfig, tailwind, postcss, index.html, src/main.tsx, App.tsx, index.css

### Task 10: Frontend types + API client
Status: ⬜ NOT STARTED
Files needed: src/types/index.ts, src/lib/api.ts

### Task 11: Frontend layout + routing
Status: ⬜ NOT STARTED
Files needed: AppShell.tsx, Sidebar.tsx, Login.tsx, App.tsx

### Task 12: Frontend Dashboard
Status: ⬜ NOT STARTED
File needed: pages/Dashboard.tsx

### Task 13: Frontend CRUD pages
Status: ⬜ NOT STARTED
Files needed: pages/Products.tsx, Categories.tsx, Warehouses.tsx, Suppliers.tsx

### Task 14: Frontend Stock/Purchases/Sales
Status: ⬜ NOT STARTED
Files needed: pages/Stock.tsx, Purchases.tsx, Sales.tsx

### Task 15: Frontend Barcodes/Reports
Status: ⬜ NOT STARTED
Files needed: pages/Barcodes.tsx, Reports.tsx

### Task 16: Final setup + install
Status: ⬜ NOT STARTED
Steps: npm install, verify builds

### Task 17: Run backend tests
Status: ⬜ NOT STARTED
Steps: python manage.py test all apps -v 2

## Key Commands

```bash
# Activate venv
Set-Location "C:\Users\Janak\Desktop\inventory\backend"
.\venv\Scripts\Activate.ps1

# Run backend
python manage.py runserver

# Run tests for one app
python manage.py test products -v 2

# Frontend
Set-Location "C:\Users\Janak\Desktop\inventory\frontend"
npm run dev
```
