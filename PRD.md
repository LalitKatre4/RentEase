Product Requirements Document (PRD)
RentEase – Furniture & Appliance Rental Platform
- Product: RentEase
- Document type: Product Requirements Document
- Project type: Full-stack web application
- Primary users: Customers, Vendors, Administrators
1. Product overview
RentEase is a web-based platform for renting furniture and home appliances. It is designed to make it easier for customers to discover rental products, place orders, receive deliveries, manage active rentals, request product pickups, and raise maintenance requests.

The platform also gives vendors tools to manage their products and fulfilment activities, while administrators oversee users and the wider platform.
2. Problem statement
Buying furniture and appliances can require a significant upfront expense. Customers who move frequently, live temporarily in a city, or need an item for a limited period may prefer renting. RentEase provides a centralized digital workflow for discovering and renting these products rather than purchasing them outright.
3. Product goals
1. Provide a convenient catalogue of furniture and home appliances.
2. Allow customers to add products to a cart and submit rental orders.
3. Validate delivery service availability during checkout.
4. Support vendor-side product, order, and fulfilment management.
5. Track delivery and rental lifecycle information.
6. Allow customers to request pickup and maintenance support.
7. Provide administrators with centralized operational oversight.
8. Protect user information and role-specific operations through authentication and authorization.
4. User roles and needs
4.1 Customer
Customers need to:
- Create an account and securely log in.
- Discover products and review rental information.
- Add, review, and update cart items.
- Enter delivery details and check service availability.
- Place orders and view their order/rental information.
- Request pickup for active rentals.
- Raise and track maintenance requests.
4.2 Vendor
Vendors need to:
- Access only vendor-authorized functionality and records.
- Manage their products and inventory.
- Review and process relevant orders.
- Update delivery progress.
- View relevant rental and pickup information.
- Handle maintenance and repair-related requests.
4.3 Administrator
Administrators need to:
- Access platform-wide administrative functionality.
- Manage and monitor users and products.
- Review orders, rentals, deliveries, and pickups.
- Monitor maintenance activity.
- Oversee platform operations.
5. Functional requirements
FR-01: Authentication and authorization
- The system shall support user registration and login.
- The system shall authenticate protected requests.
- The system shall enforce role-based access for customers, vendors, and administrators.
- Users shall not be able to perform operations outside their authorized role.
FR-02: Product catalogue
- The system shall display available furniture and appliance products.
- Customers shall be able to browse product information.
- Product information shall include relevant rental and availability details configured for the product.
- Product and inventory management shall be available to authorized vendors/admins.
FR-03: Cart
- Authenticated customers shall be able to add products to their cart.
- Customers shall be able to review and manage cart items before checkout.
- Cart data shall be associated with the relevant customer.
FR-04: Checkout and service-area validation
- Customers shall be able to submit delivery information at checkout.
- The system shall validate whether the delivery location is within a supported service area.
- The system shall validate order/product information before creating an order.
FR-05: Order management
- The system shall create an order from a valid checkout request.
- Order information shall be stored for subsequent customer, vendor, and administrator workflows.
- Relevant inventory and cart state shall be updated as part of the order process.
- Vendors shall be able to manage orders relevant to them.
- Administrators shall be able to monitor platform orders.
FR-06: Delivery management
- The system shall maintain delivery information associated with order fulfilment.
- Authorized vendor/admin workflows shall be able to update delivery progress.
- Customers and authorized roles shall be able to view relevant delivery information.
FR-07: Rental management
- The system shall maintain rental records associated with customers, vendors, products, and orders.
- Rental information includes applicable rental price, security deposit, tenure, and dates.
- Rentals shall support active and completed lifecycle states.
- Customers shall be able to view their relevant rental information.
FR-08: Pickup management
- Customers shall be able to request pickup for an active rental.
- Pickup records shall connect the relevant rental/order/customer/vendor/product information.
- Authorized vendor/admin users shall be able to manage pickup requests.
- The supported pickup status lifecycle is:
  - requested
  - scheduled
  - picked_up
  - received
- Relevant pickup timestamps and notes shall be stored where applicable.
FR-09: Maintenance and repair
- Customers shall be able to raise maintenance requests for rental-related issues.
- Relevant vendors shall be able to review and process maintenance requests.
- The application supports maintenance/repair-related workflows.
FR-10: Administration
- Administrators shall have access to platform management views for users, products, orders, rentals, deliveries, pickups, and maintenance activity.
- Administrative actions shall be protected by role-based authorization.
6. Non-functional requirements
Security
- Passwords must not be stored as plain text.
- Protected API operations must verify authentication.
- Role-specific API operations must enforce authorization on the backend.
- Secrets and database credentials must be stored in environment variables.
Performance
- The application should provide responsive page interactions and API responses.
- Performance should be evaluated under the deployed hosting and database conditions.
Reliability and data integrity
- Order, inventory, rental, and pickup records should maintain valid relationships.
- Backend validation should reject invalid requests.
- Status transitions should be controlled by backend business logic.
Usability
- The interface should provide clear navigation for each user role.
- Forms and status information should be understandable to users.
- Customers, vendors, and administrators should see functionality relevant to their role.
Maintainability
- Frontend and backend code are maintained as separate application areas.
- Backend functionality is organized around routes, controllers/business logic, and Mongoose models.
7. High-level user journeys
Customer journey
Register/login → Browse products → View product → Add to cart → Checkout → Service-area validation → Place order → Track order/delivery → View rental → Request pickup or maintenance.
Vendor journey
Login → Vendor dashboard → Manage products/inventory → Review assigned orders → Process fulfilment/delivery → View rentals and pickups → Handle maintenance/repair requests.
Administrator journey
Login → Admin dashboard → Manage/monitor users and products → Review orders and rentals → Monitor deliveries, pickups, and maintenance activity.
8. Out of scope / not confirmed as implemented
The following should not be represented as current implemented features unless separately added and verified:
- Third-party online payment gateway processing.
- Automatic recurring payments or automatic rental renewal.
- Mobile applications.
- AI-based rental pricing.
- Smart/IoT product tracking.
- Product bundles or extensive product customization.
- Full return-condition inspection, damage-claim adjudication, and automated damage deductions.
- Advanced business analytics/KPI reporting.
Payment status may be tracked in the order workflow, but payment-status tracking is not equivalent to payment-gateway integration.
9. Success criteria
The project is considered to meet its core goals when:
- Customers can authenticate, browse products, manage a cart, and submit valid orders.
- Checkout validates service-area availability.
- Vendors can access and manage their authorized product/order/fulfilment workflows.
- Delivery and rental information can be maintained and viewed.
- Customers can request pickup and maintenance support.
- Administrators can access platform-level management views.
- Unauthorized role access is rejected by the backend.
10. Deployment
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Source repository: https://github.com/LalitKatre4/RentEase