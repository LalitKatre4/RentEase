
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Authentication headers
export const getAuthHeaders = () => {
  const token = localStorage.getItem("rentease_token");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// Customer registration
export const registerUser = async (userData) => {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Registration failed");
  }

  return data;
};

// User login
export const loginUser = async (credentials) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Login failed");
  }

  return data;
};

// Get logged-in user's profile
export const fetchMyProfile = async () => {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: getAuthHeaders(),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch profile");
  }

  return data;
};

// Get all products
export const fetchProducts = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/products?${query.toString()}`
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch products");
  }

  return data;
};

// Get product details
export const fetchProductById = async (id) => {
  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(id)}`
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch product details");
  }

  return data;
};


// Fetch vendor's product inventory
export const fetchManageProducts = async () => {
  const response = await fetch(`${API_BASE_URL}/products/manage`, {
    headers: getAuthHeaders(),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to load inventory");
  }

  return data;
};

// Create product
export const createProduct = async (productData) => {
  const response = await fetch(`${API_BASE_URL}/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(productData),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to create product");
  }

  return data;
};

// Update product
export const updateProduct = async (productId, productData) => {
  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(productId)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(productData),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update product");
  }

  return data;
};

// Deactivate product
export const deleteProduct = async (productId) => {
  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to deactivate product");
  }

  return data;
};




// Add product to customer's cart
export const addToCart = async (cartItem) => {
  const response = await fetch(`${API_BASE_URL}/cart/items`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(cartItem),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to add product to cart");
  }

  return data;
};


// Fetch logged-in customer's cart
export const fetchCart = async () => {
  const response = await fetch(`${API_BASE_URL}/cart`, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch cart");
  }

  return data;
};

// Update cart item quantity or rental tenure
export const updateCartItem = async (productId, updates) => {
  const response = await fetch(
    `${API_BASE_URL}/cart/items/${encodeURIComponent(productId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update cart item");
  }

  return data;
};


// Remove product from cart
export const removeCartItem = async (productId) => {
  const response = await fetch(
    `${API_BASE_URL}/cart/items/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to remove cart item");
  }

  return data;
};

// Checkout and create rental order
export const checkoutOrder = async (orderData) => {
  const response = await fetch(`${API_BASE_URL}/orders/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(orderData),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to complete checkout");
  }

  return data;
};


export const fetchMyOrders = async () => {
  const response = await fetch(`${API_BASE_URL}/orders/my-orders`, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch orders");
  }

  return data;
};

// Fetch all orders for Admin
export const fetchAllOrders = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/admin/orders?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch all orders");
  }

  return data;
};

// Update order status by Admin
export const updateAdminOrderStatus = async (id, status) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/orders/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update order status");
  }

  return data;
};

export const fetchOrderById = async (id) => {
  const response = await fetch(
    `${API_BASE_URL}/orders/${encodeURIComponent(id)}`,
    {
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch order details");
  }

  return data;
};

export const cancelOrder = async (id) => {
  const response = await fetch(
    `${API_BASE_URL}/orders/${encodeURIComponent(id)}/cancel`,
    {
      method: "PATCH",
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to cancel order");
  }

  return data;
};



// Fetch orders belonging to the logged-in vendor
export const fetchVendorOrders = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/vendor/orders?${query.toString()}`,
    {
      headers: getAuthHeaders(),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch vendor orders");
  }

  return data;
};

// Fetch vendor order details
export const fetchVendorOrderById = async (id) => {
  const response = await fetch(
    `${API_BASE_URL}/vendor/orders/${encodeURIComponent(id)}`,
    {
      headers: getAuthHeaders(),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch vendor order details");
  }

  return data;
};

// Accept or reject a vendor's order item
export const updateVendorItemStatus = async (orderId, productId, status) => {
  const response = await fetch(
    `${API_BASE_URL}/vendor/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(productId)}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ status }),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update vendor item status");
  }

  return data;
};

export const fetchMyRentals = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/rentals/my-rentals?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch rental history");
  }

  return data;
};


