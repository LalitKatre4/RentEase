import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import OrderDetails from "./pages/OrderDetails";
import VendorOrders from "./pages/VendorOrders";
import VendorOrderDetails from "./pages/VendorOrderDetails";
import MyRentals from "./pages/MyRentals";
import RentalDetails from "./pages/RentalDetails";
import VendorRentals from "./pages/VendorRentals";
import AdminRentals from "./pages/AdminRentals";
import MyDeliveries from "./pages/MyDeliveries";
import VendorDeliveries from "./pages/VendorDeliveries";
import AdminDeliveries from "./pages/AdminDeliveries";
import AdminPickups from "./pages/AdminPickups";
import AdminOrders from "./pages/AdminOrders";
import AdminDashboard from "./pages/AdminDashboard";
import VendorDashboard from "./pages/VendorDashboard";
import MyMaintenance from "./pages/MyMaintenance";
import VendorMaintenance from "./pages/VendorMaintenance";
import AdminMaintenance from "./pages/AdminMaintenance";
import VendorProducts from "./pages/VendorProducts";
import AdminServiceAreas from "./pages/AdminServiceAreas";
import AdminUsers from "./pages/AdminUsers";
import AdminInventory from "./pages/AdminInventory";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/orders/:id" element={<OrderDetails />} />
        <Route path="/vendor/orders" element={<VendorOrders />} />
        <Route path="/vendor/orders/:id" element={<VendorOrderDetails />} />
        <Route path="/my-rentals" element={<MyRentals />} />
        <Route path="/my-maintenance" element={<MyMaintenance />} />
        <Route path="/rentals/:id" element={<RentalDetails />} />
        <Route path="/vendor/rentals" element={<VendorRentals />} />
        <Route path="/vendor/maintenance" element={<VendorMaintenance />} />
        <Route path="/admin/rentals" element={<AdminRentals />} />
        <Route path="/my-deliveries" element={<MyDeliveries />} />
        <Route path="/vendor/deliveries" element={<VendorDeliveries />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/deliveries" element={<AdminDeliveries />} />
        <Route path="/admin/pickups" element={<AdminPickups />} />
        <Route path="/admin/maintenance" element={<AdminMaintenance />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/vendor" element={<VendorDashboard />} />
        <Route path="/vendor/products" element={<VendorProducts />} />
        <Route path="/admin/service-areas" element={<AdminServiceAreas />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/inventory" element={<AdminInventory />} />
        
      </Routes>
    </BrowserRouter>
  );
}

export default App;