
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAdminServiceAreas,
  createServiceArea,
  updateServiceArea
} from "../services/api";

function AdminServiceAreas() {
  const [serviceAreas, setServiceAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    city: "",
    state: "",
    pincode: ""
  });

  const [filters, setFilters] = useState({
    city: "",
    state: "",
    deliveryAvailable: ""
  });

  const loadServiceAreas = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "") params[key] = value;
      });

      const data = await fetchAdminServiceAreas(params);
      setServiceAreas(data.serviceAreas || []);
    } catch (err) {
      setError(err.message || "Unable to load service areas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServiceAreas();
  }, [filters]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddServiceArea = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const data = await createServiceArea({
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim()
      });

      setSuccess(data.message || "Service area added successfully");

      setFormData({
        city: "",
        state: "",
        pincode: ""
      });

      await loadServiceAreas();
    } catch (err) {
      setError(err.message || "Unable to add service area");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (area, field) => {
    try {
      setError("");
      setSuccess("");

      await updateServiceArea(area._id, {
        [field]: !area[field]
      });

      setSuccess("Service area updated successfully");
      await loadServiceAreas();
    } catch (err) {
      setError(err.message || "Unable to update service area");
    }
  };

  const activeCount = serviceAreas.filter(
    (area) => area.isActive && area.deliveryAvailable
  ).length;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/admin"
              className="mb-3 inline-block text-sm font-medium text-green-700 hover:underline"
            >
              ← Back to Admin Dashboard
            </Link>

            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Service Area Management
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              Manage PIN codes where RentEase delivery is available.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Service Areas</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {serviceAreas.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Currently Delivery Available
            </p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {activeCount}
            </p>
          </div>
        </div>

        <div className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            Add New Service Area
          </h2>

          <form
            onSubmit={handleAddServiceArea}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              type="text"
              name="city"
              placeholder="City"
              value={formData.city}
              onChange={handleInputChange}
              required
              className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-green-600"
            />

            <input
              type="text"
              name="state"
              placeholder="State"
              value={formData.state}
              onChange={handleInputChange}
              required
              className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-green-600"
            />

            <input
              type="text"
              name="pincode"
              placeholder="6-digit PIN code"
              value={formData.pincode}
              onChange={handleInputChange}
              required
              maxLength={6}
              pattern="[1-9][0-9]{5}"
              inputMode="numeric"
              className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-green-600"
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Adding..." : "+ Add Service Area"}
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-gray-900">
              Manage Service Areas
            </h2>

            <button
              onClick={loadServiceAreas}
              disabled={loading}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              Refresh
            </button>
          </div>

          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Filter by city"
              value={filters.city}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  city: e.target.value
                }))
              }
              className="rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-green-600"
            />

            <input
              type="text"
              placeholder="Filter by state"
              value={filters.state}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  state: e.target.value
                }))
              }
              className="rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-green-600"
            />

            <select
              value={filters.deliveryAvailable}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  deliveryAvailable: e.target.value
                }))
              }
              className="rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-green-600"
            >
              <option value="">All delivery statuses</option>
              <option value="true">Delivery Available</option>
              <option value="false">Delivery Unavailable</option>
            </select>
          </div>

          {loading ? (
            <p className="py-10 text-center text-gray-500">
              Loading service areas...
            </p>
          ) : serviceAreas.length === 0 ? (
            <p className="py-10 text-center text-gray-500">
              No service areas found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">City</th>
                    <th className="px-4 py-3 font-semibold">State</th>
                    <th className="px-4 py-3 font-semibold">PIN Code</th>
                    <th className="px-4 py-3 font-semibold">Active</th>
                    <th className="px-4 py-3 font-semibold">
                      Delivery
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {serviceAreas.map((area) => (
                    <tr key={area._id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 font-medium text-gray-900">
                        {area.city}
                      </td>

                      <td className="px-4 py-4 text-gray-600">
                        {area.state}
                      </td>

                      <td className="px-4 py-4 font-medium text-gray-700">
                        {area.pincode}
                      </td>

                      <td className="px-4 py-4">
                        <button
                          onClick={() =>
                            handleToggle(area, "isActive")
                          }
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            area.isActive
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {area.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>

                      <td className="px-4 py-4">
                        <button
                          onClick={() =>
                            handleToggle(area, "deliveryAvailable")
                          }
                          disabled={!area.isActive}
                          className={`rounded-full px-3 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                            area.deliveryAvailable
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {area.deliveryAvailable
                            ? "Available"
                            : "Unavailable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default AdminServiceAreas;
