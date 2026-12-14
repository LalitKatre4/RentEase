
import { useEffect, useState } from "react";
import { fetchProducts } from "../services/api";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

function Products() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = ["furniture", "appliances"].includes(
    searchParams.get("category")
  )
    ? searchParams.get("category")
    : "";

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("rentease_user")) || null;
    } catch {
      return null;
    }
  });

  const [cartNotice, setCartNotice] = useState("");

  const handleCartClick = (e) => {
    if (user && user.role !== "customer") {
      e.preventDefault();
      setCartNotice("Cart is available only for customer accounts.");
    } else {
      setCartNotice("");
    }
  };
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const loadProducts = async (currentPage = 1, filters = {}) => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchProducts({
        search: filters.search ?? search,
        category: filters.category ?? category,
        minRent: filters.minRent ?? minRent,
        maxRent: filters.maxRent ?? maxRent,
        page: currentPage,
        limit: 12,
      });

      setProducts(data.products || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setPage(data.page || currentPage);
    } catch (err) {
      setError(err.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  loadProducts(1, {
    category: initialCategory,
  });
}, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadProducts(1);
  };

  const handleReset = async () => {
    const emptyFilters = {
      search: "",
      category: "",
      minRent: "",
      maxRent: "",
    };

    setSearch("");
    setCategory("");
    setMinRent("");
    setMaxRent("");
    setSearchParams({});

    await loadProducts(1, emptyFilters);
  };

  return (
    <div className="min-h-screen bg-[#f7faf7]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="text-2xl font-extrabold tracking-tight text-green-900 sm:text-3xl">
            RentEase<span className="text-green-500">.</span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              to="/cart"
              onClick={handleCartClick}
              className="rounded-full border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-green-700 hover:text-green-800 sm:px-4"
            >
              🛒 <span className="hidden sm:inline">Cart</span>
            </Link>
            {cartNotice && (
            <span className="text-xs font-medium text-red-600">
              {cartNotice}
            </span>
          )}

            <Link
              to="/"
              className="text-sm font-semibold text-green-800 transition hover:text-green-600 sm:text-base"
            >
              ← <span className="hidden sm:inline">Home</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-green-950 via-green-900 to-green-800 px-4 py-12 text-white sm:px-6 sm:py-16 lg:py-20">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-green-400/10 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-lime-300/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <span className="inline-flex rounded-full border border-green-300/30 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-green-100 sm:text-sm">
            Flexible living starts here
          </span>

          <h1 className="mt-5 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
            Find the Right Products.
            <span className="block text-lime-300">Rent with Ease.</span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-green-100 sm:text-lg">
            Explore quality furniture and appliances with flexible monthly
            rental plans. Make your space feel like home without the burden
            of buying everything.
          </p>

          <div className="mt-8 flex flex-wrap gap-3 text-xs font-semibold text-green-50 sm:text-sm">
            <span className="rounded-full bg-white/10 px-4 py-2">✓ Flexible rentals</span>
            <span className="rounded-full bg-white/10 px-4 py-2">✓ Monthly plans</span>
            <span className="rounded-full bg-white/10 px-4 py-2">✓ Easy browsing</span>
          </div>
        </div>
      </section>

      {/* Catalog */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Section heading */}
        <div className="mb-7">
          <p className="text-sm font-bold uppercase tracking-widest text-green-700">
            Explore the collection
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-gray-900 sm:text-3xl">
            Find Your Perfect Rental
          </h2>
          <p className="mt-2 text-sm text-gray-500 sm:text-base">
            Search and filter products to find what suits your space and budget.
          </p>
        </div>

        {/* Filters */}
        <form
          onSubmit={handleSearch}
          className="mb-10 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2">
            <span className="text-xl">⚙️</span>
            <h3 className="font-bold text-gray-900">Find what you need</h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white focus:ring-2 focus:ring-green-100"
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white focus:ring-2 focus:ring-green-100"
            >
              <option value="">All Categories</option>
              <option value="furniture">Furniture</option>
              <option value="appliances">Appliances</option>
            </select>

            <input
              type="number"
              min="0"
              value={minRent}
              onChange={(e) => setMinRent(e.target.value)}
              placeholder="Minimum rent ₹"
              className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white focus:ring-2 focus:ring-green-100"
            />

            <input
              type="number"
              min="0"
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
              placeholder="Maximum rent ₹"
              className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white focus:ring-2 focus:ring-green-100"
            />

            <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-green-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-900"
              >
                Search
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-100"
              >
                Reset
              </button>
            </div>
          </div>
        </form>

        {/* Results heading */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900">
              Available Rentals
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Choose what works best for your home.
            </p>
          </div>

          <p className="text-sm font-semibold text-green-800">
            {total} products found
          </p>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="rounded-2xl bg-white py-20 text-center shadow-sm">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-green-100 border-t-green-800" />
            <p className="mt-4 font-medium text-gray-500">Loading products...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-8 text-center text-red-700">
            <p className="font-semibold">{error}</p>
            <button
              onClick={() => loadProducts(page)}
              className="mt-4 rounded-xl bg-red-700 px-5 py-2.5 font-semibold text-white transition hover:bg-red-800"
            >
              Try Again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white px-5 py-20 text-center shadow-sm">
            <div className="text-5xl">🔎</div>
            <h3 className="mt-5 text-xl font-bold text-gray-900 sm:text-2xl">
              No Products Found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Try changing your search or filters.
            </p>
            <button
              onClick={handleReset}
              className="mt-6 rounded-xl bg-green-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-green-900"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
            {products.map((product) => {
              const image = Array.isArray(product.images)
                ? product.images[0]
                : null;

              const imageUrl =
                typeof image === "string" ? image : image?.url || "";

              return (
                <article
                  key={product._id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-56 overflow-hidden bg-gray-100 sm:h-64">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-6xl text-gray-300">
                        {product.category === "furniture" ? "🛋️" : "🏠"}
                      </div>
                    )}

                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold capitalize text-green-800 shadow-sm">
                      {product.category}
                    </span>
                  </div>

                  <div className="p-5 sm:p-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
                      {product.subCategory}
                    </p>

                    <h3 className="mt-2 text-xl font-bold text-gray-900">
                      {product.name}
                    </h3>

                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-6 text-gray-500">
                      {product.description}
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-gray-100 pt-5">
                      <div>
                        <p className="text-2xl font-extrabold text-green-900">
                          ₹{product.monthlyRent}
                        </p>
                        <p className="text-xs text-gray-500">per month</p>
                      </div>

                      <Link
                        to={`/products/${product._id}`}
                        className="rounded-xl bg-green-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-900"
                      >
                        View Details →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && totalPages > 1 && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <button
              disabled={page <= 1}
              onClick={() => loadProducts(page - 1)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-green-700 hover:text-green-800 disabled:cursor-not-allowed disabled:opacity-40 sm:px-5"
            >
              ← Previous
            </button>

            <span className="text-sm font-bold text-gray-700">
              Page {page} of {totalPages}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() => loadProducts(page + 1)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-green-700 hover:text-green-800 disabled:cursor-not-allowed disabled:opacity-40 sm:px-5"
            >
              Next →
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-10 bg-green-950 px-4 py-8 text-center text-sm text-green-100">
        <Link to="/" className="text-xl font-extrabold text-white">
          RentEase<span className="text-lime-400">.</span>
        </Link>
        <p className="mt-2 text-green-200">
          Make space for life. Rent what you need.
        </p>
        <p className="mt-4 text-xs text-green-300">
          © {new Date().getFullYear()} RentEase. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default Products;
