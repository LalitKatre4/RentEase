Technical Documentation

RentEase – Furniture & Appliance Rental Platform

1. System summary
RentEase is implemented as a full-stack web application with a React/Vite frontend, a Node.js/Express backend, and MongoDB accessed through Mongoose.

The frontend communicates with the backend through HTTP API requests. The backend handles request validation, authentication, authorization, business operations, and persistence.
2. Technology stack
Area	Technology
UI	React.js
Build tooling	Vite
Styling	Tailwind CSS
Client-side routing	React Router
HTTP client	Axios
Server runtime	Node.js
API framework	Express.js
Database	MongoDB
ODM	Mongoose
Authentication	JSON Web Tokens (JWT)
Password hashing	bcryptjs
Cross-origin requests	CORS
Configuration	dotenv
Frontend deployment	Vercel
Backend deployment	Render
Database hosting	MongoDB Atlas
Version control	Git/GitHub
3. Architecture
Browser
  |
  v
React + Vite frontend
  |
  | HTTP requests (Axios)
  v
Express REST API
  |
  +--> Authentication middleware
  |
  +--> Role-based authorization
  |
  +--> Route/controller/business logic
  |
  v
Mongoose models
  |
  v
MongoDB database
Frontend responsibilities
- Render customer, vendor, and admin interfaces.
- Manage forms, user interactions, and navigation.
- Call backend APIs through the configured API client.
- Display product, cart, order, rental, delivery, pickup, and maintenance information.
- Restrict role-specific navigation and pages in the UI while relying on backend authorization for actual security.
Backend responsibilities
- Expose REST API endpoints.
- Authenticate users and validate JWTs.
- Enforce role-specific access.
- Validate incoming data.
- Execute product, cart, order, delivery, rental, pickup, and maintenance workflows.
- Read and write application data using Mongoose.
Database responsibilities
- Persist user and role information.
- Store catalogue and inventory records.
- Store cart and order information.
- Maintain delivery, rental, pickup, and maintenance records.
- Preserve relationships between customers, vendors, products, and transactions.
4. Authentication and authorization
The application uses JWT-based authentication and bcryptjs for password hashing.

Typical protected-request flow:

1. The user submits login credentials.
2. The backend looks up the user.
3. The submitted password is compared with the stored password hash.
4. On successful authentication, the backend signs a JWT using the configured server-side secret.
5. The client uses the issued token for protected API requests according to the frontend authentication implementation.
6. Authentication middleware verifies the token.
7. Role authorization checks whether the user can perform the requested operation.
Roles:
- customer
- vendor
- admin
The backend must enforce role checks even when the frontend hides a page or button.
5. Main business modules
5.1 Users
Stores account information and role information used for authentication and authorization.
5.2 Products and inventory
Stores product catalogue information, vendor association, rental information, and availability/inventory data. Authorized vendor/admin workflows manage product information and stock.
5.3 Cart
Associates selected products and quantities with a customer before checkout.
5.4 Service areas
Supports validation of whether a delivery location/pincode is serviceable during checkout.
5.5 Orders
Stores customer order information and supports vendor/admin order management. Order processing connects checkout, inventory, delivery, and rental workflows.
5.6 Deliveries
Maintains delivery information and fulfilment progress associated with orders.
5.7 Rentals
Rental records connect relevant customer, vendor, product, and order references. Confirmed rental data includes:
- Monthly rent.
- Security deposit.
- Rental tenure.
- Start and end dates.
- Status: active or completed.
- Completion timestamp where applicable.
5.8 Pickups
Pickup records connect the relevant rental, order, customer, vendor, and product. The pickup workflow supports:
- Customer pickup requests for active rentals.
- Vendor/admin pickup listings and management.
- Search, filtering, and pagination in management views.
- Status lifecycle: requested → scheduled → picked_up → received.
- Relevant scheduling and status timestamps.
- Notes and quantity information where applicable.
- Vendor ownership checks and controlled status transitions.
5.9 Maintenance and repairs
Supports customer maintenance requests and vendor-side maintenance/repair handling. The project includes a repair-related workflow, including sending an item for repair. Exact status values and endpoint names should be taken from the current source code before documenting an API reference.

