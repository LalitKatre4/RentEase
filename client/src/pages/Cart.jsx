
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchCart,
  updateCartItem,
  removeCartItem,
} from "../services/api";

function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const loadCart = async () => {
    const data = await fetchCart();
    setCart(data.cart);
  };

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
        await loadCart();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const handleUpdate = async (productId, updates) => {
    setUpdatingId(productId);
    setError("");
    setMessage("");

    try {
      const data = await updateCartItem(productId, updates);
      setCart(data.cart);
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemove = async (productId) => {
    if (!window.confirm("Remove this product from your cart?")) {
      return;
    }

    setUpdatingId(productId);
    setError("");
    setMessage("");

    try {
      await removeCartItem(productId);
      await loadCart();
      setMessage("Product removed from cart successfully");
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <div className="py-20 text-center">Loading your cart...</div>;
  }

  if (error && !cart) {
    return (
      <div className="py-20 text-center text-red-600">
        {error}
      </div>
    );
  }

  const items = cart?.items || [];

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/products"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Continue Shopping
        </Link>

        <h1 className="mt-3 text-3xl font-bold text-gray-900">
          Your Shopping Cart
        </h1>

        <p className="mt-2 text-gray-500">
          Manage your selected rental products.
        </p>

        {message && (
          <div className="mt-5 rounded-lg bg-green-100 p-3 text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-lg bg-red-100 p-3 text-red-700">
            {error}
          </div>
        )}

        {items.length === 0 ? (
          <div className="mt-8 rounded-xl bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold">
              Your cart is empty
            </h2>
            <p className="mt-2 text-gray-500">
              Explore our products and add something to your cart.
            </p>
            <Link
              to="/products"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {items.map((item) => {
              const product = item.product;

              if (!product) return null;

              const image = product.images?.[0];
              const imageUrl =
                typeof image === "string" ? image : image?.url;

              const busy = updatingId === product._id;

              return (
                <div
                  key={product._id}
                  className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-sm sm:flex-row"
                >
                  <img
                    src={
                      imageUrl ||
                      "https://placehold.co/300x220?text=RentEase"
                    }
                    alt={product.name}
                    className="h-44 w-full rounded-lg object-cover sm:w-52"
                  />

                  <div className="flex-1">
                    <h2 className="text-xl font-semibold text-gray-900">
                      {product.name}
                    </h2>

                    <p className="mt-1 text-sm capitalize text-gray-500">
                      {product.category} / {product.subCategory}
                    </p>

                    <p className="mt-4 text-lg font-bold text-blue-600">
                      ₹{product.monthlyRent} / month
                    </p>

                    <p className="mt-2 text-sm text-gray-600">
                      Security Deposit: ₹{product.securityDeposit}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Quantity
                        </label>
                        <select
                          value={item.quantity}
                          disabled={busy}
                          onChange={(e) =>
                            handleUpdate(product._id, {
                              quantity: Number(e.target.value),
                            })
                          }
                          className="mt-1 rounded-lg border border-gray-300 px-3 py-2"
                        >
                          {Array.from(
                            { length: Math.min(product.availableQuantity, 50) },
                            (_, i) => i + 1
                          ).map((qty) => (
                            <option key={qty} value={qty}>
                              {qty}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Rental Duration
                        </label>
                        <select
                          value={item.tenureMonths}
                          disabled={busy}
                          onChange={(e) =>
                            handleUpdate(product._id, {
                              tenureMonths: Number(e.target.value),
                            })
                          }
                          className="mt-1 rounded-lg border border-gray-300 px-3 py-2"
                        >
                          {product.tenureOptions.map((months) => (
                            <option key={months} value={months}>
                              {months} months
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRemove(product._id)}
                      disabled={busy}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span>✕</span>
                      {busy ? "Please wait..." : "Remove Item"}
                    </button>
                  </div>

                  <div className="sm:border-l sm:pl-6 sm:min-w-48 sm:self-center">
                    <p className="text-sm text-gray-500">
                      Monthly Total
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      ₹{product.monthlyRent * item.quantity}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Excluding security deposit
                    </p>
                  </div>
                </div>
              );
            })}
                {/* Proceed to Checkout */}
    <div className="flex justify-end rounded-xl bg-white p-5 shadow-sm">
      <button
        onClick={() => navigate("/checkout")}
        className="rounded-lg bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700"
      >
        Proceed to Checkout →
      </button>
    </div>
  </div>
)}
      </div>
    </div>
  );
}

export default Cart;
