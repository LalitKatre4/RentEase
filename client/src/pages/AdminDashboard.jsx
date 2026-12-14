
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const adminModules = [
  {
    title: "User Management",
    description: "View customers and vendors, manage account status and create vendor accounts.",
    icon: "👥",
    path: "/admin/users",
  },
  {
    title: "Order Management",
    description: "View, confirm and manage customer orders.",
    icon: "🛒",
    path: "/admin/orders",
  },
  {
    title: "Rental Management",
    description: "Manage active and completed rentals.",
    icon: "🏠",
    path: "/admin/rentals",
  },
  {
    title: "Delivery Management",
    description: "Track and manage customer deliveries.",
    icon: "🚚",
    path: "/admin/deliveries",
  },
  {
    title: "Pickup Management",
    description: "Manage rental return and pickup requests.",
    icon: "📦",
    path: "/admin/pickups",
  },
  {
    title: "Maintenance Management",
    description: "Review customer maintenance requests and monitor repair activities.",
    icon: "🔧",
    path: "/admin/maintenance",
  },
  {
    title: "Service Area Management",
    description: "Add PIN codes and manage delivery availability across service locations.",
    icon: "📍",
    path: "/admin/service-areas",
  },
  {
    title: "Inventory Management",
    description: "View all products and manage total, rented, damaged and available stock.",
    icon: "📦",
    path: "/admin/inventory",
  },
];

const StatCard = ({ title, value, icon, description }) => (
  <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <span className="text-2xl">{icon}</span>
    </div>
    <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
    {description && (
      <p className="mt-1 text-xs text-gray-500">{description}</p>
    )}
  </div>
);

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem("rentease_token");

        const response = await fetch(`${API_URL}/admin/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load dashboard");
        }

        setDashboard(data.dashboard);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const products = dashboard?.products || {};
  const users = dashboard?.users || {};
  const orders = dashboard?.orders || {};
  const rentals = dashboard?.rentals || {};
  const revenue = dashboard?.revenue || {};
  const customerRetention = dashboard?.customerRetention || {};
  const maintenance = dashboard?.maintenance || {};
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
          <div>
            <p className="text-sm font-semibold text-green-700">RentEase</p>
            <h1 className="text-2xl font-bold text-gray-900">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your rental platform from one place.
            </p>
          </div>

          <Link
            to="/"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <section className="mb-10">
          <h2 className="mb-5 text-lg font-bold text-gray-900">
            Business Overview
          </h2>

          {loading ? (
            <p className="rounded-xl border bg-white p-6 text-gray-500">
              Loading dashboard statistics...
            </p>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              {error}
              <button
                onClick={() => window.location.reload()}
                className="ml-3 font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Customers"
                  value={users.totalCustomers ?? 0}
                  icon="👥"
                />
                <StatCard
                  title="Total Vendors"
                  value={users.totalVendors ?? 0}
                  icon="🏪"
                />
                <StatCard
                  title="Total Products"
                  value={products.total ?? 0}
                  icon="🛋️"
                  description={`${products.active ?? 0} active listings`}
                />
                <StatCard
                  title="Total Orders"
                  value={orders.total ?? 0}
                  icon="🛒"
                />
                <StatCard
                  title="Total Rentals"
                  value={rentals.total ?? 0}
                  icon="🏠"
                />
                <StatCard
                  title="Active Rentals"
                  value={
                    rentals.byStatus?.find(
                      (item) => item._id === "active"
                    )?.count ?? 0
                  }
                  icon="🏠"
                />
                <StatCard
                  title="Pending Maintenance"
                  value={dashboard?.maintenance?.pending ?? 0}
                  icon="🔧"
                />
                <StatCard
                  title="Customer Retention Rate"
                  value={`${customerRetention.retentionRate ?? 0}%`}
                  icon="🔁"
                  description={`${customerRetention.repeatCustomers ?? 0} repeat customers out of ${customerRetention.totalCustomersWithRentals ?? 0} customers with rentals`}
                />
                <StatCard
                  title="Average Maintenance Resolution"
                  value={`${maintenance.averageResolutionTimeHours ?? 0} hrs`}
                  icon="🛠️"
                  description={`${maintenance.resolvedRequests ?? 0} resolved requests`}
                />
                <StatCard
                  title="Monthly Recurring Revenue"
                  value={`₹${(revenue.mrr ?? 0).toLocaleString("en-IN")}`}
                  icon="💰"
                  description="From currently active rentals"
                />
                <StatCard
                  title="Total Rental Revenue"
                  value={`₹${(revenue.totalRevenue ?? 0).toLocaleString("en-IN")}`}
                  icon="📊"
                  description="Total contract value of completed rentals"
                />
                <StatCard
                  title="Rented Stock"
                  value={products.rentedQuantity ?? 0}
                  icon="📦"
                />
                <StatCard
                  title="Available Stock"
                  value={products.availableQuantity ?? 0}
                  icon="✅"
                />
              </div>

              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                <div className="rounded-xl border bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-gray-900">
                      Inventory Utilisation
                    </h3>
                    <span className="text-xl font-bold text-green-700">
                      {products.utilisation ?? 0}%
                    </span>
                  </div>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-green-600 transition-all"
                      style={{
                        width: `${Math.min(products.utilisation ?? 0, 100)}%`,
                      }}
                    />
                  </div>

                  <p className="mt-3 text-sm text-gray-500">
                    {products.rentedQuantity ?? 0} rented out of{" "}
                    {products.totalQuantity ?? 0} total units.
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-6 shadow-sm">
                  <h3 className="font-bold text-gray-900">
                    Inventory Stock Summary
                  </h3>

                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total Stock</span>
                      <strong>{products.totalQuantity ?? 0}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Rented Stock</span>
                      <strong>{products.rentedQuantity ?? 0}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Available Stock</span>
                      <strong>{products.availableQuantity ?? 0}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Damaged Stock</span>
                      <strong className="text-red-600">
                        {products.damagedQuantity ?? 0}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-900">
            Admin Modules
          </h2>
          <p className="mt-1 mb-6 text-sm text-gray-500">
            Select a module to manage RentEase operations.
          </p>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {adminModules.map((module) => (
              <Link
                key={module.path}
                to={module.path}
                className="group rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-green-300 hover:shadow-md"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-2xl">
                  {module.icon}
                </div>

                <h3 className="text-lg font-bold text-gray-900 group-hover:text-green-700">
                  {module.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {module.description}
                </p>

                <div className="mt-5 font-semibold text-green-700">
                  Open Module →
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
