
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchProducts,
  checkServiceAvailability,
  getPublicServiceAreas
} from "../services/api";

function Home() {
    const navigate = useNavigate();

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


  const handleLogout = () => {
    localStorage.removeItem("rentease_token");
    localStorage.removeItem("rentease_user");
    setUser(null);
    navigate("/");
  };

  const accountLink =
  user?.role === "admin"
    ? "/admin"
    : user?.role === "vendor"
    ? "/vendor/orders"
    : "/my-rentals";

  const accountLabel =
    user?.role === "admin"
      ? "Admin Panel"
      : user?.role === "vendor"
      ? "Vendor Orders"
      : "My Rentals";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pincode, setPincode] = useState("");
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [serviceAreas, setServiceAreas] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchProducts({
          page: 1,
          limit: 8,
        });

        if (isMounted) {
          setProducts(data.products || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load featured products.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);
  // Load currently available delivery locations
useEffect(() => {
  let isMounted = true;

  const loadServiceAreas = async () => {
    try {
      const data = await getPublicServiceAreas();

      if (isMounted) {
        setServiceAreas(data.serviceAreas || []);
      }
    } catch (err) {
      console.error("Unable to load service areas:", err);
    }
  };

  loadServiceAreas();

  return () => {
    isMounted = false;
  };
}, []);

// Check delivery availability
const handleCheckAvailability = async (e) => {
  e.preventDefault();

  if (!/^[1-9][0-9]{5}$/.test(pincode)) {
    setAvailability({
      available: false,
      message: "Please enter a valid 6-digit PIN code."
    });
    return;
  }

  try {
    setCheckingAvailability(true);
    setAvailability(null);

    const data = await checkServiceAvailability(pincode);

    setAvailability({
      available: data.available,
      message: data.message,
      city: data.serviceArea?.city,
      state: data.serviceArea?.state
    });
  } catch (err) {
    setAvailability({
      available: false,
      message: err.message || "Unable to check delivery availability."
    });
  } finally {
    setCheckingAvailability(false);
  }
};

  const getImageUrl = (product) => {
    if (!Array.isArray(product.images) || product.images.length === 0) {
      return "";
    }

    const image = product.images[0];

    return typeof image === "string" ? image : image?.url || "";
  };

  const categories = [
  {
    name: "Furniture",
    subtitle: "Make your space comfortable",
    icon: "🛋️",
    color: "bg-orange-50",
    link: "/products?category=furniture",
  },
  {
    name: "Appliances",
    subtitle: "Everyday essentials, simplified",
    icon: "🧊",
    color: "bg-blue-50",
    link: "/products?category=appliances",
  },
];
  return (
    <div className="min-h-screen bg-white text-gray-800">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link to="/" className="text-3xl font-extrabold tracking-tight text-green-900">
            RentEase<span className="text-green-500">.</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-gray-600 md:flex">
            <Link to="/" className="text-green-800">Home</Link>
            <a href="#categories" className="transition hover:text-green-800">Categories</a>
            <Link to="/products" className="transition hover:text-green-800">Explore Rentals</Link>
            <a href="#how-it-works" className="transition hover:text-green-800">How It Works</a>
          </nav>

                    <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/cart"
              onClick={handleCartClick}
              className="rounded-full border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-green-700 hover:text-green-800"
            >
              🛒 <span className="hidden sm:inline">Cart</span>
            </Link>
            {cartNotice && (
            <span className="text-xs font-medium text-red-600">
              {cartNotice}
            </span>
            )}

            {user ? (
              <>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-bold text-gray-800">
                    {user.name || user.fullName || user.email || "Welcome"}
                  </p>
                  <p className="text-xs capitalize text-green-700">
                    {user.role}
                  </p>
                </div>

                <Link
                  to={accountLink}
                  className="rounded-full border border-green-800 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50"
                >
                  {accountLabel}
                </Link>

                <button
                  onClick={handleLogout}
                  className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden text-sm font-semibold text-gray-700 hover:text-green-800 sm:block"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="rounded-full bg-green-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-green-900 sm:px-5"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-green-950">
        <div className="absolute inset-0 opacity-20">
          <img
            src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1800&q=85"
            alt=""
            className="h-full w-full object-cover"
          />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:py-28 lg:px-8">
          <div className="max-w-xl text-white">
            <span className="inline-flex items-center rounded-full border border-green-400/30 bg-green-800/60 px-4 py-2 text-sm font-semibold text-green-100">
              ✨ A smarter way to live
            </span>

            <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Your Home.
              <br />
              Your Style.
              <br />
              <span className="text-green-300">Your Terms.</span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-green-100 sm:text-lg">
              Rent the furniture and appliances you need, without the cost
              and commitment of buying them. Make every new beginning easier.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/products"
                className="rounded-full bg-green-400 px-7 py-3.5 font-bold text-green-950 shadow-lg transition hover:bg-green-300"
              >
                Explore Rentals →
              </Link>

              <a
                href="#how-it-works"
                className="rounded-full border border-white/40 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
              >
                How It Works
              </a>
            </div>

            <div className="mt-12 flex flex-wrap gap-7 border-t border-white/20 pt-7">
              <div>
                <p className="text-2xl font-extrabold text-white">Flexible</p>
                <p className="mt-1 text-sm text-green-200">Rental plans</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">Monthly</p>
                <p className="mt-1 text-sm text-green-200">Affordable pricing</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">Easy</p>
                <p className="mt-1 text-sm text-green-200">Delivery & pickup</p>
              </div>
            </div>
          </div>

          <div className="hidden md:block">
            <div className="relative mx-auto max-w-lg">
              <img
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000&q=85"
                alt="Beautiful modern living room"
                className="h-[440px] w-full rounded-3xl object-cover shadow-2xl"
              />

              <div className="absolute -bottom-6 -left-8 rounded-2xl bg-white p-5 shadow-xl">
                <p className="text-sm font-medium text-gray-500">A better way to furnish</p>
                <p className="mt-1 text-lg font-extrabold text-green-900">
                  Live more. Own less.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

{/* Delivery Availability Checker */}
<section className="bg-green-50 px-5 py-14 lg:px-8">
  <div className="mx-auto max-w-4xl rounded-3xl bg-white p-7 shadow-sm sm:p-10">
    <div className="text-center">
      <p className="font-bold uppercase tracking-widest text-green-700">
        Delivery Availability
      </p>

      <h2 className="mt-3 text-2xl font-extrabold text-gray-900 sm:text-3xl">
        Is RentEase available in your area?
      </h2>

      <p className="mt-3 text-gray-500">
        Enter your PIN code to check delivery availability.
      </p>
    </div>

    <form
      onSubmit={handleCheckAvailability}
      className="mx-auto mt-7 flex max-w-xl flex-col gap-3 sm:flex-row"
    >
      <input
        type="text"
        inputMode="numeric"
        maxLength={6}
        value={pincode}
        onChange={(e) => {
          setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
          setAvailability(null);
        }}
        placeholder="Enter 6-digit PIN code"
        className="min-w-0 flex-1 rounded-full border border-gray-300 px-6 py-3.5 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-100"
      />

      <button
        type="submit"
        disabled={checkingAvailability}
        className="rounded-full bg-green-800 px-8 py-3.5 font-bold text-white transition hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {checkingAvailability ? "Checking..." : "Check Availability"}
      </button>
    </form>

    {availability && (
      <div
        className={`mx-auto mt-5 max-w-xl rounded-xl p-4 text-center ${
          availability.available
            ? "bg-green-50 text-green-800"
            : "bg-red-50 text-red-700"
        }`}
      >
        <p className="font-bold">
          {availability.available ? "✓ Delivery Available!" : "Delivery Unavailable"}
        </p>

        <p className="mt-1 text-sm">
          {availability.message}
        </p>

        {availability.available && (
          <p className="mt-1 text-sm font-semibold">
            {availability.city}, {availability.state} - {pincode}
          </p>
        )}
      </div>
    )}

    <div className="mt-8 border-t border-gray-100 pt-6">
      <h3 className="text-center text-sm font-bold text-gray-800">
        Currently Serving Locations
      </h3>

      {serviceAreas.length > 0 ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {serviceAreas.map((area) => (
            <button
              key={area._id || area.pincode}
              type="button"
              onClick={() => {
                setPincode(area.pincode);
                setAvailability(null);
              }}
              className="rounded-full border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-800 transition hover:bg-green-100"
            >
              {area.city} - {area.pincode}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-center text-sm text-gray-500">
          No delivery locations are currently listed.
        </p>
      )}
    </div>
  </div>
</section>


      {/* Categories */}
      <section id="categories" className="scroll-mt-24 px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-bold uppercase tracking-widest text-green-700">
                Explore Categories
              </p>
              <h2 className="mt-3 text-3xl font-extrabold text-gray-900 sm:text-4xl">
                Everything your home needs
              </h2>
              <p className="mt-3 text-gray-500">
                Find the essentials for your everyday living.
              </p>
            </div>

            <Link to="/products" className="font-bold text-green-800 hover:text-green-600">
              View All Products →
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {categories.map((category) => (
              <Link
                key={category.name}
                to={category.link}
                className={`${category.color} group flex min-h-52 items-center justify-between overflow-hidden rounded-3xl p-8 transition hover:-translate-y-1 hover:shadow-lg sm:p-10`}
              >
                <div>
                  <h3 className="text-2xl font-extrabold text-gray-900">
                    {category.name}
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    {category.subtitle}
                  </p>
                  <span className="mt-6 inline-block font-bold text-green-800">
                    Explore Now →
                  </span>
                </div>

                <span className="text-7xl transition duration-300 group-hover:scale-110 sm:text-8xl">
                  {category.icon}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-gray-50 px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-bold uppercase tracking-widest text-green-700">
                Discover Your Next Rental
              </p>
              <h2 className="mt-3 text-3xl font-extrabold text-gray-900 sm:text-4xl">
                Featured Rentals
              </h2>
              <p className="mt-3 text-gray-500">
                Explore products available in our rental catalog.
              </p>
            </div>

            <Link
              to="/products"
              className="font-bold text-green-800 transition hover:text-green-600"
            >
              Explore All →
            </Link>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-white py-16 text-center text-gray-500">
              Loading available rentals...
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
              <p className="font-semibold text-red-600">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 rounded-full bg-green-800 px-6 py-2.5 font-semibold text-white"
              >
                Try Again
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
              <p className="text-xl font-bold text-gray-800">
                No rentals available right now
              </p>
              <p className="mt-2 text-gray-500">
                Please check our catalog again soon.
              </p>
              <Link
                to="/products"
                className="mt-5 inline-block font-bold text-green-800"
              >
                Visit Product Catalog →
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.slice(0, 8).map((product) => {
                const imageUrl = getImageUrl(product);

                return (
                  <article
                    key={product._id}
                    className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Link
                      to={`/products/${product._id}`}
                      className="relative block h-56 overflow-hidden bg-gray-100"
                    >
                      <div className="absolute inset-0 flex items-center justify-center text-5xl">
                        {product.category === "furniture" ? "🛋️" : "🏠"}
                      </div>

                      {imageUrl && (
                        <img
                          src={imageUrl}
                          alt={product.name}
                          loading="lazy"
                          className="relative h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      )}
                    </Link>

                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wide text-green-700">
                        {product.category} {product.subCategory ? `· ${product.subCategory}` : ""}
                      </p>

                      <Link to={`/products/${product._id}`}>
                        <h3 className="mt-2 line-clamp-1 text-lg font-bold text-gray-900 transition hover:text-green-800">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="mt-2 line-clamp-2 min-h-10 text-sm text-gray-500">
                        {product.description || "Explore this rental product."}
                      </p>

                      <div className="mt-5 flex items-end justify-between border-t border-gray-100 pt-4">
                        <div>
                          <p className="text-xl font-extrabold text-green-900">
                            ₹{Number(product.monthlyRent).toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs text-gray-500">per month</p>
                        </div>

                        <Link
                          to={`/products/${product._id}`}
                          className="rounded-full bg-green-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-green-900"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Why RentEase */}
      <section className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="font-bold uppercase tracking-widest text-green-700">
              Why Choose RentEase
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              More flexibility. Less hassle.
            </h2>
            <p className="mt-4 leading-7 text-gray-500">
              Enjoy the things you need without the long-term commitment of ownership.
            </p>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: "💰",
                title: "Affordable Rentals",
                description: "Choose monthly rental options instead of large upfront purchases.",
              },
              {
                icon: "📅",
                title: "Flexible Tenure",
                description: "Select from the rental tenure options available for each product.",
              },
              {
                icon: "🚚",
                title: "Easy Delivery",
                description: "Choose your delivery date and serviceable location at checkout.",
              },
              {
                icon: "🛠️",
                title: "Maintenance Support",
                description: "Raise maintenance requests for support during your rental.",
              },
            ].map((item) => (
              <div key={item.title} className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 text-3xl">
                  {item.icon}
                </div>
                <h3 className="mt-5 text-lg font-extrabold text-gray-900">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-gray-500">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 bg-green-950 px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="font-bold uppercase tracking-widest text-green-300">
              Simple Process
            </p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Renting made easy
            </h2>
            <p className="mt-4 leading-7 text-green-100">
              Get what you need in just a few simple steps.
            </p>
          </div>

          <div className="grid gap-10 md:grid-cols-3">
            {[
              {
                number: "01",
                icon: "🔎",
                title: "Explore Products",
                description: "Browse furniture and appliances and choose what works for your home.",
              },
              {
                number: "02",
                icon: "🛒",
                title: "Choose Your Plan",
                description: "Select your rental tenure, add products to your cart and schedule delivery.",
              },
              {
                number: "03",
                icon: "🏡",
                title: "Enjoy Your Space",
                description: "Receive your rentals and manage them through your RentEase account.",
              },
            ].map((step) => (
              <div key={step.number} className="text-center">
                <p className="text-sm font-extrabold tracking-widest text-green-300">
                  STEP {step.number}
                </p>
                <div className="mx-auto mt-5 flex h-20 w-20 items-center justify-center rounded-full bg-green-800 text-4xl">
                  {step.icon}
                </div>
                <h3 className="mt-6 text-xl font-extrabold">{step.title}</h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-green-100">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link
              to="/products"
              className="inline-block rounded-full bg-green-400 px-8 py-3.5 font-extrabold text-green-950 transition hover:bg-green-300"
            >
              Start Exploring →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 px-5 py-12 text-gray-300 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="text-3xl font-extrabold text-white">
              RentEase<span className="text-green-400">.</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-7 text-gray-400">
              Making everyday living easier with flexible furniture and appliance rentals.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-white">Explore</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm">
              <Link to="/products" className="hover:text-green-400">All Products</Link>
              <Link to="/products?category=furniture" className="hover:text-green-400">Furniture</Link>
              <Link to="/products?category=appliances" className="hover:text-green-400">Appliances</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-white">Your Account</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm">
              <Link to="/login" className="hover:text-green-400">Login</Link>
              <Link to="/register" className="hover:text-green-400">Create Account</Link>
              <Link to="/cart" className="hover:text-green-400">Shopping Cart</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-white">RentEase</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm">
              <a href="#categories" className="hover:text-green-400">Categories</a>
              <Link to="/products" className="hover:text-green-400">Browse Rentals</Link>
              <a href="#how-it-works" className="hover:text-green-400">How It Works</a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-gray-800 pt-6 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} RentEase. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default Home;
