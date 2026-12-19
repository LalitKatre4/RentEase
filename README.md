RentEase – Furniture & Appliance Rental Platform

RentEase is a full-stack web application that allows customers to rent furniture and home appliances. It provides separate interfaces and workflows for customers, vendors, and administrators, covering product discovery, cart and checkout, order processing, delivery, rental management, pickups, and maintenance.

Live deployment
- Frontend: https://rent-ease-liart-seven.vercel.app/
- Backend health check: https://rentease-673q.onrender.com/api/health
- Source code: https://github.com/LalitKatre4/RentEase

The backend is hosted on Render and the frontend is hosted on Vercel. The application uses MongoDB Atlas for its deployed database.

User roles
Customer
- Register and log in.
- Browse furniture and home-appliance products.
- View product information and rental pricing.
- Add products to the cart and manage cart items.
- Proceed through checkout with delivery information.
- Check whether delivery is supported in the entered service area.
- Place orders and view order/rental information.
- Request pickup for an active rental.
- Raise and track maintenance requests for rented products.

Vendor
- Access a role-protected vendor dashboard.
- Manage their products and inventory.
- View and process relevant customer orders.
- Manage delivery progress and update delivery statuses.
- View relevant rentals and pickup requests.
- Handle maintenance requests and repair-related workflows.

Administrator
- Access the protected admin dashboard.
- Manage and monitor users, products, orders, rentals, deliveries, pickups, and maintenance activity.
- Oversee platform operations across customer and vendor workflows.
Main application workflow

1. A customer registers or logs in.
2. The customer browses products and opens a product details page.
3. The customer adds selected products to the cart.
4. At checkout, the customer supplies delivery details and the application validates service-area availability.
5. The backend validates the order information and product availability, then creates the order and updates relevant inventory/cart data according to the implemented order flow.
6. Vendors manage the orders assigned to them and update the fulfilment process.
7. Delivery records and statuses are used to track delivery progress.
8. The rental is created/activated as the order moves into the rental lifecycle.
9. The customer can view the rental and submit a pickup request when the product needs to be returned.
10. Vendor/admin pickup management supports the pickup lifecycle through receipt of the product.
11. Maintenance requests can be raised and handled through the maintenance/repair workflow.

Technology stack
Layer	Technology
Frontend	React.js
Build tool	Vite
Styling	Tailwind CSS
Backend	Node.js
API framework	Express.js
Database	MongoDB
ODM	Mongoose
Authentication	JWT-based authentication
Password handling	bcryptjs
Frontend hosting	Vercel
Backend hosting	Render
Database hosting	MongoDB Atlas
Source control	Git and GitHub
Repository structure
The repository is organized into separate frontend and backend applications:
RentEase/
├── client/          # React + Vite frontend
├── server/          # Express backend and database models
├── README.md
├── PRD.md
└── TECHNICAL_DOCUMENTATION.md
The exact internal folders and filenames may vary with the current source tree.
Running locally
Prerequisites
- Node.js and npm
- A MongoDB instance (local MongoDB or MongoDB Atlas)
- Git
1. Clone the repository
git clone https://github.com/LalitKatre4/RentEase.git
cd RentEase
2. Install backend dependencies
cd server
npm install
Create a server/.env file and configure the environment variables required by the backend. At minimum, configure the MongoDB connection string, JWT secret, and any other variables referenced by the server code.

Example placeholders (replace them with your own values):
MONGODB_URI=mongodb://127.0.0.1:27017/rentease
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
PORT=5000
Environment variable names must match the names read by the current backend source code. Never commit .env files or publish secret values.

Start the backend:
npm run dev
The backend is configured to run locally on port 5000 in the development setup.
3. Install and run the frontend
Open another terminal:
cd client
npm install
Create a client environment file if required by the frontend configuration. The deployed frontend uses:
VITE_API_URL=https://rentease-673q.onrender.com/api
For local development, set the API URL to the local backend base URL expected by the frontend API helper, typically:
VITE_API_URL=http://localhost:5000/api
Start the frontend:
npm run dev
Vite normally serves the local frontend at http://localhost:5173.
Deployment overview
- Vercel: builds and serves the React/Vite frontend.
- Render: runs the Node.js/Express API.
- MongoDB Atlas: stores application data for the deployed environment.
- The frontend API base URL must point to the deployed backend.
- The backend CORS configuration must allow the deployed frontend origin.
- Required secrets and database credentials must be configured in the hosting provider's environment settings, not committed to Git.
Security and access control
- Authentication is required for protected user operations.
- Role-based authorization separates customer, vendor, and administrator permissions.
- Backend routes should enforce authorization; hiding a frontend control alone is not sufficient.
- Passwords are handled using bcryptjs rather than stored as plain text.
- JWT and database credentials must be kept in environment variables.
Scope notes
The current project includes payment-status tracking in the order workflow, but a live third-party payment gateway should not be assumed. Automated recurring payments/rental renewals are not part of the confirmed implemented scope.

Return-condition inspection, damage assessment/claims, and related deductions should only be described as implemented if they are present in the final deployed code and demonstrated during testing. The documented pickup lifecycle covers pickup request, scheduling, collection, and receipt.
Future enhancements
Possible future improvements include:
- Payment gateway integration.
- Automated rental renewals and reminders.
- More detailed return-condition inspection and damage-claim workflows.
- Advanced analytics and business reports.
- Rental extension and additional customer self-service options.


RentEase – Full-Stack Furniture & Appliance Rental Platform