export const fetchRentalById = async (id) => {
  const response = await fetch(
    `${API_BASE_URL}/rentals/${encodeURIComponent(id)}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch rental details");
  }

  return data;
};

export const fetchVendorRentals = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/rentals/vendor?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch vendor rentals");
  }

  return data;
};

export const fetchAllRentals = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/rentals/admin?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch platform rentals");
  }

  return data;
};

export const completeRental = async (id) => {
  const response = await fetch(
    `${API_BASE_URL}/rentals/admin/${encodeURIComponent(id)}/complete`,
    {
      method: "PATCH",
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to complete rental");
  }

  return data;
};

// Extend customer's active rental
export const extendRental = async (rentalId, additionalMonths) => {
  const response = await fetch(
    `${API_BASE_URL}/rentals/${encodeURIComponent(rentalId)}/extend`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders()
      },
      body: JSON.stringify({ additionalMonths })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to extend rental");
  }

  return data;
};


// Fetch customer's deliveries
export const fetchMyDeliveries = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/deliveries/my-deliveries?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch deliveries");
  }

  return data;
};


export const fetchVendorDeliveries = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/deliveries/vendor?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch vendor deliveries");
  }

  return data;
};


export const fetchAllDeliveries = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/deliveries/admin?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch all deliveries");
  }

  return data;
};


export const updateDeliveryStatus = async (id, status) => {
  const response = await fetch(
    `${API_BASE_URL}/deliveries/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update delivery status");
  }

  return data;
};


export const requestPickup = async (rentalId) => {
  const response = await fetch(
    `${API_BASE_URL}/pickups/rentals/${encodeURIComponent(rentalId)}`,
    {
      method: "POST",
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to request pickup");
  }

  return data;
};


export const fetchMyPickups = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/pickups/my-pickups?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch pickup history");
  }

  return data;
};


export const fetchVendorPickups = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/pickups/vendor?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch vendor pickups");
  }

  return data;
};


export const fetchAllPickups = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/pickups/admin?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch all pickups");
  }

  return data;
};


export const updatePickupStatus = async (id, updates) => {
  const response = await fetch(
    `${API_BASE_URL}/pickups/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(updates)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update pickup status");
  }

  return data;
};


// Create maintenance request - Customer
export const createMaintenanceRequest = async (rentalId, requestData) => {
  const response = await fetch(
    `${API_BASE_URL}/maintenance/rentals/${encodeURIComponent(rentalId)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders()
      },
      body: JSON.stringify(requestData)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to create maintenance request");
  }

  return data;
};

// Fetch customer's maintenance requests
export const fetchMyMaintenanceRequests = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/maintenance/my-requests?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch maintenance requests");
  }

  return data;
};

// Fetch vendor maintenance requests
export const fetchVendorMaintenanceRequests = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/maintenance/vendor?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch vendor maintenance requests");
  }

  return data;
};

// Fetch all maintenance requests - Admin
export const fetchAllMaintenanceRequests = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/maintenance/admin?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch all maintenance requests");
  }

  return data;
};

// Fetch maintenance request details
export const fetchMaintenanceById = async (id) => {
  const response = await fetch(
    `${API_BASE_URL}/maintenance/${encodeURIComponent(id)}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch maintenance details");
  }

  return data;
};

// Update maintenance request status - Vendor/Admin
export const updateMaintenanceStatus = async (id, updates) => {
  const response = await fetch(
    `${API_BASE_URL}/maintenance/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders()
      },
      body: JSON.stringify(updates)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update maintenance status");
  }

  return data;
};


// Check delivery availability by pincode
export const checkServiceAvailability = async (pincode) => {
  const response = await fetch(
    `${API_BASE_URL}/service-areas/check?pincode=${encodeURIComponent(pincode)}`
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to check delivery availability");
  }

  return data;
};

// Fetch publicly available delivery locations
export const getPublicServiceAreas = async () => {
  const response = await fetch(`${API_BASE_URL}/service-areas`);

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch delivery locations");
  }

  return data;
};


// Fetch all service areas - Admin
export const fetchAdminServiceAreas = async (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.append(key, value);
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/admin/service-areas?${query.toString()}`,
    {
      headers: getAuthHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to fetch service areas");
  }

  return data;
};

// Add a new service area - Admin
export const createServiceArea = async (serviceAreaData) => {
  const response = await fetch(`${API_BASE_URL}/admin/service-areas`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(serviceAreaData)
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to add service area");
  }

  return data;
};

// Update service area availability - Admin
export const updateServiceArea = async (id, updates) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/service-areas/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders()
      },
      body: JSON.stringify(updates)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update service area");
  }

  return data;
};

// Customer disputes a damage deduction
export const raiseDepositDispute = async (rentalId, reason) => {
  const response = await fetch(
    `${API_BASE_URL}/rentals/${encodeURIComponent(rentalId)}/dispute`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders()
      },
      body: JSON.stringify({ reason })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to submit dispute");
  }

  return data;
};

// Admin resolves a deposit dispute
export const resolveDepositDispute = async (rentalId, payload) => {
  const response = await fetch(
    `${API_BASE_URL}/rentals/admin/${encodeURIComponent(rentalId)}/dispute`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders()
      },
      body: JSON.stringify(payload)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to resolve dispute");
  }

  return data;
};
