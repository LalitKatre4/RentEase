
import { useEffect, useState } from "react";
import {
  fetchManageProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../services/api";


const initialForm = {
  name: "",
  description: "",
  category: "furniture",
  subCategory: "",
  monthlyRent: "",
  securityDeposit: "",
  tenureOptions: "3,6,12",
  images: "",
  quantity: "",
  isActive: true,
};


function VendorProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [repairs, setRepairs] = useState([]);
  const [repairLoading, setRepairLoading] = useState(false);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetchManageProducts();
      setProducts(response.products || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load inventory."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadRepairs = async () => {
  try {
    setRepairLoading(true);

    const token = localStorage.getItem("rentease_token");

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/products/repairs`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load repair history.");
    }

    setRepairs(data.repairs || []);
  } catch (err) {
    setError(err.message || "Unable to load repair history.");
  } finally {
    setRepairLoading(false);
  }
};

  const createRepairRequest = async (product) => {
  const damagedQuantity = Number(product.damagedQuantity || 0);

  if (damagedQuantity <= 0) {
    setError("No damaged stock available for repair.");
    return;
  }

  const quantityInput = window.prompt(
    `Damaged quantity: ${damagedQuantity}\nEnter quantity to send for repair:`
  );

  if (quantityInput === null) return;

  const quantity = Number(quantityInput);

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > damagedQuantity
  ) {
    setError("Please enter a valid repair quantity.");
    return;
  }

  const issueDescription = window.prompt(
    "Describe the product issue:"
  );

  if (!issueDescription?.trim()) return;

  try {
    setError("");
    setSuccess("");

    const token = localStorage.getItem("rentease_token");

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/products/${product._id}/repairs`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          quantity,
          issueDescription: issueDescription.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to create repair request.");
    }

    setSuccess("Repair request created successfully.");
    await Promise.all([loadProducts(), loadRepairs()]);
  } catch (err) {
    setError(err.message || "Unable to create repair request.");
  }
};

