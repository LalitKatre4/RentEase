
import { Link, useNavigate } from "react-router-dom";

function VendorDashboard() {
    const navigate = useNavigate();
    const handleLogout = () => {
    localStorage.removeItem("rentease_token");
    localStorage.removeItem("rentease_user");
    navigate("/");
    };
  const sections = [
    {
      title: "Vendor Orders",
      description: "View customer orders and manage product acceptance.",
      path: "/vendor/orders",
    },
    {
      title: "Product Inventory",
      description: "Add new products, update rental prices, and manage stock availability.",
      path: "/vendor/products",
    },
    {
      title: "Vendor Rentals",
      description: "Monitor active rentals and manage pickup requests.",
      path: "/vendor/rentals",
    },
    {
      title: "Vendor Deliveries",
      description: "View and manage your product deliveries.",
      path: "/vendor/deliveries",
    },
    {
      title: "Maintenance Management",
      description: "Review customer maintenance requests and manage repairs.",
      path: "/vendor/maintenance",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
                <p className="text-sm font-medium text-green-700">
                RentEase Vendor
                </p>
                <h1 className="text-2xl font-bold text-gray-900">
                Vendor Dashboard
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                Manage your orders, rentals, and deliveries.
                </p>
            </div>

            <button
                onClick={handleLogout}
                className="rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
                Logout
            </button>
            </header>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <Link
              key={section.path}
              to={section.path}
              className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-green-300 hover:shadow-md"
            >
              <h2 className="text-lg font-semibold text-gray-900">
                {section.title}
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                {section.description}
              </p>
              <p className="mt-5 text-sm font-medium text-green-700">
                Open Section →
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default VendorDashboard;
