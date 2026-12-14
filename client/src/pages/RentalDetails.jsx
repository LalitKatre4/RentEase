
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchRentalById, raiseDepositDispute } from "../services/api";

function RentalDetails() {
  const { id } = useParams();

  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);
  const [disputeError, setDisputeError] = useState("");
  const [disputeMessage, setDisputeMessage] = useState("");

  useEffect(() => {
    const loadRental = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchRentalById(id);
        setRental(data.rental);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadRental();
  }, [id]);

  const handleRaiseDispute = async () => {
    const reason = disputeReason.trim();

    if (reason.length < 10) {
      setDisputeError("Please explain your dispute in at least 10 characters.");
      return;
    }

    try {
      setDisputeSubmitting(true);
      setDisputeError("");
      setDisputeMessage("");

      const result = await raiseDepositDispute(id, reason);
      const fresh = await fetchRentalById(id);

      setRental(fresh.rental);
      setDisputeMessage(result.message);
      setShowDisputeForm(false);
      setDisputeReason("");
    } catch (err) {
      setDisputeError(err.message);
    } finally {
      setDisputeSubmitting(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  };

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Loading rental details...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-3xl mx-auto bg-white rounded-xl p-8 text-center">
          <p className="text-red-600 mb-5">{error}</p>
          <Link to="/my-rentals" className="text-blue-600 hover:underline">
            Back to My Rentals
          </Link>
        </div>
      </div>
    );
  }

  if (!rental) return null;

  const loggedInUser = JSON.parse(
  localStorage.getItem("rentease_user") || "{}"
);

const backPath =
  loggedInUser.role === "vendor"
    ? "/vendor/rentals"
    : loggedInUser.role === "admin"
    ? "/admin/rentals"
    : "/my-rentals";

