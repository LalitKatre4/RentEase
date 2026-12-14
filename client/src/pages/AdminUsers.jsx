
import { useEffect, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [showVendorForm, setShowVendorForm] = useState(false);
  const [vendorData, setVendorData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("rentease_token");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      if (role) params.append("role", role);
      if (status !== "") params.append("isActive", status);

      const response = await fetch(
        `${API_URL}/admin/users?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch users");
      }

      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, role, status]);

  const handleVendorChange = (e) => {
    setVendorData({
      ...vendorData,
      [e.target.name]: e.target.value,
    });
  };

  const handleCreateVendor = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/vendors`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(vendorData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create vendor");
      }

      setMessage("Vendor account created successfully.");
      setVendorData({
        name: "",
        email: "",
        password: "",
        phone: "",
      });
      setShowVendorForm(false);
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (user) => {
    const action = user.isActive ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this account?`)) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/admin/users/${user._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isActive: !user.isActive }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update account status");
      }

      setMessage(`Account ${action}d successfully.`);
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5">
          <div>
            <p className="text-sm font-semibold text-green-700">RentEase</p>
            <h1 className="text-2xl font-bold text-gray-900">
              User Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage customers, vendors and account access.
            </p>
          </div>

          <a
            href="/admin"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Back to Dashboard
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">All Users</h2>
            <p className="text-sm text-gray-500">
              {users.length} users displayed
            </p>
          </div>

          <button
            onClick={() => setShowVendorForm(!showVendorForm)}
            className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
          >
            {showVendorForm ? "Close Form" : "+ Create Vendor"}
          </button>
        </div>

        {showVendorForm && (
          <form
            onSubmit={handleCreateVendor}
            className="mb-8 rounded-xl border bg-white p-6 shadow-sm"
          >
            <h3 className="mb-4 text-lg font-bold text-gray-900">
              Create Vendor Account
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <input
                name="name"
                value={vendorData.name}
                onChange={handleVendorChange}
                placeholder="Vendor name"
                required
                minLength={2}
                maxLength={50}
                className="rounded-lg border px-4 py-3"
              />

              <input
                name="email"
                type="email"
                value={vendorData.email}
                onChange={handleVendorChange}
                placeholder="Vendor email"
                required
                className="rounded-lg border px-4 py-3"
              />

              <input
                name="password"
                type="password"
                value={vendorData.password}
                onChange={handleVendorChange}
                placeholder="Password (minimum 8 characters)"
                required
                minLength={8}
                className="rounded-lg border px-4 py-3"
              />

              <input
                name="phone"
                value={vendorData.phone}
                onChange={handleVendorChange}
                placeholder="Phone (optional)"
                className="rounded-lg border px-4 py-3"
              />
            </div>

            <button
              type="submit"
              className="mt-5 rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800"
            >
              Create Vendor
            </button>
          </form>
        )}

        <div className="mb-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or phone"
            className="rounded-lg border px-4 py-2.5"
          />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border px-4 py-2.5"
          >
            <option value="">All Roles</option>
            <option value="customer">Customer</option>
            <option value="vendor">Vendor</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border px-4 py-2.5"
          >
            <option value="">All Statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
          {loading ? (
            <p className="p-8 text-center text-gray-500">Loading users...</p>
          ) : users.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              No users found.
            </p>
          ) : (
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {users.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {user.name}
                    </td>
                    <td className="px-5 py-4 text-gray-600">{user.email}</td>
                    <td className="px-5 py-4 text-gray-600">
                      {user.phone || "—"}
                    </td>
                    <td className="px-5 py-4 capitalize">{user.role}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          user.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {user.role !== "admin" ? (
                        <button
                          onClick={() => handleStatusChange(user)}
                          className={`font-semibold ${
                            user.isActive
                              ? "text-red-600 hover:text-red-800"
                              : "text-green-700 hover:text-green-900"
                          }`}
                        >
                          {user.isActive ? "Deactivate" : "Activate"}
                        </button>
                      ) : (
                        <span className="text-gray-400">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
