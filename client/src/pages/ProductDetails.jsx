
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchProductById, addToCart } from "../services/api";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [tenureMonths, setTenureMonths] = useState("");
  const [adding, setAdding] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchProductById(id);
        setProduct(data.product);
        setTenureMonths(data.product.tenureOptions?.[0] || "");
      } catch (err) {
        setError(err.message || "Unable to load product details");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id]);

  const getImage = (image) => {
    if (!image) return "";
    return typeof image === "string" ? image : image.url || "";
  };

  const handleAddToCart = async () => {
    const token = localStorage.getItem("rentease_token");
    const user = JSON.parse(localStorage.getItem("rentease_user") || "null");

    if (!token || !user || user.role !== "customer") {
      navigate("/login");
      return;
    }

    if (!tenureMonths) {
      setCartError("Please select a rental plan.");
      return;
    }

    try {
      setAdding(true);
      setCartMessage("");
      setCartError("");

      const data = await addToCart({
        productId: product._id,
        quantity,
        tenureMonths: Number(tenureMonths),
      });

      setCartMessage(data.message || "Product added to cart successfully!");
    } catch (err) {
      setCartError(err.message || "Unable to add product to cart");
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <p className="text-red-600 text-lg mb-5">
          {error || "Product not found"}
        </p>
        <Link to="/products" className="bg-green-800 text-white px-6 py-3 rounded-lg">
          Back to Products
        </Link>
      </div>
    );
  }

  const image = getImage(product.images?.[0]);

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">
          <Link to="/" className="text-3xl font-bold text-green-800">
            RentEase<span className="text-green-500">.</span>
          </Link>

          <Link to="/products" className="text-gray-700 hover:text-green-800 font-medium">
            ← Back to Products
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 bg-white rounded-2xl shadow-sm p-6 md:p-10">
          <div className="bg-stone-100 rounded-xl overflow-hidden min-h-80 flex items-center justify-center">
            {image ? (
              <img
                src={image}
                alt={product.name}
                className="w-full h-full max-h-[500px] object-contain"
              />
            ) : (
              <div className="text-7xl">🛋️</div>
            )}
          </div>

          <div>
            <p className="text-green-700 font-semibold uppercase tracking-wide">
              {product.category} · {product.subCategory}
            </p>

            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mt-3">
              {product.name}
            </h1>

            <p className="text-gray-600 mt-5 leading-7">
              {product.description}
            </p>

            <div className="border-y border-gray-200 py-6 my-7">
              <p className="text-sm text-gray-500">Monthly Rental</p>
              <p className="text-4xl font-bold text-green-800 mt-1">
                ₹{product.monthlyRent}
                <span className="text-base font-normal text-gray-500"> / month</span>
              </p>

              <div className="grid grid-cols-2 gap-5 mt-6">
                <div>
                  <p className="text-sm text-gray-500">Security Deposit</p>
                  <p className="font-semibold text-gray-900 mt-1">
                    ₹{product.securityDeposit}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Available Stock</p>
                  <p className="font-semibold text-gray-900 mt-1">
                    {product.availableQuantity}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="font-bold text-lg text-gray-900 mb-3">
                Select Rental Plan
              </h2>

              <div className="flex flex-wrap gap-3">
                {product.tenureOptions?.map((tenure) => (
                  <button
                    key={tenure}
                    type="button"
                    onClick={() => setTenureMonths(tenure)}
                    className={`border px-4 py-2 rounded-lg font-medium ${
                      Number(tenureMonths) === tenure
                        ? "bg-green-800 text-white border-green-800"
                        : "border-green-700 text-green-800"
                    }`}
                  >
                    {tenure} Months
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <label className="block font-semibold text-gray-900 mb-2">
                Quantity
              </label>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-4 py-3"
              >
                {Array.from(
                  { length: Math.min(product.availableQuantity, 10) },
                  (_, i) => i + 1
                ).map((number) => (
                  <option key={number} value={number}>
                    {number}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-8 bg-stone-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">Provided by</p>
              <p className="font-semibold text-gray-900 mt-1">
                {product.vendor?.name || "RentEase Vendor"}
              </p>
            </div>

            {cartMessage && (
              <p className="mt-5 text-green-700 bg-green-50 p-3 rounded-lg">
                {cartMessage}
              </p>
            )}

            {cartError && (
              <p className="mt-5 text-red-600 bg-red-50 p-3 rounded-lg">
                {cartError}
              </p>
            )}

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={adding || !product.availableQuantity}
              className="w-full mt-8 bg-green-800 hover:bg-green-900 disabled:bg-gray-400 text-white font-semibold py-4 rounded-lg transition"
            >
              {adding
                ? "Adding to Cart..."
                : product.availableQuantity
                  ? "Add to Cart"
                  : "Currently Unavailable"}
            </button>

            <p className="text-xs text-gray-500 mt-3 text-center">
              Flexible monthly rental plans for your convenience.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default ProductDetails;
