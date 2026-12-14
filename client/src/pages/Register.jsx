
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../services/api";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      const data = await registerUser(formData);

      if (data.user.role !== "customer") {
        throw new Error("Registration did not create a customer account.");
      }

      localStorage.setItem("rentease_token", data.token);
      localStorage.setItem("rentease_user", JSON.stringify(data.user));

      navigate("/products");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <Link to="/" className="block text-center text-3xl font-bold text-green-800">
          RentEase<span className="text-green-500">.</span>
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 text-center mt-8">
          Create Your Account
        </h1>

        <p className="text-gray-500 text-center mt-2">
          Join RentEase and explore flexible rentals.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {[
            { name: "name", label: "Full Name", type: "text", placeholder: "Enter your name" },
            { name: "email", label: "Email Address", type: "email", placeholder: "Enter your email" },
            { name: "phone", label: "Phone Number", type: "tel", placeholder: "Enter your phone number" },
            { name: "password", label: "Password", type: "password", placeholder: "Minimum 8 characters" },
          ].map((field) => (
            <div key={field.name}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {field.label}
              </label>
              <input
                type={field.type}
                name={field.name}
                value={formData[field.name]}
                onChange={handleChange}
                placeholder={field.placeholder}
                required={field.name !== "phone"}
                minLength={field.name === "password" ? 8 : undefined}
                autoComplete={field.name === "password" ? "new-password" : field.name}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-700"
              />
            </div>
          ))}

          {error && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-800 hover:bg-green-900 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-gray-600 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-green-800 font-semibold hover:underline">
            Login
          </Link>
        </p>

        <Link to="/" className="block text-center text-sm text-gray-500 mt-5 hover:text-green-800">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}

export default Register;