6. Data relationships (conceptual)
User (customer) ----< Cart
User (customer) ----< Order
User (vendor) ------< Product
Order --------------< Delivery
Order --------------< Rental
Product ------------< Rental
User (customer) ----< Rental
User (vendor) ------< Rental
Rental -------------< Pickup
Order --------------< Pickup
Product ------------< Pickup
User (customer) ----< Maintenance Request
The diagram is conceptual. Actual field names, cardinality, and reference constraints are defined by the Mongoose schemas in the source code.
7. API design
The backend exposes REST-style endpoints grouped by application modules, such as authentication, products, cart, orders, deliveries, rentals, pickups, maintenance, service areas, and administration.

Typical HTTP method conventions:
- GET – retrieve records.
- POST – create records or submit actions.
- PUT / PATCH – update records.
- DELETE – remove records where supported.
This document intentionally does not invent exact endpoint paths or request/response schemas. For an endpoint-by-endpoint API reference, inspect the current Express route files and document their actual paths, middleware, parameters, and payloads.

8. Environment configuration
The backend uses environment variables for configuration. Common settings include:
Variable	Purpose
MONGODB_URI	MongoDB connection string
JWT_SECRET	Secret used to sign/verify JWTs
CLIENT_URL	Allowed frontend origin if used by CORS configuration
PORT	Backend listening port
The frontend uses an API base URL configuration, such as VITE_API_URL, to communicate with the backend.

Example local values (use the exact names expected by the current source code):
MONGODB_URI=mongodb://127.0.0.1:27017/rentease
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
PORT=5000
Frontend example:
VITE_API_URL=http://localhost:5000/api
Never commit real secrets, database passwords, JWT secrets, or .env files to source control.
9. Local development
Backend:
cd server
npm install
npm run dev
Frontend (in a separate terminal):
cd client
npm install
npm run dev
The local development setup has used:
- Backend: http://localhost:5000
- Frontend: http://localhost:5173
The exact scripts should be confirmed from each package.json if the project scripts have changed.
10. Deployment architecture
GitHub repository
   |                    |
   v                    v
Vercel                Render
Frontend build        Express API
   |                    |
   |---- API requests -->|
                        |
                        v
                  MongoDB Atlas
Deployment configuration:
- Vercel hosts the frontend.
- Render hosts the backend service.
- MongoDB Atlas hosts the deployed database.
- The deployed frontend API URL points to the Render API.
- CORS allows the deployed frontend origin.
- JWT and database configuration are stored in Render environment variables.
Live URLs:
- Frontend: https://rent-ease-liart-seven.vercel.app/
- Backend health check: https://rentease-673q.onrender.com/api/health
- Repository: https://github.com/LalitKatre4/RentEase
11. Validation and testing notes
The project has been manually exercised through core customer, vendor, and admin workflows, including product browsing, authentication, order-related flows, vendor repair handling, and deployment checks.

The backend health endpoint has returned a successful API health response in the deployed environment.

Performance can vary with the Render free service's wake-up behaviour and database/network latency. A measured login request around 3.17 seconds was observed during deployment testing; this should be treated as an observed measurement, not a guaranteed service-level target.
12. Known scope boundaries
- Payment status is tracked in the order workflow; a third-party online payment gateway is not confirmed as integrated.
- Automatic recurring payments and automatic rental renewal are not confirmed as implemented.
- Pickup lifecycle management is documented through request, scheduling, pickup, and receipt.
- Full return-condition inspection, damage-claim adjudication, and automated damage deductions should not be claimed without verifying the final implementation.
- Advanced KPI analytics and rental extension should be treated as future enhancements unless verified in the source.
13. Future technical improvements
- Integrate a payment gateway and verified payment webhooks.
- Add automated rental renewal/reminder services.
- Expand return inspection and damage-claim handling.
- Add structured analytics and reporting.
- Add automated integration tests and API documentation.
- Improve query performance and add indexes based on measured database workloads.