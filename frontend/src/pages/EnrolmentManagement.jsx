
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import "./EnrolmentManagement.css";

function EnrolmentManagement() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [confirmAction, setConfirmAction] = useState(null);
  const [updating, setUpdating] = useState(false);

  const limit = 10;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const fetchEnrollments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, limit };

      if (filter !== "All") {
        params.enrollment_status = filter;
      }

      const response = await api.get("/course-enrollments/", { params });

      setEnrollments(response.data.enrollments || []);
      setTotal(response.data.total || 0);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load course enrolment requests."
      );
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    fetchEnrollments();
  }, [fetchEnrollments]);

  const handleStatusUpdate = async () => {
    if (!confirmAction || updating) return;

    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      await api.patch(
        `/course-enrollments/${confirmAction.enrollment_id}/status`,
        { enrollment_status: confirmAction.status }
      );

      setSuccess(
        `Enrolment request ${confirmAction.status.toLowerCase()} successfully.`
      );

      setConfirmAction(null);
      await fetchEnrollments();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update the enrolment request."
      );
    } finally {
      setUpdating(false);
    }
  };

  const filteredEnrollments = enrollments.filter((item) => {
    const keyword = search.trim().toLowerCase();

    return (
      item.student_name?.toLowerCase().includes(keyword) ||
      item.admission_number?.toLowerCase().includes(keyword) ||
      item.course_name?.toLowerCase().includes(keyword)
    );
  });

  const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatFee = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  const pendingCount = enrollments.filter(
    (item) => item.enrollment_status === "Pending"
  ).length;

  return (
    <div className="enrolment-management-page">
      <div className="enrolment-page-header">
        <div>
          <h1>Course Enrolment Management</h1>
          <p>
            Review student course enrolment requests and manage their status.
          </p>
        </div>

        <div className="enrolment-total-card">
          <strong>{total}</strong>
          <span>Total Requests</span>
        </div>
      </div>

      {error && <div className="enrolment-alert error">{error}</div>}
      {success && <div className="enrolment-alert success">{success}</div>}

      <div className="enrolment-summary">
        <div className="enrolment-summary-card">
          <span>Total Requests</span>
          <strong>{total}</strong>
        </div>

        <div className="enrolment-summary-card pending-card">
          <span>Pending on This Page</span>
          <strong>{pendingCount}</strong>
        </div>
      </div>

      <div className="enrolment-toolbar">
        <input
          type="text"
          placeholder="Search student, admission number or course..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        <button
          type="button"
          className="enrolment-refresh-btn"
          onClick={fetchEnrollments}
        >
          Refresh
        </button>
      </div>

      <div className="enrolment-table-container">
        {loading ? (
          <div className="enrolment-empty">Loading enrolment requests...</div>
        ) : filteredEnrollments.length === 0 ? (
          <div className="enrolment-empty">
            <h3>No enrolment requests found</h3>
            <p>Student course requests will appear here.</p>
          </div>
        ) : (
          <table className="enrolment-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Admission No.</th>
                <th>Course</th>
                <th>Fee</th>
                <th>Request Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredEnrollments.map((item) => (
                <tr key={item.enrollment_id}>
                  <td>
                    <strong>{item.student_name}</strong>
                  </td>
                  <td>{item.admission_number}</td>
                  <td>{item.course_name}</td>
                  <td>{formatFee(item.course_fee)}</td>
                  <td>{formatDate(item.enrollment_date)}</td>
                  <td>
                    <span
                      className={`enrolment-status ${item.enrollment_status.toLowerCase()}`}
                    >
                      {item.enrollment_status}
                    </span>
                  </td>
                  <td>
                    {item.enrollment_status === "Pending" ? (
                      <div className="enrolment-action-buttons">
                        <button
                          type="button"
                          className="enrolment-approve-btn"
                          onClick={() =>
                            setConfirmAction({
                              enrollment_id: item.enrollment_id,
                              student_name: item.student_name,
                              course_name: item.course_name,
                              status: "Approved",
                            })
                          }
                        >
                          Approve
                        </button>

                        <button
                          type="button"
                          className="enrolment-reject-btn"
                          onClick={() =>
                            setConfirmAction({
                              enrollment_id: item.enrollment_id,
                              student_name: item.student_name,
                              course_name: item.course_name,
                              status: "Rejected",
                            })
                          }
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="enrolment-no-action">Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="enrolment-pagination">
        <span>
          Page {page} of {totalPages} ({total} requests)
        </span>

        <div>
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>

          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {confirmAction && (
        <div className="enrolment-modal-overlay">
          <div className="enrolment-confirm-modal">
            <div className="enrolment-confirm-icon">?</div>

            <h2>Confirm {confirmAction.status}</h2>

            <p>
              Are you sure you want to{" "}
              <strong>{confirmAction.status.toLowerCase()}</strong> the course
              request from <strong>{confirmAction.student_name}</strong> for{" "}
              <strong>{confirmAction.course_name}</strong>?
            </p>

            <div className="enrolment-confirm-actions">
              <button
                type="button"
                className="enrolment-cancel-btn"
                disabled={updating}
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className={
                  confirmAction.status === "Approved"
                    ? "enrolment-approve-btn"
                    : "enrolment-reject-btn"
                }
                disabled={updating}
                onClick={handleStatusUpdate}
              >
                {updating ? "Updating..." : `Yes, ${confirmAction.status}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EnrolmentManagement;
