
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminInventory() {
  const [products, setProducts] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [repairLoading, setRepairLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("rentease_token");

      const response = await fetch(`${API_URL}/products/manage`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load inventory");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  const fetchRepairs = async () => {
  try {
    setRepairLoading(true);

    const token = localStorage.getItem("rentease_token");

    const response = await fetch(`${API_URL}/products/repairs`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load repair history");
    }

    setRepairs(data.repairs || []);
  } catch (err) {
    alert(err.message);
  } finally {
    setRepairLoading(false);
  }
};
const updateRepairStatus = async (repair, status) => {
  try {
    const token = localStorage.getItem("rentease_token");

    const response = await fetch(
      `${API_URL}/products/repairs/${repair._id}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to update repair status");
    }

    alert(data.message || "Repair status updated successfully.");

    await Promise.all([fetchRepairs(), fetchProducts()]);
  } catch (err) {
    alert(err.message);
  }
};

  useEffect(() => {
  fetchProducts();
  fetchRepairs();

}, []);

  const updateProductStatus = async (product) => {
    try {
      const token = localStorage.getItem("rentease_token");

      const response = await fetch(
        `${API_URL}/products/${product._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !product.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update product status");
      }

      await fetchProducts();
    } catch (err) {
      alert(err.message);
    }
  };

  const updateProductQuantity = async (product) => {
    const newQuantity = window.prompt(
      `Enter new total quantity for ${product.name}:`,
      product.quantity
    );

    if (newQuantity === null) return;

    const quantity = Number(newQuantity);

    if (!Number.isInteger(quantity) || quantity < 0) {
      alert("Please enter a valid non-negative whole number.");
      return;
    }

    if (
      quantity <
  (product.rentedQuantity || 0) +
  (product.damagedQuantity || 0) +
  (product.underRepairQuantity || 0)
    ) {
      alert("Total quantity cannot be less than rented + damaged + under-repair stock.");
      return;
    }

    try {
      const token = localStorage.getItem("rentease_token");

      const response = await fetch(`${API_URL}/products/${product._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update stock quantity");
      }

      alert("Stock quantity updated successfully.");
      await fetchProducts();
    } catch (err) {
      alert(err.message);
    }
  };

  const createRepairRequest = async (product) => {
  const quantityInput = window.prompt(
    `Damaged stock available: ${product.damagedQuantity}\nEnter quantity to send for repair:`
  );

  if (quantityInput === null) return;

  const quantity = Number(quantityInput);

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > product.damagedQuantity
  ) {
    alert("Please enter a valid quantity within damaged stock.");
    return;
  }

  const issueDescription = window.prompt(
    "Describe the damage or repair issue:"
  );

  if (!issueDescription?.trim()) return;

  try {
    const token = localStorage.getItem("rentease_token");

    const response = await fetch(
      `${API_URL}/products/${product._id}/repairs`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity, issueDescription }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to create repair request");
    }

    alert("Repair request created successfully.");
    await Promise.all([fetchProducts(), fetchRepairs()]);
  } catch (err) {
    alert(err.message);
  }
};

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name?.toLowerCase().includes(search.toLowerCase()) ||
      product.category?.toLowerCase().includes(search.toLowerCase()) ||
      product.vendor?.name?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "active" && product.isActive) ||
      (filter === "inactive" && !product.isActive);

    return matchesSearch && matchesFilter;
  });

  const totalQuantity = products.reduce(
    (sum, product) => sum + (product.quantity || 0),
    0
  );

  const rentedQuantity = products.reduce(
    (sum, product) => sum + (product.rentedQuantity || 0),
    0
  );

  const damagedQuantity = products.reduce(
    (sum, product) => sum + (product.damagedQuantity || 0),
    0
  );
  const underRepairQuantity = products.reduce(
  (sum, product) => sum + (product.underRepairQuantity || 0),
  0
);

  const availableQuantity = products.reduce(
    (sum, product) => sum + (product.availableQuantity || 0),
    0
  );

  const stockCards = [
    { title: "Total Products", value: products.length, icon: "🛋️" },
    { title: "Total Stock", value: totalQuantity, icon: "📦" },
    { title: "Rented Stock", value: rentedQuantity, icon: "🏠" },
    { title: "Available Stock", value: availableQuantity, icon: "✅" },
    { title: "Damaged Stock", value: damagedQuantity, icon: "⚠️" },
    { title: "Under Repair", value: underRepairQuantity, icon: "🔧" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
          <div>
            <p className="text-sm font-semibold text-green-700">RentEase</p>
            <h1 className="text-2xl font-bold text-gray-900">
              Inventory Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Monitor products and manage platform inventory.
            </p>
          </div>

          <Link
            to="/admin"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {loading ? (
          <p className="rounded-xl border bg-white p-6 text-gray-500">
            Loading inventory...
          </p>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            {error}
            <button
              onClick={fetchProducts}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {stockCards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">{card.title}</p>
                    <span className="text-2xl">{card.icon}</span>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-gray-900">
                    {card.value}
                  </p>
                </div>
              ))}
            </section>

            <section className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-bold text-gray-900">
                  All Products ({filteredProducts.length})
                </h2>

                <button
                  onClick={fetchProducts}
                  className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
                >
                  Refresh Inventory
                </button>
              </div>

              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Search product, category or vendor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-lg border px-4 py-2 text-sm outline-none focus:border-green-600"
                />

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="rounded-lg border px-4 py-2 text-sm outline-none focus:border-green-600"
                >
                  <option value="all">All Products</option>
                  <option value="active">Active Products</option>
                  <option value="inactive">Inactive Products</option>
                </select>
              </div>

              {filteredProducts.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  No products found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1250px] border-separate border-spacing-0 text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                      <tr className="sticky top-0 z-10 bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                        <th className="p-3">Product</th>
                        <th className="p-3">Vendor</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Monthly Rent</th>
                        <th className="p-3">Total</th>
                        <th className="p-3">Rented</th>
                        <th className="p-3">Damaged</th>
                        <th className="p-3">Under Repair</th>
                        <th className="p-3">Available</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {filteredProducts.map((product) => (
                        <tr
                            key={product._id}
                            className="transition-colors hover:bg-green-50/50"
                          >
                          <td className="p-3 font-medium text-gray-900">
                            {product.name}
                          </td>
                          <td className="p-3 text-gray-600">
                            {product.vendor?.name || "N/A"}
                          </td>
                          <td className="p-3 capitalize text-gray-600">
                            {product.category}
                          </td>
                          <td className="p-3">
                            ₹{product.monthlyRent?.toLocaleString("en-IN")}
                          </td>
                          <td className="p-3">{product.quantity ?? 0}</td>
                          <td className="p-3">{product.rentedQuantity ?? 0}</td>
                          <td className="p-3 text-red-600">
                            {product.damagedQuantity ?? 0}
                          </td>
                          <td className="p-3 text-orange-600">
                            {product.underRepairQuantity ?? 0}
                          </td>
                          <td className="p-3 text-green-700">
                            {product.availableQuantity ?? 0}
                          </td>
                          <td className="p-3">
                            <span
                              className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                product.isActive
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {product.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          
                        
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => updateProductStatus(product)}
                                className={`min-w-[100px] rounded-lg px-3 py-2 text-xs font-semibold transition-all hover:shadow-sm ${
                                  product.isActive
                                    ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                    : "border border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                                }`}
                              >
                                {product.isActive ? "Deactivate" : "Activate"}
                              </button>

                              <button
                                onClick={() => updateProductQuantity(product)}
                                className="min-w-[105px] rounded-lg border border-blue-600 bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:border-blue-700 hover:bg-blue-700 hover:shadow-md"
                              >
                                Update Stock
                              </button>
                              <button
                                onClick={() => createRepairRequest(product)}
                                disabled={!product.damagedQuantity}
                                className="min-w-[100px] rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Send for Repair
                              </button>
                            </div>
                          </td>


                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

<section className="mt-8 rounded-xl border bg-white p-5 shadow-sm">
  <div className="mb-5 flex items-center justify-between">
    <h2 className="text-lg font-bold text-gray-900">
      Repair History ({repairs.length})
    </h2>

    <button
      onClick={fetchRepairs}
      disabled={repairLoading}
      className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
    >
      {repairLoading ? "Loading..." : "Refresh Repairs"}
    </button>
  </div>

  {repairs.length === 0 ? (
    <p className="py-8 text-center text-sm text-gray-500">
      No repair requests found.
    </p>
  ) : (
    <div className="space-y-4">
      {repairs.map((repair) => (
        <div
          key={repair._id}
          className="rounded-lg border p-4"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row">
            <div>
              <h3 className="font-semibold text-gray-900">
                {repair.product?.name || "Product unavailable"}
              </h3>

              <p className="mt-1 text-sm text-gray-600">
                Vendor: {repair.vendor?.name || "N/A"}
              </p>

              <p className="mt-1 text-sm text-gray-600">
                Quantity: {repair.quantity}
              </p>

              <p className="mt-2 text-sm text-gray-700">
                Issue: {repair.issueDescription}
              </p>

              {repair.repairNotes && (
                <p className="mt-1 text-sm text-gray-600">
                  Notes: {repair.repairNotes}
                </p>
              )}

              <p className="mt-2 text-sm font-medium">
                Repair Cost: ₹{repair.repairCost || 0}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize text-gray-700">
                {repair.status.replace("_", " ")}
              </span>

              {repair.status === "requested" && (
                <button
                  onClick={() =>
                    updateRepairStatus(repair, "in_progress")
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Start Repair
                </button>
              )}

              {repair.status === "in_progress" && (
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      updateRepairStatus(repair, "completed")
                    }
                    className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700"
                  >
                    Complete
                  </button>

                  <button
                    onClick={() =>
                      updateRepairStatus(repair, "cancelled")
                    }
                    className="rounded-lg bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )}
</section>

          </>
        )}
      </main>
    </div>
  );
}
