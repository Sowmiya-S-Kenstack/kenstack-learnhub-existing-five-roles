
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import "./MyCourses.css";

function formatFee(fee) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(fee || 0));
}

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function MyCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const fetchMyCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/course-enrollments/my");

      const approvedCourses = response.data.filter(
        (enrollment) => enrollment.enrollment_status === "Approved"
      );

      setCourses(approvedCourses);
    } catch (err) {
      console.error("Error fetching my courses:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load your courses. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyCourses();
  }, [fetchMyCourses]);

  return (
    <div className="my-courses-page">
      <div className="my-courses-header">
        <div>
          <h1>My Courses</h1>
          <p>View and manage the courses you are enrolled in.</p>
        </div>

        <button
          className="my-courses-refresh-btn"
          onClick={fetchMyCourses}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <div className="my-courses-summary">
        <div className="my-courses-summary-card">
          <div className="summary-icon">📚</div>
          <div>
            <h3>{courses.length}</h3>
            <p>Approved Courses</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="my-courses-message">
          Loading your courses...
        </div>
      ) : error ? (
        <div className="my-courses-error">
          {error}
          <button onClick={fetchMyCourses}>Try Again</button>
        </div>
      ) : courses.length === 0 ? (
        <div className="my-courses-empty">
          <div className="empty-icon">📖</div>
          <h2>No Approved Courses Yet</h2>
          <p>
            Your approved course enrolments will appear here.
            Explore Available Courses to submit an enrolment request.
          </p>
        </div>
      ) : (
        <div className="my-courses-grid">
          {courses.map((enrollment) => (
            <div
              className="my-course-card"
              key={enrollment.enrollment_id}
            >
              <div className="my-course-card-top">
                <span className="my-course-category">
                  {enrollment.course_name}
                </span>
                <span className="my-course-status">
                  Approved
                </span>
              </div>

              <h2>{enrollment.course_name}</h2>

              <div className="my-course-details">
                <div>
                  <span>Duration</span>
                  <strong>
                    {enrollment.course_duration} Days
                  </strong>
                </div>

                <div>
                  <span>Mode</span>
                  <strong>{enrollment.course_mode}</strong>
                </div>

                <div>
                  <span>Course Fee</span>
                  <strong>{formatFee(enrollment.course_fee)}</strong>
                </div>

                <div>
                  <span>Enrolment Date</span>
                  <strong>
                    {formatDate(enrollment.enrollment_date)}
                  </strong>
                </div>
              </div>

              <button
                className="my-course-details-btn"
                onClick={() => setSelectedCourse(enrollment)}
              >
                View Details
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedCourse && (
        <div
          className="my-course-modal-overlay"
          onClick={() => setSelectedCourse(null)}
        >
          <div
            className="my-course-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="my-course-modal-header">
              <h2>Course Details</h2>
              <button
                onClick={() => setSelectedCourse(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="my-course-modal-body">
              <h3>{selectedCourse.course_name}</h3>

              <div className="my-course-info-row">
                <span>Admission Number</span>
                <strong>{selectedCourse.admission_number}</strong>
              </div>

              <div className="my-course-info-row">
                <span>Course Duration</span>
                <strong>{selectedCourse.course_duration} Days</strong>
              </div>

              <div className="my-course-info-row">
                <span>Course Mode</span>
                <strong>{selectedCourse.course_mode}</strong>
              </div>

              <div className="my-course-info-row">
                <span>Course Fee</span>
                <strong>{formatFee(selectedCourse.course_fee)}</strong>
              </div>

              <div className="my-course-info-row">
                <span>Enrolment Date</span>
                <strong>
                  {formatDate(selectedCourse.enrollment_date)}
                </strong>
              </div>

              <div className="my-course-info-row">
                <span>Enrolment Status</span>
                <strong className="approved-text">Approved</strong>
              </div>
            </div>

            <div className="my-course-modal-footer">
              <button onClick={() => setSelectedCourse(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyCourses;