const updateRepairStatus = async (repair, status) => {
  try {
    setError("");
    setSuccess("");

    const token = localStorage.getItem("rentease_token");

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/products/repairs/${repair._id}/status`,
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
      throw new Error(data.message || "Unable to update repair status.");
    }

    setSuccess(`Repair marked as ${status.replace("_", " ")}.`);
    await Promise.all([loadProducts(), loadRepairs()]);
  } catch (err) {
    setError(err.message || "Unable to update repair status.");
  }
};
    useEffect(() => {
      loadProducts();
      loadRepairs();
    }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category || "furniture",
      subCategory: product.subCategory || "",
      monthlyRent: String(product.monthlyRent ?? ""),
      securityDeposit: String(product.securityDeposit ?? ""),
      tenureOptions: (product.tenureOptions || []).join(","),
      images: (product.images || []).join("\n"),
      quantity: String(product.quantity ?? ""),
      isActive: product.isActive,
    });

    setShowForm(true);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const tenureOptions = form.tenureOptions
      .split(",")
      .map((value) => Number(value.trim()));

    const images = form.images
      .split(/\n/)
      .map((value) => value.trim())
      .filter(Boolean);

    if (
      !tenureOptions.length ||
      tenureOptions.some(
        (value) => !Number.isInteger(value) || value <= 0
      ) ||
      new Set(tenureOptions).size !== tenureOptions.length
    ) {
      setError("Enter valid unique tenure options, e.g. 3,6,12.");
      return;
    }

    const monthlyRent = Number(form.monthlyRent);
    const securityDeposit = Number(form.securityDeposit);
    const quantity = Number(form.quantity);

    if (
      !Number.isFinite(monthlyRent) ||
      monthlyRent < 0 ||
      !Number.isFinite(securityDeposit) ||
      securityDeposit < 0 ||
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      setError("Please enter valid rent, deposit and stock quantity.");
      return;
    }

    const productData = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      subCategory: form.subCategory.trim(),
      monthlyRent,
      securityDeposit,
      tenureOptions,
      images,
      quantity,
    };

    if (editingId) {
      productData.isActive = form.isActive;
    }

    try {
      setSaving(true);

      if (editingId) {
        await updateProduct(editingId, productData);
        setSuccess("Product updated successfully.");
      } else {
        await createProduct(productData);
        setSuccess("Product added successfully.");
      }

      resetForm();
      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${product.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteProduct(product._id);
      setSuccess("Product deactivated successfully.");
      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to deactivate product."
      );
    }
  };
  const totalDamagedQuantity = products.reduce(
  (total, product) => total + Number(product.damagedQuantity || 0),
  0
);

const totalUnderRepairQuantity = products.reduce(
  (total, product) => total + Number(product.underRepairQuantity || 0),
  0
);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-7xl">

        <header className="mb-8 flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-green-700">
              RentEase Vendor
            </p>
            <h1 className="text-2xl font-bold text-gray-900">
              Product Inventory
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Add products and manage your rental inventory.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => window.history.back()}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Back
            </button>

            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
                setError("");
                setSuccess("");
              }}
              className="rounded-lg bg-green-700 px-5 py-2 text-sm font-medium text-white hover:bg-green-800"
            >
              + Add Product
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {showForm && (
          <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-semibold text-gray-900">
              {editingId ? "Edit Product" : "Add New Product"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Product Name
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Category
                  </label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  >
                    <option value="furniture">Furniture</option>
                    <option value="appliances">Appliances</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Subcategory
                  </label>
                  <input
                    name="subCategory"
                    value={form.subCategory}
                    onChange={handleChange}
                    placeholder="e.g. bed, sofa, refrigerator"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Monthly Rent (₹)
                  </label>
                  <input
                    type="number"
                    name="monthlyRent"
                    value={form.monthlyRent}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Security Deposit (₹)
                  </label>
                  <input
                    type="number"
                    name="securityDeposit"
                    value={form.securityDeposit}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Total Quantity
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    value={form.quantity}
                    onChange={handleChange}
                    min="0"
                    step="1"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Tenure Options (Months)
                  </label>
                  <input
                    name="tenureOptions"
                    value={form.tenureOptions}
                    onChange={handleChange}
                    placeholder="3,6,12"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  required
                  maxLength={2000}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Product Image References (one per line)
                </label>
                <textarea
                  name="images"
                  value={form.images}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Paste image URLs, one per line"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </div>

              {editingId && (
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={form.isActive}
                    onChange={handleChange}
                    className="h-4 w-4"
                  />
                  Product is active and visible in catalog
                </label>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-green-700 px-5 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Product"
                    : "Add Product"}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-red-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Damaged Stock</p>
            <p className="mt-2 text-2xl font-bold text-red-600">
              {totalDamagedQuantity}
            </p>
          </div>

          <div className="rounded-xl border border-orange-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Under Repair</p>
            <p className="mt-2 text-2xl font-bold text-orange-600">
              {totalUnderRepairQuantity}
            </p>
          </div>
        </div>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              Your Products
            </h2>
            <span className="text-sm text-gray-500">
              {products.length} products
            </span>
          </div>

          {loading ? (
            <p className="py-10 text-center text-gray-500">
              Loading inventory...
            </p>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
              <p className="font-medium text-gray-700">
                No products found.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Add your first product to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Monthly Rent</th>
                    <th className="px-4 py-3">Total Stock</th>
                    <th className="px-4 py-3">Rented</th>
                    <th className="px-4 py-3">Damaged</th>
                    <th className="px-4 py-3">Under Repair</th>
                    <th className="px-4 py-3">Available</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {products.map((product) => (
                    <tr key={product._id} className="hover:bg-gray-50">
                      <td className="px-4 py-4">
                        <p className="font-medium text-gray-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {product.subCategory}
                        </p>
                      </td>

                      <td className="px-4 py-4 capitalize">
                        {product.category}
                      </td>

                      <td className="px-4 py-4">
                        ₹{product.monthlyRent}
                      </td>

                      <td className="px-4 py-4">
                        {product.quantity}
                      </td>

                      <td className="px-4 py-4">
                        {product.rentedQuantity}
                      </td>
                      <td className="px-4 py-4 text-red-600 font-medium">
                        {product.damagedQuantity || 0}
                      </td>

                      <td className="px-4 py-4 text-orange-600 font-medium">
                        {product.underRepairQuantity || 0}
                      </td>

                      <td className="px-4 py-4">
                        {product.availableQuantity}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            product.isActive
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {product.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleEdit(product)}
                            className="font-medium text-blue-700 hover:text-blue-900"
                          >
                            Edit
                          </button>

                          {product.isActive && (
                            <button
                              onClick={() => handleDeactivate(product)}
                              className="font-medium text-red-600 hover:text-red-800"
                            >
                              Deactivate
                            </button>
                          )}
                          {Number(product.damagedQuantity || 0) > 0 && (
                            <button
                              onClick={() => createRepairRequest(product)}
                              className="font-medium text-orange-600 hover:text-orange-800"
                            >
                              Send for Repair
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="mt-10">
  <div className="mb-5">
    <h2 className="text-xl font-semibold text-gray-900">
      Repair History
    </h2>
    <p className="mt-1 text-sm text-gray-500">
      Track the repair status of your damaged products.
    </p>
  </div>

  {repairLoading ? (
    <p className="py-6 text-center text-gray-500">
      Loading repair history...
    </p>
  ) : repairs.length === 0 ? (
    <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
      No repair requests found.
    </div>
  ) : (
    <div className="space-y-4">
      {repairs.map((repair) => (
        <div
          key={repair._id}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row">
            <div>
              <h3 className="font-semibold text-gray-900">
                {repair.product?.name || "Product"}
              </h3>

              <p className="mt-1 text-sm text-gray-600">
                Quantity: {repair.quantity}
              </p>

              <p className="mt-1 text-sm text-gray-600">
                Issue: {repair.issueDescription}
              </p>

              {repair.repairNotes && (
                <p className="mt-1 text-sm text-gray-600">
                  Notes: {repair.repairNotes}
                </p>
              )}

              <p className="mt-2 text-sm text-gray-600">
                Repair Cost: ₹{repair.repairCost || 0}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium capitalize text-blue-700">
                {repair.status.replace("_", " ")}
              </span>

              {repair.status === "requested" && (
                <button
                  onClick={() =>
                    updateRepairStatus(repair, "in_progress")
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Start Repair
                </button>
              )}

              {repair.status === "in_progress" && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      updateRepairStatus(repair, "completed")
                    }
                    className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
                  >
                    Complete
                  </button>

                  <button
                    onClick={() =>
                      updateRepairStatus(repair, "cancelled")
                    }
                    className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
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
      </div>
    </div>
  );
}

export default VendorProducts;
