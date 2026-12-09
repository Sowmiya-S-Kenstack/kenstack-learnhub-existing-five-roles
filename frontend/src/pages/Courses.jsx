
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { getCurrentUser } from "../utils/auth";
import "./Courses.css";

const initialForm = {
  course_name: "",
  course_category: "Full Stack",
  course_description: "",
  course_duration: "",
  course_fee: "",
  course_mode: "Online",
  course_level: "Beginner",
  course_syllabus: "",
};

const categories = [
  "Full Stack",
  "AI",
  "Internship",
  "Programming",
  "Data Science",
  "Web Development",
  "Other",
];

function Courses() {
  const user = getCurrentUser();
  const role = user?.role?.role_name;

  const canManage = ["SUPER_ADMIN", "ADMIN"].includes(role);

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [viewCourse, setViewCourse] = useState(null);
  const [editingCourse, setEditingCourse] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [confirmCourse, setConfirmCourse] = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/courses/", {
        params: {
          page: 1,
          limit: 100,
          status: statusFilter === "All" ? "" : statusFilter,
        },
      });

      setCourses(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load courses. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [statusFilter]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        course.course_name?.toLowerCase().includes(keyword) ||
        course.course_category?.toLowerCase().includes(keyword);

      const matchesCategory =
        categoryFilter === "All" ||
        course.course_category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [courses, search, categoryFilter]);

  const activeCount = courses.filter(
    (course) => course.course_status === "Active"
  ).length;

  const inactiveCount = courses.filter(
    (course) => course.course_status === "Inactive"
  ).length;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddModal = () => {
    setEditingCourse(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);

    setForm({
      course_name: course.course_name || "",
      course_category: course.course_category || "Full Stack",
      course_description: course.course_description || "",
      course_duration: course.course_duration || "",
      course_fee: course.course_fee || "",
      course_mode: course.course_mode || "Online",
      course_level: course.course_level || "Beginner",
      course_syllabus: course.course_syllabus || "",
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (Number(form.course_duration) <= 0) {
      setError("Course duration must be greater than zero.");
      return;
    }

    if (Number(form.course_fee) < 0) {
      setError("Course fee cannot be negative.");
      return;
    }

    const payload = {
      ...form,
      course_duration: Number(form.course_duration),
      course_fee: Number(form.course_fee),
    };

    try {
      setSaving(true);

      if (editingCourse) {
        await api.put(
          `/courses/${editingCourse.course_id}`,
          payload
        );

        setSuccess("Course updated successfully.");
      } else {
        await api.post("/courses/", payload);

        setSuccess("Course created successfully.");
      }

      setModalOpen(false);
      setForm(initialForm);
      setEditingCourse(null);

      await fetchCourses();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to save course. Please check the information."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (course) => {
  const newStatus =
    course.course_status === "Active" ? "Inactive" : "Active";

  setConfirmCourse({
    ...course,
    newStatus,
  });
};

const confirmStatusChange = async () => {
  if (!confirmCourse) return;

  try {
    setStatusUpdating(true);
    setError("");
    setSuccess("");

    await api.patch(
      `/courses/${confirmCourse.course_id}/status`,
      { course_status: confirmCourse.newStatus }
    );

    setSuccess(
      `Course ${confirmCourse.newStatus.toLowerCase()} successfully.`
    );

    setConfirmCourse(null);

    await fetchCourses();
  } catch (err) {
    setError(
      err.response?.data?.detail ||
      "Unable to update course status."
    );
  } finally {
    setStatusUpdating(false);
  }
};

  const formatFee = (fee) => {
    return Number(fee || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="courses-page">

      <div className="courses-header">
  <div>
    <h1>
      {role === "STUDENT"
        ? "Available Courses"
        : role === "TECHNICAL_TRAINER"
        ? "Available Courses"
        : "Course Management"}
    </h1>

    <p>
      {role === "STUDENT"
        ? "Explore available courses and choose the course you want to learn."
        : role === "TECHNICAL_TRAINER"
        ? "Explore active training courses at Kenstack LearnHub."
        : "Manage and explore training courses at Kenstack LearnHub."}
    </p>
  </div>

        {canManage && (
          <button className="course-primary-btn" onClick={openAddModal}>
            + Add New Course
          </button>
        )}
      </div>

      {error && <div className="course-alert error">{error}</div>}
      {success && <div className="course-alert success">{success}</div>}

      <div className="course-stat-grid">
        <div className="course-stat-card">
          <span>Total Courses</span>
          <h2>{courses.length}</h2>
        </div>

        <div className="course-stat-card">
          <span>Active Courses</span>
          <h2>{activeCount}</h2>
        </div>

        <div className="course-stat-card">
          <span>Inactive Courses</span>
          <h2>{inactiveCount}</h2>
        </div>
      </div>

      <div className="course-filter-panel">
        <input
          type="text"
          placeholder="Search course name or category..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        {canManage && (
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        )}
      </div>

      <div className="course-table-card">
        <div className="course-table-heading">
          <h2>Available Courses</h2>
          <span>{filteredCourses.length} courses</span>
        </div>

        {loading ? (
          <div className="course-empty">Loading courses...</div>
        ) : filteredCourses.length === 0 ? (
          <div className="course-empty">
            No courses found. Add a course to get started.
          </div>
        ) : (
          <div className="course-table-scroll">
            <table className="course-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Category</th>
                  <th>Duration</th>
                  <th>Mode</th>
                  <th>Level</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((course) => (
                  <tr key={course.course_id}>
                    <td>
                      <strong>{course.course_name}</strong>
                      <small>ID: {course.course_id}</small>
                    </td>

                    <td>{course.course_category}</td>
                    <td>{course.course_duration} Days</td>
                    <td>{course.course_mode}</td>
                    <td>{course.course_level}</td>
                    <td>{formatFee(course.course_fee)}</td>

                    <td>
                      <span
                        className={`course-status ${
                          course.course_status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {course.course_status}
                      </span>
                    </td>

                    <td>
                      <div className="course-actions">
                        <button
                          className="course-view-btn"
                          onClick={() => setViewCourse(course)}
                        >
                          View
                        </button>

                        {canManage && (
                          <>
                            <button
                              className="course-edit-btn"
                              onClick={() => openEditModal(course)}
                            >
                              Edit
                            </button>

                            <button
                              className="course-status-btn"
                              onClick={() => handleStatusChange(course)}
                            >
                              {course.course_status === "Active"
                                ? "Deactivate"
                                : "Activate"}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Course Modal */}
      {modalOpen && (
        <div className="course-modal-overlay">
          <div className="course-modal">
            <div className="course-modal-header">
              <div>
                <h2>
                  {editingCourse ? "Edit Course" : "Add New Course"}
                </h2>
                <p>Enter the course information below.</p>
              </div>

              <button
                className="course-close-btn"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            {error && <div className="course-alert error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="course-form-grid">

                <div className="course-form-group">
                  <label>Course Name *</label>
                  <input
                    name="course_name"
                    value={form.course_name}
                    onChange={handleChange}
                    placeholder="Example: Python Full Stack"
                    minLength="2"
                    maxLength="150"
                    required
                  />
                </div>

                <div className="course-form-group">
                  <label>Course Category *</label>
                  <select
                    name="course_category"
                    value={form.course_category}
                    onChange={handleChange}
                    required
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="course-form-group">
                  <label>Course Duration (Days) *</label>
                  <input
                    type="number"
                    name="course_duration"
                    value={form.course_duration}
                    onChange={handleChange}
                    min="1"
                    max="3650"
                    placeholder="Example: 60"
                    required
                  />
                </div>

                <div className="course-form-group">
                  <label>Course Fee (₹) *</label>
                  <input
                    type="number"
                    name="course_fee"
                    value={form.course_fee}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    placeholder="Example: 15000"
                    required
                  />
                </div>

                <div className="course-form-group">
                  <label>Course Mode *</label>
                  <select
                    name="course_mode"
                    value={form.course_mode}
                    onChange={handleChange}
                    required
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>

                <div className="course-form-group">
                  <label>Course Level *</label>
                  <select
                    name="course_level"
                    value={form.course_level}
                    onChange={handleChange}
                    required
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div className="course-form-group full-width">
                  <label>Course Description</label>
                  <textarea
                    name="course_description"
                    value={form.course_description}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Enter course description..."
                  />
                </div>

                <div className="course-form-group full-width">
                  <label>Course Syllabus</label>
                  <textarea
                    name="course_syllabus"
                    value={form.course_syllabus}
                    onChange={handleChange}
                    rows="4"
                    placeholder="Enter topics covered in this course..."
                  />
                </div>

              </div>

              <div className="course-modal-actions">
                <button
                  type="button"
                  className="course-cancel-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="course-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingCourse
                    ? "Update Course"
                    : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Course Details */}
      {viewCourse && (
        <div className="course-modal-overlay">
          <div className="course-modal course-details-modal">
            <div className="course-modal-header">
              <div>
                <h2>Course Details</h2>
                <p>Complete course information.</p>
              </div>

              <button
                className="course-close-btn"
                onClick={() => setViewCourse(null)}
              >
                ×
              </button>
            </div>

            <div className="course-detail-grid">
              <div>
                <span>Course ID</span>
                <strong>{viewCourse.course_id}</strong>
              </div>

              <div>
                <span>Course Name</span>
                <strong>{viewCourse.course_name}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{viewCourse.course_category}</strong>
              </div>

              <div>
                <span>Duration</span>
                <strong>{viewCourse.course_duration} Days</strong>
              </div>

              <div>
                <span>Course Fee</span>
                <strong>{formatFee(viewCourse.course_fee)}</strong>
              </div>

              <div>
                <span>Mode</span>
                <strong>{viewCourse.course_mode}</strong>
              </div>

              <div>
                <span>Level</span>
                <strong>{viewCourse.course_level}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{viewCourse.course_status}</strong>
              </div>

              <div className="full-width">
                <span>Description</span>
                <p>{viewCourse.course_description || "Not provided"}</p>
              </div>

              <div className="full-width">
                <span>Syllabus</span>
                <p className="course-syllabus-text">
                  {viewCourse.course_syllabus || "Not provided"}
                </p>
              </div>
            </div>

            <div className="course-modal-actions">
              <button
                className="course-cancel-btn"
                onClick={() => setViewCourse(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Course Status Confirmation Dialog */}
{confirmCourse && (
  <div className="course-modal-overlay">
    <div className="course-confirm-modal">

      <div className="course-confirm-icon">
        !
      </div>

      <h2>
        {confirmCourse.newStatus === "Active"
          ? "Activate Course?"
          : "Deactivate Course?"}
      </h2>

      <p>
        Are you sure you want to{" "}
        {confirmCourse.newStatus === "Active"
          ? "activate"
          : "deactivate"}{" "}
        <strong>{confirmCourse.course_name}</strong>?
      </p>

      <p className="course-confirm-note">
        {confirmCourse.newStatus === "Active"
          ? "This course will become available to students and trainers."
          : "This course will no longer be available to students and trainers."}
      </p>

      <div className="course-modal-actions">

        <button
          type="button"
          className="course-cancel-btn"
          onClick={() => setConfirmCourse(null)}
          disabled={statusUpdating}
        >
          Cancel
        </button>

        <button
          type="button"
          className="course-primary-btn"
          onClick={confirmStatusChange}
          disabled={statusUpdating}
        >
          {statusUpdating
            ? "Updating..."
            : confirmCourse.newStatus === "Active"
            ? "Yes, Activate"
            : "Yes, Deactivate"}
        </button>

      </div>
    </div>
  </div>
)}

    </div>
  );
}

export default Courses;