
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import "./AvailableCourses.css";

function AvailableCourses() {
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [confirmCourse, setConfirmCourse] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [courseResponse, enrollmentResponse] = await Promise.all([
        api.get("/courses/", {
          params: {
            page: 1,
            limit: 100,
            status: "Active",
          },
        }),
        api.get("/course-enrollments/my"),
      ]);

      setCourses(Array.isArray(courseResponse.data) ? courseResponse.data : []);
      setEnrollments(
        Array.isArray(enrollmentResponse.data) ? enrollmentResponse.data : []
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load available courses. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatFee = (fee) =>
    Number(fee || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  const categories = [
    "All",
    ...new Set(courses.map((course) => course.course_category).filter(Boolean)),
  ];

  const filteredCourses = courses.filter((course) => {
    const keyword = search.trim().toLowerCase();

    const matchesSearch =
      course.course_name?.toLowerCase().includes(keyword) ||
      course.course_category?.toLowerCase().includes(keyword) ||
      course.course_description?.toLowerCase().includes(keyword);

    const matchesCategory =
      categoryFilter === "All" ||
      course.course_category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const getEnrollment = (courseId) =>
    enrollments.find((item) => item.course_id === courseId);

  const openEnrollmentConfirmation = (course) => {
    setError("");
    setSuccess("");
    setConfirmCourse(course);
  };

  const submitEnrollment = async () => {
    if (!confirmCourse || submitting) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await api.post("/course-enrollments/", {
        course_id: confirmCourse.course_id,
      });

      setSuccess(
        `Your enrolment request for ${confirmCourse.course_name} was submitted successfully.`
      );

      setConfirmCourse(null);
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to submit your enrolment request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getActionLabel = (enrollment) => {
    if (!enrollment) return "Enrol Now";

    if (enrollment.enrollment_status === "Pending") return "Request Pending";
    if (enrollment.enrollment_status === "Approved") return "Enrolled";
    if (enrollment.enrollment_status === "Rejected") return "Apply Again";

    return "Enrol Now";
  };

  const isActionDisabled = (enrollment) =>
    enrollment?.enrollment_status === "Pending" ||
    enrollment?.enrollment_status === "Approved";

  return (
    <div className="available-courses-page">
      <div className="available-courses-header">
        <div>
          <h1>Available Courses</h1>
          <p>
            Explore our training programs and enrol in the courses you want to
            learn.
          </p>
        </div>

        <div className="available-course-count">
          <span>{courses.length}</span>
          <small>Active Courses</small>
        </div>
      </div>

      {error && <div className="available-alert error">{error}</div>}
      {success && <div className="available-alert success">{success}</div>}

      <div className="available-filter-panel">
        <input
          type="text"
          placeholder="Search by course name or category..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? "All Categories" : category}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="available-empty">Loading available courses...</div>
      ) : filteredCourses.length === 0 ? (
        <div className="available-empty">
          <h3>No courses found</h3>
          <p>
            {courses.length === 0
              ? "There are currently no active courses available."
              : "Try changing your search or category filter."}
          </p>
        </div>
      ) : (
        <div className="available-course-grid">
          {filteredCourses.map((course) => {
            const enrollment = getEnrollment(course.course_id);

            return (
              <div className="available-course-card" key={course.course_id}>
                <div className="available-card-top">
                  <span className="available-category">
                    {course.course_category}
                  </span>

                  <span
                    className={`available-enrollment-status ${
                      enrollment
                        ? enrollment.enrollment_status.toLowerCase()
                        : "not-enrolled"
                    }`}
                  >
                    {enrollment
                      ? enrollment.enrollment_status
                      : "Not Enrolled"}
                  </span>
                </div>

                <h2>{course.course_name}</h2>

                <p className="available-course-description">
                  {course.course_description ||
                    "Explore this training program and develop your skills."}
                </p>

                <div className="available-course-info">
                  <div>
                    <span>Duration</span>
                    <strong>{course.course_duration} Days</strong>
                  </div>

                  <div>
                    <span>Mode</span>
                    <strong>{course.course_mode}</strong>
                  </div>

                  <div>
                    <span>Level</span>
                    <strong>{course.course_level}</strong>
                  </div>

                  <div>
                    <span>Course Fee</span>
                    <strong>{formatFee(course.course_fee)}</strong>
                  </div>
                </div>

                <div className="available-course-actions">
                  <button
                    type="button"
                    className="available-view-btn"
                    onClick={() => setSelectedCourse(course)}
                  >
                    View Details
                  </button>

                  <button
                    type="button"
                    className="available-enrol-btn"
                    disabled={isActionDisabled(enrollment)}
                    onClick={() => openEnrollmentConfirmation(course)}
                  >
                    {getActionLabel(enrollment)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedCourse && (
        <div className="available-modal-overlay">
          <div className="available-modal">
            <div className="available-modal-header">
              <div>
                <h2>Course Details</h2>
                <p>Review the course information.</p>
              </div>

              <button
                type="button"
                className="available-close-btn"
                onClick={() => setSelectedCourse(null)}
              >
                ×
              </button>
            </div>

            <div className="available-detail-grid">
              <div>
                <span>Course Name</span>
                <strong>{selectedCourse.course_name}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{selectedCourse.course_category}</strong>
              </div>

              <div>
                <span>Duration</span>
                <strong>{selectedCourse.course_duration} Days</strong>
              </div>

              <div>
                <span>Course Fee</span>
                <strong>{formatFee(selectedCourse.course_fee)}</strong>
              </div>

              <div>
                <span>Mode</span>
                <strong>{selectedCourse.course_mode}</strong>
              </div>

              <div>
                <span>Level</span>
                <strong>{selectedCourse.course_level}</strong>
              </div>

              <div className="available-detail-full">
                <span>Description</span>
                <p>
                  {selectedCourse.course_description || "Not provided"}
                </p>
              </div>

              <div className="available-detail-full">
                <span>Syllabus</span>
                <p className="available-syllabus">
                  {selectedCourse.course_syllabus || "Not provided"}
                </p>
              </div>
            </div>

            <div className="available-modal-actions">
              <button
                type="button"
                className="available-view-btn"
                onClick={() => setSelectedCourse(null)}
              >
                Close
              </button>

              {!isActionDisabled(getEnrollment(selectedCourse.course_id)) && (
                <button
                  type="button"
                  className="available-enrol-btn"
                  onClick={() => {
                    const course = selectedCourse;
                    setSelectedCourse(null);
                    openEnrollmentConfirmation(course);
                  }}
                >
                  {getActionLabel(getEnrollment(selectedCourse.course_id))}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmCourse && (
        <div className="available-modal-overlay">
          <div className="available-confirm-modal">
            <div className="available-confirm-icon">?</div>

            <h2>Confirm Enrolment</h2>

            <p>
              Do you want to submit an enrolment request for{" "}
              <strong>{confirmCourse.course_name}</strong>?
            </p>

            <p className="available-confirm-note">
              Your request will be sent to the administration team for review.
            </p>

            <div className="available-modal-actions">
              <button
                type="button"
                className="available-view-btn"
                onClick={() => setConfirmCourse(null)}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="available-enrol-btn"
                onClick={submitEnrollment}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Yes, Submit Request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AvailableCourses;
