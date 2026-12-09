import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import "./Students.css";

function Students() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [studentsPerPage, setStudentsPerPage] = useState(10);

  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);

  const [profileError, setProfileError] = useState("");
  const [pendingStatusAction, setPendingStatusAction] = useState(null);

  const [dialog, setDialog] = useState({
    open: false,
    type: "",
    title: "",
    message: "",
  });

  const [pendingEdit, setPendingEdit] = useState(null);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/students/");

      const data = response.data;
      const studentList = Array.isArray(data)
        ? data
        : data?.students || data?.items || [];

      setStudents(studentList);
    } catch (err) {
      console.error("Error loading students:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load students. Please check your login and backend API."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const closeDialog = () => {
  setDialog({
    open: false,
    type: "",
    title: "",
    message: "",
  });
};

const requestStudentUpdate = (event) => {
  event.preventDefault();

  if (!editingStudent) return;

  const namePattern = /^[\p{L}][\p{L} .'-]*$/u;

if (!namePattern.test(editForm.full_name?.trim() || "")) {
  setError(
    "Full name must contain letters only. Numbers are not allowed."
  );
  return;
}

  if (!/^[0-9]{10}$/.test(editForm.mobile_number)) {
    setError("Mobile number must contain exactly 10 digits.");
    return;
  }

  if (
    editForm.whatsapp_number &&
    !/^[0-9]{10}$/.test(editForm.whatsapp_number)
  ) {
    setError("WhatsApp number must contain exactly 10 digits.");
    return;
  }

  setPendingEdit({
    studentId: editingStudent.student_id,
    payload: {
      full_name: editForm.full_name.trim(),
      email: editForm.email.trim(),
      mobile_number: editForm.mobile_number,
      whatsapp_number: editForm.whatsapp_number || null,
      gender: editForm.gender,
      date_of_birth: editForm.date_of_birth || null,
      college_name: editForm.college_name.trim(),
      department: editForm.department,
      year_of_study: editForm.year_of_study,
      address: editForm.address.trim(),
      course_name: editForm.course_name,
    },
  });

  setDialog({
    open: true,
    type: "confirm",
    title: "Confirm Student Update",
    message: "Are you sure you want to update these student details?",
  });
};

const confirmStudentUpdate = async () => {
  if (!pendingEdit) return;

  try {
    setSavingEdit(true);

    await api.put(
      `/students/${pendingEdit.studentId}`,
      pendingEdit.payload
    );

    setEditingStudent(null);
    setEditForm({});
    setPendingEdit(null);

    await fetchStudents();

    setDialog({
      open: true,
      type: "success",
      title: "Update Successful!",
      message: "Student details have been updated successfully.",
    });
  } catch (err) {
    const detail = err.response?.data?.detail;

    setDialog({
      open: true,
      type: "error",
      title: "Update Failed",
      message:
        typeof detail === "string"
          ? detail
          : "Unable to update student details. Please try again.",
    });
  } finally {
    setSavingEdit(false);
  }
};

  
  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        student.full_name?.toLowerCase().includes(searchText) ||
        student.email?.toLowerCase().includes(searchText) ||
        student.admission_number?.toLowerCase().includes(searchText) ||
        student.mobile_number?.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" ||
        student.registration_status === statusFilter;

      const matchesDepartment =
        departmentFilter === "All" ||
        student.department === departmentFilter;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [students, search, statusFilter, departmentFilter]);

  // Pagination calculations
const totalStudents = filteredStudents.length;

const totalPages = Math.ceil(totalStudents / studentsPerPage);

const startIndex = (currentPage - 1) * studentsPerPage;

const paginatedStudents = filteredStudents.slice(
  startIndex,
  startIndex + studentsPerPage
);

const handlePageChange = (page) => {
  if (page >= 1 && page <= totalPages) {
    setCurrentPage(page);
  }
};

useEffect(() => {
  setCurrentPage(1);
}, [search, statusFilter, departmentFilter]);

  const pendingCount = students.filter(
    (student) => student.registration_status === "Pending"
  ).length;

  const approvedCount = students.filter(
    (student) => student.registration_status === "Approved"
  ).length;

  const rejectedCount = students.filter(
    (student) => student.registration_status === "Rejected"
  ).length;

  const updateStudentStatus = (student, newStatus) => {
  const action = newStatus === "Approved" ? "approve" : "reject";

  setPendingStatusAction({ student, newStatus, action });

  setDialog({
    open: true,
    type: "confirm",
    title: `Confirm ${action}`,
    message: `Are you sure you want to ${action} ${student.full_name}'s registration?`,
  });
};

const confirmStudentStatusUpdate = async () => {
  if (!pendingStatusAction) return;

  const { student, newStatus, action } = pendingStatusAction;

  try {
    setUpdatingId(student.student_id);
    setError("");

    await api.patch(
      `/students/${student.student_id}/status`,
      { registration_status: newStatus }
    );

    setStudents((previous) =>
      previous.map((item) =>
        item.student_id === student.student_id
          ? { ...item, registration_status: newStatus }
          : item
      )
    );

    setSelectedStudent(null);
    setPendingStatusAction(null);

    setDialog({
      open: true,
      type: "success",
      title: "Registration Updated",
      message: `Student registration has been ${action}d successfully.`,
    });
  } catch (err) {
    setPendingStatusAction(null);

    setDialog({
      open: true,
      type: "error",
      title: "Update Failed",
      message:
        err.response?.data?.detail ||
        "Unable to update this student registration.",
    });
  } finally {
    setUpdatingId(null);
  }
};


  const openEditForm = (student) => {
  setEditingStudent(student);

  setEditForm({
    full_name: student.full_name || "",
    email: student.email || "",
    mobile_number: student.mobile_number || "",
    whatsapp_number: student.whatsapp_number || "",
    gender: student.gender || "",
    date_of_birth: student.date_of_birth
      ? String(student.date_of_birth).slice(0, 10)
      : "",
    college_name: student.college_name || "",
    department: student.department || "",
    year_of_study: student.year_of_study || "",
    address: student.address || "",
    course_name: student.course_name || "",
  });

  setSelectedStudent(null);
};

const handleEditChange = (event) => {
  const { name, value } = event.target;

  setEditForm((previous) => ({
    ...previous,
    [name]: value,
  }));
};


  const getStatusClass = (status) => {
    switch (status) {
      case "Approved":
        return "status-approved";
      case "Rejected":
        return "status-rejected";
      default:
        return "status-pending";
    }
  };

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

useEffect(() => {
  let photoUrl = "";
  let cancelled = false;

  const loadProfileData = async () => {
    if (!selectedStudent?.student_id) {
      setProfilePhotoUrl("");
      setDocuments([]);
      setProfileError("");
      return;
    }

    const studentId = selectedStudent.student_id;

    setProfilePhotoUrl("");
    setDocuments([]);
    setProfileError("");

    // Load existing profile photo
    try {
      const response = await api.get(
        `/students/${studentId}/photo`,
        { responseType: "blob" }
      );

      if (!cancelled) {
        photoUrl = URL.createObjectURL(response.data);
        setProfilePhotoUrl(photoUrl);
      }
    } catch (err) {
      // A student may not have uploaded a photo yet.
      if (!cancelled && err.response?.status !== 404) {
        console.error("Unable to load profile photo:", err);
      }
    }

    // Load existing student documents
    try {
      setDocumentsLoading(true);

      const response = await api.get(
        `/students/${studentId}/documents`
      );

      if (!cancelled) {
        setDocuments(
          Array.isArray(response.data) ? response.data : []
        );
      }
    } catch (err) {
      if (!cancelled) {
        setDocuments([]);
        setProfileError(
          err.response?.data?.detail ||
          "Unable to load student documents."
        );
      }
    } finally {
      if (!cancelled) {
        setDocumentsLoading(false);
      }
    }
  };

  loadProfileData();

  return () => {
    cancelled = true;

    if (photoUrl) {
      URL.revokeObjectURL(photoUrl);
    }
  };
}, [selectedStudent?.student_id]);


const handlePhotoUpload = async (event) => {
  const file = event.target.files?.[0];
  if (!file || !selectedStudent) return;

  const allowedTypes = ["image/jpeg", "image/png"];

  if (!allowedTypes.includes(file.type)) {
    setProfileError("Please select a JPG or PNG image.");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setProfileError("Profile photo must be smaller than 5 MB.");
    event.target.value = "";
    return;
  }

  try {
    setPhotoUploading(true);
    setProfileError("");

    const formData = new FormData();
    formData.append("file", file);

    await api.post(
      `/students/${selectedStudent.student_id}/photo`,
      formData
    );

    // Refresh the photo after upload
    const photoResponse = await api.get(
      `/students/${selectedStudent.student_id}/photo`,
      { responseType: "blob" }
    );

    const newPhotoUrl = URL.createObjectURL(photoResponse.data);

    setProfilePhotoUrl((previousUrl) => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      return newPhotoUrl;
    });

    await fetchStudents();
  } catch (err) {
    setProfileError(
      err.response?.data?.detail || "Unable to upload profile photo."
    );
  } finally {
    setPhotoUploading(false);
    event.target.value = "";
  }
};


const handleDocumentDownload = async (document) => {
  try {
    const response = await api.get(
      `/students/${selectedStudent.student_id}/documents/${document.document_id}/download`,
      { responseType: "blob" }
    );

    const fileUrl = URL.createObjectURL(response.data);
    const link = window.document.createElement("a");

    link.href = fileUrl;
    link.download = document.file_name || "student-document";
    window.document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(fileUrl);
  } catch (err) {
    setProfileError(
      err.response?.data?.detail || "Unable to download document."
    );
  }
};

const handleDocumentPreview = async (document) => {
  // Open the tab immediately so the browser does not block the popup.
  const previewWindow = window.open("", "_blank");

  if (!previewWindow) {
    setProfileError("Please allow pop-ups to preview this document.");
    return;
  }

  try {
    setProfileError("");

    const response = await api.get(
      `/students/${selectedStudent.student_id}/documents/${document.document_id}/download`,
      { responseType: "blob" }
    );

    const fileBlob = response.data;
    const fileUrl = URL.createObjectURL(fileBlob);

    previewWindow.location.href = fileUrl;

    // Release the temporary browser URL after the preview has had time to load.
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
  } catch (err) {
    previewWindow.close();

    setProfileError(
      err.response?.data?.detail || "Unable to preview this document."
    );
  }
};

  return (
    <div className="students-page">
      <div className="students-page-header">
        <div>
          <p className="students-breadcrumb">STUDENT MANAGEMENT</p>
          <h1>Students</h1>
          <p className="students-subtitle">
            View registrations and manage student admission requests.
          </p>
        </div>

        <button
          type="button"
          className="students-refresh-btn"
          onClick={fetchStudents}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {error && <div className="students-error">{error}</div>}

      {/* Summary cards */}
      <div className="students-summary">
        <div className="student-summary-card">
          <div>
            <p>Total Students</p>
            <h2>{students.length}</h2>
          </div>
          <span className="summary-icon total-icon">ST</span>
        </div>

        <div className="student-summary-card">
          <div>
            <p>Pending</p>
            <h2>{pendingCount}</h2>
          </div>
          <span className="summary-icon pending-icon">⏳</span>
        </div>

        <div className="student-summary-card">
          <div>
            <p>Approved</p>
            <h2>{approvedCount}</h2>
          </div>
          <span className="summary-icon approved-icon">✓</span>
        </div>

        <div className="student-summary-card">
          <div>
            <p>Rejected</p>
            <h2>{rejectedCount}</h2>
          </div>
          <span className="summary-icon rejected-icon">!</span>
        </div>
      </div>

      {/* Filters */}
      <div className="students-filter-panel">
        <div className="students-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search name, email or admission number..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          value={departmentFilter}
          onChange={(event) => setDepartmentFilter(event.target.value)}
        >
          <option value="All">All Departments</option>
          <option value="CSE">CSE</option>
          <option value="IT">IT</option>
          <option value="AIDS">AIDS</option>
          <option value="ECE">ECE</option>
          <option value="EEE">EEE</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {/* Student table */}
      <div className="students-table-card">
        <div className="students-table-heading">
          <div>
            <h2>Registered Students</h2>
            <p>
              Showing {filteredStudents.length} of {students.length} students
            </p>
          </div>
        </div>

        {loading ? (
          <div className="students-empty">Loading students...</div>
        ) : filteredStudents.length === 0 ? (
          <div className="students-empty">
            <div className="empty-student-icon">♙</div>
            <h3>No students found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="students-table-wrapper">
            <table className="students-table">
              <thead>
                <tr>
                  <th>Admission No.</th>
                  <th>Student</th>
                  <th>Contact</th>
                  <th>Department</th>
                  <th>Course</th>
                  <th>Registered Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {paginatedStudents.map((student) => (
                  <tr key={student.student_id}>
                    <td className="admission-number">
                      {student.admission_number || "—"}
                    </td>

                    <td>
                      <div className="student-name-cell">
                        <div className="student-avatar">
                          {student.full_name?.charAt(0)?.toUpperCase() || "S"}
                        </div>
                        <div>
                          <strong>{student.full_name}</strong>
                          <small>{student.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>{student.mobile_number || "—"}</td>
                    <td>{student.department || "—"}</td>
                    <td>{student.course_name || "—"}</td>
                    <td>{formatDate(student.registration_date)}</td>

                    <td>
                      <span
                        className={`student-status ${getStatusClass(
                          student.registration_status
                        )}`}
                      >
                        {student.registration_status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <div className="student-action-buttons">
  <button
    type="button"
    className="student-view-btn"
    onClick={() => setSelectedStudent(student)}
  >
    View
  </button>

  <button
    type="button"
    className="student-edit-btn"
    onClick={() => openEditForm(student)}
  >
    Edit
  </button>

  {student.registration_status === "Pending" && (
    <>
      <button
        type="button"
        className="student-approve-btn"
        disabled={updatingId === student.student_id}
        onClick={() => updateStudentStatus(student, "Approved")}
      >
        Approve
      </button>

      <button
        type="button"
        className="student-reject-btn"
        disabled={updatingId === student.student_id}
        onClick={() => updateStudentStatus(student, "Rejected")}
      >
        Reject
      </button>
    </>
  )}
</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="students-pagination">

  <div className="pagination-info">
    Showing{" "}
    {totalStudents === 0 ? 0 : startIndex + 1}
    {" "}to{" "}
    {Math.min(startIndex + studentsPerPage, totalStudents)}
    {" "}of {totalStudents} students
  </div>

  <div className="pagination-controls">

    <select
      value={studentsPerPage}
      onChange={(e) => {
        setStudentsPerPage(Number(e.target.value));
        setCurrentPage(1);
      }}
      className="pagination-size"
    >
      <option value={5}>5 per page</option>
      <option value={10}>10 per page</option>
      <option value={20}>20 per page</option>
      <option value={50}>50 per page</option>
    </select>

    <button
      type="button"
      className="pagination-btn"
      onClick={() => handlePageChange(currentPage - 1)}
      disabled={currentPage === 1 || totalPages === 0}
    >
      Previous
    </button>

    <span className="pagination-current">
      Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
    </span>

    <button
      type="button"
      className="pagination-btn"
      onClick={() => handlePageChange(currentPage + 1)}
      disabled={currentPage >= totalPages}
    >
      Next
    </button>

  </div>
</div>
          </div>
        )}
      </div>

      {/* Student details modal */}
      {selectedStudent && (
        <div
          className="student-modal-overlay"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="student-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="student-modal-header">
              <div>
                <p>STUDENT DETAILS</p>
                <h2>{selectedStudent.full_name}</h2>
              </div>

              <button
                type="button"
                className="student-modal-close"
                onClick={() => setSelectedStudent(null)}
              >
                ×
              </button>
            </div>

            <div className="student-profile-section">
  <div className="student-profile-photo">
    {profilePhotoUrl ? (
      <img src={profilePhotoUrl} alt="Student profile" />
    ) : (
      <span>
        {selectedStudent.full_name?.charAt(0)?.toUpperCase() || "S"}
      </span>
    )}
  </div>

  <div className="student-profile-info">
    <h3>{selectedStudent.full_name}</h3>
    <p>{selectedStudent.admission_number || "Admission number pending"}</p>

    <label className="profile-upload-btn">
      {photoUploading ? "Uploading..." : "Upload Profile Photo"}
      <input
        type="file"
        accept=".jpg,.jpeg,.png"
        onChange={handlePhotoUpload}
        disabled={photoUploading}
        hidden
      />
    </label>

    <small>JPG or PNG · Maximum 5 MB</small>
  </div>
</div>

{profileError && (
  <div className="students-error student-profile-error">
    {profileError}
  </div>
)}
            
            <div className="student-details-grid">
              <div>
                <span>Admission Number</span>
                <strong>{selectedStudent.admission_number || "—"}</strong>
              </div>
              <div>
                <span>Email</span>
                <strong>{selectedStudent.email || "—"}</strong>
              </div>
              <div>
                <span>Mobile Number</span>
                <strong>{selectedStudent.mobile_number || "—"}</strong>
              </div>
              <div>
                <span>WhatsApp Number</span>
                <strong>{selectedStudent.whatsapp_number || "—"}</strong>
              </div>
              <div>
                <span>Gender</span>
                <strong>{selectedStudent.gender || "—"}</strong>
              </div>
              <div>
                <span>Date of Birth</span>
                <strong>{formatDate(selectedStudent.date_of_birth)}</strong>
              </div>
              <div>
                <span>College</span>
                <strong>{selectedStudent.college_name || "—"}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedStudent.department || "—"}</strong>
              </div>
              <div>
                <span>Year of Study</span>
                <strong>{selectedStudent.year_of_study || "—"}</strong>
              </div>
              <div>
                <span>Course</span>
                <strong>{selectedStudent.course_name || "—"}</strong>
              </div>
              <div>
                <span>Registration Date</span>
                <strong>
                  {formatDate(selectedStudent.registration_date)}
                </strong>
              </div>
              <div>
                <span>Registration Status</span>
                <strong>{selectedStudent.registration_status || "Pending"}</strong>
              </div>
              <div className="student-detail-full">
                <span>Address</span>
                <strong>{selectedStudent.address || "—"}</strong>
              </div>
            </div>

            <div className="student-documents-section">
  <div className="student-documents-heading">
    <div>
      <h3>Student Documents</h3>
      <p>View and download the student's uploaded certificates and documents.</p>
    </div>

    <span>{documents.length} Documents</span>
  </div>

  {documentsLoading ? (
    <p className="student-documents-empty">
      Loading documents...
    </p>
  ) : documents.length === 0 ? (
    <p className="student-documents-empty">
      No documents uploaded during registration.
    </p>
  ) : (
    <div className="student-documents-list">
      {documents.map((document) => (
        <div
          className="student-document-item"
          key={document.document_id}
        >
          <div className="student-document-icon">
            {document.file_name?.toLowerCase().endsWith(".pdf")
              ? "PDF"
              : "IMG"}
          </div>

          <div className="student-document-info">
            <strong>{document.file_name}</strong>
            <span>
              {document.document_type} · {formatDate(document.uploaded_at)}
            </span>
          </div>

          <div className="student-document-actions">
  <button
    type="button"
    className="student-document-preview-btn"
    onClick={() => handleDocumentPreview(document)}
  >
    Preview
  </button>

  <button
    type="button"
    className="student-document-download-btn"
    onClick={() => handleDocumentDownload(document)}
  >
    Download
  </button>
</div>
        </div>
      ))}
    </div>
  )}
</div>

            <button
  type="button"
  className="student-edit-btn modal-edit-btn"
  onClick={() => openEditForm(selectedStudent)}
>
  Edit Student Details
</button>

            {selectedStudent.registration_status === "Pending" && (
              <div className="student-modal-actions">
                <button
                  type="button"
                  className="student-reject-btn"
                  disabled={updatingId === selectedStudent.student_id}
                  onClick={() =>
                    updateStudentStatus(selectedStudent, "Rejected")
                  }
                >
                  Reject Registration
                </button>

                <button
                  type="button"
                  className="student-approve-btn"
                  disabled={updatingId === selectedStudent.student_id}
                  onClick={() =>
                    updateStudentStatus(selectedStudent, "Approved")
                  }
                >
                  Approve Registration
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {editingStudent && (
  <div
    className="student-modal-overlay"
    onClick={() => setEditingStudent(null)}
  >
    <div
      className="student-details-modal student-edit-modal"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="student-modal-header">
        <div>
          <p>STUDENT MANAGEMENT</p>
          <h2>Edit Student Details</h2>
          <small>
            Admission No: {editingStudent.admission_number || "—"}
          </small>
        </div>

        <button
          type="button"
          className="student-modal-close"
          onClick={() => setEditingStudent(null)}
          disabled={savingEdit}
        >
          ×
        </button>
      </div>

      <form onSubmit={requestStudentUpdate}>
        <div className="student-edit-grid">
          <div className="student-edit-field">
            <label>Full Name *</label>
            <input
  type="text"
  name="full_name"
  value={editForm.full_name}
  onChange={handleEditChange}
  pattern="[\p{L}][\p{L} .'-]*"
  title="Enter a name using letters, spaces, hyphens, apostrophes or periods. Numbers are not allowed."
  required
/>
          </div>

          <div className="student-edit-field">
            <label>Email Address *</label>
            <input
              type="email"
              name="email"
              value={editForm.email}
              onChange={handleEditChange}
              required
            />
          </div>

          <div className="student-edit-field">
            <label>Mobile Number *</label>
            <input
              name="mobile_number"
              value={editForm.mobile_number}
              onChange={(event) =>
                setEditForm((previous) => ({
                  ...previous,
                  mobile_number: event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 10),
                }))
              }
              maxLength="10"
              required
            />
          </div>

          <div className="student-edit-field">
            <label>WhatsApp Number</label>
            <input
              name="whatsapp_number"
              value={editForm.whatsapp_number}
              onChange={(event) =>
                setEditForm((previous) => ({
                  ...previous,
                  whatsapp_number: event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 10),
                }))
              }
              maxLength="10"
            />
          </div>

          <div className="student-edit-field">
            <label>Gender</label>
            <select
              name="gender"
              value={editForm.gender}
              onChange={handleEditChange}
            >
              <option value="">Select gender</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="student-edit-field">
            <label>Date of Birth</label>
            <input
              type="date"
              name="date_of_birth"
              value={editForm.date_of_birth}
              onChange={handleEditChange}
            />
          </div>

          <div className="student-edit-field">
            <label>College / Institution</label>
            <input
              name="college_name"
              value={editForm.college_name}
              onChange={handleEditChange}
            />
          </div>

          <div className="student-edit-field">
            <label>Department</label>
            <select
              name="department"
              value={editForm.department}
              onChange={handleEditChange}
            >
              <option value="">Select department</option>
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="AIDS">AI & DS</option>
              <option value="ECE">ECE</option>
              <option value="EEE">EEE</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="student-edit-field">
            <label>Year of Study</label>
            <select
              name="year_of_study"
              value={editForm.year_of_study}
              onChange={handleEditChange}
            >
              <option value="">Select year</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="Passed Out">Passed Out</option>
            </select>
          </div>

          <div className="student-edit-field">
            <label>Course</label>
            <select
              name="course_name"
              value={editForm.course_name}
              onChange={handleEditChange}
            >
              <option value="">Select course</option>
              <option value="Full Stack Development">
                Full Stack Development
              </option>
              <option value="Python Programming">
                Python Programming
              </option>
              <option value="GenAI & LLM">GenAI & LLM</option>
              <option value="AI Agent Development">
                AI Agent Development
              </option>
              <option value="Machine Learning">
                Machine Learning
              </option>
              <option value="Computer Vision & OCR">
                Computer Vision & OCR
              </option>
              <option value="React Development">
                React Development
              </option>
              <option value="PHP & MySQL">PHP & MySQL</option>
            </select>
          </div>

          <div className="student-edit-field student-edit-full">
            <label>Address</label>
            <textarea
              name="address"
              value={editForm.address}
              onChange={handleEditChange}
              rows="3"
            />
          </div>
        </div>

        <div className="student-edit-actions">
          <button
            type="button"
            className="registration-cancel-btn"
            onClick={() => setEditingStudent(null)}
            disabled={savingEdit}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="student-save-btn"
            disabled={savingEdit}
          >
            {savingEdit ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

{dialog.open && (
  <div className="learnhub-dialog-overlay">
    <div className="learnhub-dialog">
      <div
        className={`learnhub-dialog-icon ${dialog.type}`}
      >
        {dialog.type === "confirm" && "?"}
        {dialog.type === "success" && "✓"}
        {dialog.type === "error" && "!"}
      </div>

      <h2>{dialog.title}</h2>
      <p>{dialog.message}</p>

      <div className="learnhub-dialog-actions">
        {dialog.type === "confirm" ? (
          <>
            <button
              type="button"
              className="dialog-cancel-btn"
              onClick={() => {
                closeDialog();
                setPendingEdit(null);
                setPendingStatusAction(null);
              }}
              disabled={savingEdit}
            >
              Cancel
            </button>

            <button
              type="button"
              className="dialog-confirm-btn"
              onClick={
                pendingStatusAction
                  ? confirmStudentStatusUpdate
                  : confirmStudentUpdate
              }
              disabled={savingEdit}
            >
              {savingEdit ? "Updating..." : "Yes, Update"}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="dialog-confirm-btn"
            onClick={closeDialog}
          >
            OK
          </button>
        )}
      </div>
    </div>
  </div>
)}

    </div>
  );
}

export default Students;