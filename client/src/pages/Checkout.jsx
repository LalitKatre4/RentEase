
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchCart, checkoutOrder } from "../services/api";

function Checkout() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    postalCode: "",
    deliveryDate: "",
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, "0"),
    String(tomorrow.getDate()).padStart(2, "0"),
  ].join("-");

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem("rentease_token");
      const user = JSON.parse(
        localStorage.getItem("rentease_user") || "null"
      );

      if (!token || user?.role !== "customer") {
        navigate("/login");
        return;
      }

      try {
        const data = await fetchCart();
        setCart(data.cart);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const orderData = {
        deliveryAddress: {
          fullName: form.fullName,
          phone: form.phone,
          addressLine: form.addressLine,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
        },
        deliveryDate: form.deliveryDate,
      };

      const data = await checkoutOrder(orderData);
      setSuccess(data.order);
      setCart({ items: [] });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center">Loading checkout...</div>;
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-20">
        <div className="mx-auto max-w-xl rounded-xl bg-white p-10 text-center shadow-sm">
          <div className="text-5xl text-green-600">✓</div>
          <h1 className="mt-5 text-2xl font-bold">
            Order Placed Successfully!
          </h1>
          <p className="mt-3 text-gray-600">
            Your rental order has been created.
          </p>
          <p className="mt-4 text-sm text-gray-500">
            Order ID: {success._id}
          </p>
          <p className="mt-2 font-semibold">
            Grand Total: ₹{success.grandTotal}
          </p>
          <Link
            to="/products"
            className="mt-7 inline-block rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];

  const monthlyTotal = items.reduce(
    (total, item) =>
      total + (item.product?.monthlyRent || 0) * item.quantity,
    0
  );

  const depositTotal = items.reduce(
    (total, item) =>
      total + (item.product?.securityDeposit || 0) * item.quantity,
    0
  );

  const rentalTotal = items.reduce(
    (total, item) =>
      total +
      (item.product?.monthlyRent || 0) *
        item.quantity *
        item.tenureMonths,
    0
  );

  const grandTotal = rentalTotal + depositTotal;

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link
          to="/products"
          className="mt-5 inline-block text-blue-600 hover:underline"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/cart"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Cart
        </Link>

        <h1 className="mt-3 text-3xl font-bold text-gray-900">
          Checkout
        </h1>
        <p className="mt-2 text-gray-500">
          Enter your delivery details to place your rental order.
        </p>

        {error && (
          <div className="mt-6 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-xl bg-white p-6 shadow-sm lg:col-span-2"
          >
            <h2 className="text-xl font-semibold">
              Delivery Address
            </h2>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Full Name
              </label>
              <input
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                required
                className="w-full rounded-lg border p-3"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Phone Number
              </label>
              <input
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                required
                pattern="[0-9+\-\s]{10,15}"
                className="w-full rounded-lg border p-3"
                placeholder="Enter phone number"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Address
              </label>
              <textarea
                name="addressLine"
                value={form.addressLine}
                onChange={handleChange}
                required
                rows="3"
                className="w-full rounded-lg border p-3"
                placeholder="House number, street, area"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  City
                </label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="City"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  State
                </label>
                <input
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="State"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                PIN Code
              </label>
              <input
                name="postalCode"
                value={form.postalCode}
                onChange={handleChange}
                required
                pattern="[1-9][0-9]{5}"
                maxLength="6"
                className="w-full rounded-lg border p-3"
                placeholder="6-digit PIN code"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Preferred Delivery Date
              </label>
              <input
                type="date"
                name="deliveryDate"
                value={form.deliveryDate}
                onChange={handleChange}
                min={minDate}
                required
                className="w-full rounded-lg border p-3"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Placing Order..." : "Place Rental Order"}
            </button>
          </form>

          <div className="h-fit rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">
              Order Summary
            </h2>

            <div className="mt-5 space-y-4">
              {items.map((item) => (
                <div
                  key={item.product?._id}
                  className="border-b pb-3"
                >
                  <p className="font-medium">
                    {item.product?.name}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {item.quantity} × {item.tenureMonths} months
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    ₹{(item.product?.monthlyRent || 0) * item.quantity} / month
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span>Monthly Rent</span>
                <span>₹{monthlyTotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Rental Amount</span>
                <span>₹{rentalTotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Security Deposit</span>
                <span>₹{depositTotal}</span>
              </div>
              <div className="flex justify-between border-t pt-3 text-lg font-bold">
                <span>Grand Total</span>
                <span>₹{grandTotal}</span>
              </div>
            </div>

            <p className="mt-4 text-xs text-gray-500">
              Delivery is subject to service area availability.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
