# APD Pharma Wholesale

A business-to-business pharmaceutical ordering platform that connects pharmaceutical distributors with pharmacy owners. Pharmacy owners can browse a catalog, place and follow orders, while authorized staff manage pharmacies, inventory, fulfillment, and reporting.

## Features

- Separate pharmacy storefront and staff administration areas, protected by role-based access.
- Pharmacy registration with license document submission and staff review.
- Product catalog, shopping cart, order placement, and order history.
- Inventory and expiry tracking by batch, with first-expired, first-out allocation when orders are approved.
- Order status updates and proof-of-delivery image support.
- Invoices, payment recording, returns, dashboard metrics, reports, and CSV exports.
- Image and document storage through Cloudflare R2 using its S3-compatible API.

## Technology

- **Frontend:** React, Vite, Tailwind CSS, React Router, Recharts
- **Backend:** Node.js 20+, Express, MySQL2, JWT authentication
- **Database:** MySQL-compatible database, including TiDB Cloud
- **Object storage:** Cloudflare R2
- **Hosting:** Vercel for the frontend and Render for the API (or compatible services)

## Project layout

```text
backend/      Express API and database access
frontend/     React storefront and administration dashboard
```