const backLabel =
  loggedInUser.role === "vendor"
    ? "Back to Vendor Rentals"
    : loggedInUser.role === "admin"
    ? "Back to All Rentals"
    : "Back to My Rentals";
  const productName =
    rental.product?.name || rental.productName || "Product";

  const imageValue = rental.product?.images?.[0];
  const imageUrl =
    typeof imageValue === "string"
      ? imageValue
      : imageValue?.url;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-5xl mx-auto">

        <Link
            to={backPath}
            className="text-blue-600 hover:underline text-sm"
            >
            ← {backLabel}
            </Link>

        <div className="mt-5 mb-8 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Rental Details
            </h1>
            <p className="text-gray-500 mt-2">
              Rental ID: {rental._id}
            </p>
          </div>

          <span
            className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${
              rental.status === "active"
                ? "bg-green-100 text-green-700"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {rental.status}
          </span>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold mb-5">
            Product Information
          </h2>

          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-full md:w-48 h-48 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={productName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400">
                  No Image
                </div>
              )}
            </div>

            <div>
              <h3 className="text-2xl font-semibold text-gray-900">
                {productName}
              </h3>

              <p className="text-gray-500 mt-2">
                {rental.product?.category || "Rental"}
                {rental.product?.subCategory
                  ? ` • ${rental.product.subCategory}`
                  : ""}
              </p>

              <div className="grid grid-cols-2 gap-5 mt-6">
                <div>
                  <p className="text-sm text-gray-500">Monthly Rent</p>
                  <p className="font-semibold">
                    {formatCurrency(rental.monthlyRent)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Quantity</p>
                  <p className="font-semibold">{rental.quantity}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Tenure</p>
                  <p className="font-semibold">
                    {rental.tenureMonths} Months
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Security Deposit</p>
                  <p className="font-semibold">
                    {formatCurrency(rental.securityDeposit)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-5">
              Rental Period
            </h2>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Start Date</p>
                <p className="font-medium">
                  {formatDate(rental.startDate)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Expected End Date</p>
                <p className="font-medium">
                  {formatDate(rental.endDate)}
                </p>
              </div>

              {rental.completedAt && (
                <div>
                  <p className="text-sm text-gray-500">Completed On</p>
                  <p className="font-medium">
                    {formatDate(rental.completedAt)}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-5">
              People & Order Information
            </h2>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Customer</p>
                <p className="font-medium">
                  {rental.customer?.name || "—"}
                </p>
                <p className="text-sm text-gray-500">
                  {rental.customer?.phone || ""}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Vendor</p>
                <p className="font-medium">
                  {rental.vendor?.name || "—"}
                </p>
                <p className="text-sm text-gray-500">
                  {rental.vendor?.phone || ""}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Order Status</p>
                <p className="font-medium capitalize">
                  {rental.order?.status?.replaceAll("_", " ") || "—"}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Payment Status</p>
                <p className="font-medium capitalize">
                  {rental.order?.paymentStatus || "—"}
                </p>
              </div>
            </div>
          </div>

        </div>
        
        {rental.extensionHistory?.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold mb-5">
              Rental Extension History
            </h2>

            <div className="space-y-5">
              {[...rental.extensionHistory].reverse().map((extension, index) => (
                <div
                  key={extension._id || index}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                    <h3 className="font-semibold text-gray-900">
                      Extension #{rental.extensionHistory.length - index}
                    </h3>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                        extension.paymentStatus === "paid"
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      Payment {extension.paymentStatus}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Previous End Date</p>
                      <p className="font-medium">
                        {formatDate(extension.previousEndDate)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">New End Date</p>
                      <p className="font-medium">
                        {formatDate(extension.newEndDate)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">Additional Months</p>
                      <p className="font-medium">
                        {extension.additionalMonths} Months
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">Additional Rent</p>
                      <p className="font-medium">
                        {formatCurrency(extension.additionalRent)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">Requested On</p>
                      <p className="font-medium">
                        {formatDate(extension.requestedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4">
            Rental Summary
          </h2>

          <div className="flex justify-between py-3 border-b">
            <span className="text-gray-600">Monthly Rent</span>
            <span className="font-medium">
              {formatCurrency(rental.monthlyRent)}
            </span>
          </div>

          <div className="flex justify-between py-3 border-b">
            <span className="text-gray-600">Quantity</span>
            <span className="font-medium">{rental.quantity}</span>
          </div>

          <div className="flex justify-between py-3 border-b">
            <span className="text-gray-600">Rental Duration</span>
            <span className="font-medium">
              {rental.tenureMonths} Months
            </span>
          </div>

          <div className="flex justify-between py-3 border-b">
            <span className="text-gray-600">Total Security Deposit</span>
            <span className="font-medium">
              {formatCurrency(
                rental.securityDeposit * rental.quantity
              )}
            </span>
          </div>

          <div className="mt-4 pt-3 border-t">
            <h3 className="font-semibold mb-3">
              Deposit Settlement
            </h3>

            {rental.depositSettlementStatus === "calculated" ? (
              <>
                <div className="flex justify-between py-2">
                  <span className="text-gray-600">Damage Deduction</span>
                  <span className="font-medium text-red-600">
                    {formatCurrency(rental.damageDeduction || 0)}
                  </span>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-gray-600">Refundable Deposit</span>
                  <span className="font-semibold text-green-600">
                    {formatCurrency(rental.refundableDeposit || 0)}
                  </span>
                </div>

                <p className="text-sm text-green-700 mt-2">
                  Deposit settlement calculated successfully.
                </p>

                {disputeMessage && (
                  <p className="text-sm text-green-700 mt-3">{disputeMessage}</p>
                )}

                {rental.depositDispute?.status === "open" && (
                  <div className="mt-4 rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm">
                    <p className="font-semibold text-yellow-800">
                      Dispute under review
                    </p>
                    <p className="mt-1 text-gray-700">
                      <strong>Your reason:</strong> {rental.depositDispute.reason}
                    </p>
                    <p className="mt-1 text-gray-500">
                      Raised on {formatDate(rental.depositDispute.raisedAt)}
                    </p>
                  </div>
                )}

                {rental.depositDispute?.status === "resolved" && (
                  <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm">
                    <p className="font-semibold text-blue-800">
                      Dispute resolved:{" "}
                      {rental.depositDispute.decision === "adjusted"
                        ? "deduction reduced"
                        : "original deduction upheld"}
                    </p>
                    <p className="mt-1 text-gray-700">
                      <strong>Your reason:</strong> {rental.depositDispute.reason}
                    </p>
                    <p className="mt-1 text-gray-700">
                      <strong>Admin response:</strong>{" "}
                      {rental.depositDispute.adminResponse}
                    </p>
                    <p className="mt-1 text-gray-500">
                      Original deduction:{" "}
                      {formatCurrency(
                        rental.depositDispute.originalDamageDeduction || 0
                      )}
                      {" · "}Resolved on {formatDate(rental.depositDispute.resolvedAt)}
                    </p>
                  </div>
                )}

                {loggedInUser.role === "customer" &&
                  rental.status === "completed" &&
                  Number(rental.damageDeduction) > 0 &&
                  (rental.depositDispute?.status || "none") === "none" && (
                    <div className="mt-4">
                      {!showDisputeForm ? (
                        <button
                          onClick={() => {
                            setShowDisputeForm(true);
                            setDisputeError("");
                          }}
                          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        >
                          Dispute Damage Deduction
                        </button>
                      ) : (
                        <div className="rounded-lg border p-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Why do you disagree with the deduction?
                          </label>

                          <textarea
                            rows={3}
                            maxLength={1000}
                            value={disputeReason}
                            onChange={(e) => setDisputeReason(e.target.value)}
                            placeholder="Explain your dispute (10 to 1000 characters)..."
                            className="border rounded-lg px-3 py-2 w-full"
                          />

                          {disputeError && (
                            <p className="mt-2 text-sm text-red-600">
                              {disputeError}
                            </p>
                          )}

                          <div className="mt-3 flex gap-3">
                            <button
                              onClick={handleRaiseDispute}
                              disabled={disputeSubmitting}
                              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              {disputeSubmitting ? "Submitting..." : "Submit Dispute"}
                            </button>

                            <button
                              onClick={() => {
                                setShowDisputeForm(false);
                                setDisputeError("");
                              }}
                              className="rounded-lg border px-4 py-2 text-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
              </>
            ) : (
              <p className="text-sm text-yellow-700">
                Deposit settlement is pending until the rental is completed and the returned product is inspected.
              </p>
            )}
          </div>
        </div>


      </div>
    </div>
  );
}

export default RentalDetails;
