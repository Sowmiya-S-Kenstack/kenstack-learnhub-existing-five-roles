
import { useEffect, useState } from "react";
import {
  User,
  Mail,
  Phone,
  CalendarDays,
  GraduationCap,
  BookOpen,
  MapPin,
  FileText,
  Camera,
  Download,
  Eye,
  RefreshCw
} from "lucide-react";

import api from "../services/api";
import "./MyProfile.css";

function MyProfile() {
  const [student, setStudent] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [photoUrl, setPhotoUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [error, setError] = useState("");
  const [documentError, setDocumentError] = useState("");

const [editOpen, setEditOpen] = useState(false);
const [savingProfile, setSavingProfile] = useState(false);
const [editError, setEditError] = useState("");

const [editForm, setEditForm] = useState({
  full_name: "",
  mobile_number: "",
  whatsapp_number: "",
  gender: "",
  date_of_birth: "",
  college_name: "",
  department: "",
  year_of_study: "",
  address: ""
});


  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  };

  const getStatusClass = (status) => {
    if (status === "Approved") return "my-profile-status approved";
    if (status === "Rejected") return "my-profile-status rejected";
    return "my-profile-status pending";
  };

  const loadDocuments = async (studentId) => {
    try {
      setDocumentsLoading(true);
      setDocumentError("");

      const response = await api.get(
        `/students/${studentId}/documents`
      );

      setDocuments(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      console.error("Unable to load student documents:", err);

      setDocuments([]);
      setDocumentError(
        err.response?.data?.detail ||
          "Unable to load your documents."
      );
    } finally {
      setDocumentsLoading(false);
    }
  };

  const loadProfile = async () => {
    let newPhotoUrl = "";

    try {
      setLoading(true);
      setError("");

      const response = await api.get("/students/my-profile");
      const profile = response.data;

      setStudent(profile);

      if (!profile?.student_id) {
        setError(
          "Your student profile is not linked to your account. Please contact the Training Coordinator."
        );
        setDocuments([]);
        return;
      }

      // Load the student's own profile photo.
      try {
        const photoResponse = await api.get(
          `/students/${profile.student_id}/photo`,
          { responseType: "blob" }
        );

        newPhotoUrl = URL.createObjectURL(photoResponse.data);
        setPhotoUrl(newPhotoUrl);
      } catch (photoError) {
        if (photoError.response?.status !== 404) {
          console.error("Unable to load profile photo:", photoError);
        }
        setPhotoUrl("");
      }

      await loadDocuments(profile.student_id);
    } catch (err) {
      console.error("Unable to load student profile:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load your profile. Please try again."
      );
      setStudent(null);
      setDocuments([]);
      setPhotoUrl("");
    } finally {
      setLoading(false);
    }

    return newPhotoUrl;
  };

  useEffect(() => {
    let cancelled = false;
    let currentPhotoUrl = "";

    const fetchProfile = async () => {
      const url = await loadProfile();

      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }

      currentPhotoUrl = url || "";
    };

    fetchProfile();

    return () => {
      cancelled = true;
      if (currentPhotoUrl) {
        URL.revokeObjectURL(currentPhotoUrl);
      }
    };
  }, []);

  
const openEditProfile = () => {
  setEditError("");

  setEditForm({
    full_name: student.full_name || "",
    mobile_number: student.mobile_number || "",
    whatsapp_number: student.whatsapp_number || "",
    gender: student.gender || "",
    date_of_birth: student.date_of_birth
      ? String(student.date_of_birth).slice(0, 10)
      : "",
    college_name: student.college_name || "",
    department: student.department || "",
    year_of_study: student.year_of_study || "",
    address: student.address || ""
  });

  setEditOpen(true);
};

const handleEditChange = (event) => {
  const { name, value } = event.target;

  setEditForm((previous) => ({
    ...previous,
    [name]: value
  }));
};

const handleProfileUpdate = async (event) => {
  event.preventDefault();
  setEditError("");

  const namePattern = /^[\p{L}][\p{L} .'-]*$/u;

  if (!namePattern.test(editForm.full_name.trim())) {
    setEditError("Enter a valid full name. Numbers are not allowed.");
    return;
  }

  if (!/^\d{10}$/.test(editForm.mobile_number.trim())) {
    setEditError("Mobile number must contain exactly 10 digits.");
    return;
  }

  if (
    editForm.whatsapp_number.trim() &&
    !/^\d{10}$/.test(editForm.whatsapp_number.trim())
  ) {
    setEditError("WhatsApp number must contain exactly 10 digits.");
    return;
  }

  if (!editForm.date_of_birth) {
    setEditError("Please select your date of birth.");
    return;
  }

  if (new Date(editForm.date_of_birth) >= new Date()) {
    setEditError("Date of birth must be in the past.");
    return;
  }

  try {
    setSavingProfile(true);

    const payload = {
      ...editForm,
      full_name: editForm.full_name.trim(),
      mobile_number: editForm.mobile_number.trim(),
      whatsapp_number: editForm.whatsapp_number.trim() || null,
      college_name: editForm.college_name.trim(),
      department: editForm.department.trim(),
      year_of_study: editForm.year_of_study.trim(),
      address: editForm.address.trim()
    };

    const response = await api.patch(
      "/students/my-profile",
      payload
    );

    setStudent(response.data);
    setEditOpen(false);
    setEditError("");
    setError("");
  } catch (err) {
    setEditError(
      err.response?.data?.detail ||
      "Unable to update your profile. Please try again."
    );
  } finally {
    setSavingProfile(false);
  }
};


  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file || !student?.student_id) return;

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG or PNG image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photo must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    try {
      setPhotoUploading(true);
      setError("");

      const formData = new FormData();
      formData.append("file", file);

      await api.post(
        `/students/${student.student_id}/photo`,
        formData
      );

      const response = await api.get(
        `/students/${student.student_id}/photo`,
        { responseType: "blob" }
      );

      const newUrl = URL.createObjectURL(response.data);

      setPhotoUrl((previousUrl) => {
        if (previousUrl) URL.revokeObjectURL(previousUrl);
        return newUrl;
      });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to upload your profile photo."
      );
    } finally {
      setPhotoUploading(false);
      event.target.value = "";
    }
  };

  const getDocumentBlob = async (document) => {
    const response = await api.get(
      `/students/${student.student_id}/documents/${document.document_id}/download`,
      { responseType: "blob" }
    );

    return response.data;
  };

  const handleDocumentPreview = async (document) => {
    const previewWindow = window.open("", "_blank");

    if (!previewWindow) {
      setDocumentError(
        "Please allow pop-ups to preview your document."
      );
      return;
    }

    try {
      setDocumentError("");

      const blob = await getDocumentBlob(document);
      const fileUrl = URL.createObjectURL(blob);

      previewWindow.location.href = fileUrl;

      window.setTimeout(() => {
        URL.revokeObjectURL(fileUrl);
      }, 60000);
    } catch (err) {
      previewWindow.close();

      setDocumentError(
        err.response?.data?.detail ||
          "Unable to preview this document."
      );
    }
  };

  const handleDocumentDownload = async (document) => {
    try {
      setDocumentError("");

      const blob = await getDocumentBlob(document);
      const fileUrl = URL.createObjectURL(blob);
      const link = window.document.createElement("a");

      link.href = fileUrl;
      link.download = document.file_name || "student-document";

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
    } catch (err) {
      setDocumentError(
        err.response?.data?.detail ||
          "Unable to download this document."
      );
    }
  };

  if (loading) {
    return (
      <div className="my-profile-page">
        <div className="my-profile-loading">
          <RefreshCw size={24} className="my-profile-spinner" />
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (error && !student) {
    return (
      <div className="my-profile-page">
        <div className="my-profile-header">
          <div>
            <span className="my-profile-breadcrumb">
              STUDENT / MY PROFILE
            </span>
            <h1>My Profile</h1>
          </div>
        </div>

        <div className="my-profile-error">
          <p>{error}</p>
          <button type="button" onClick={loadProfile}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!student) return null;

  return (
    <div className="my-profile-page">
      <div className="my-profile-header">
        <div>
          <span className="my-profile-breadcrumb">
            STUDENT / MY PROFILE
          </span>
          <h1>My Profile</h1>
          <p>View your personal information and uploaded documents.</p>
        </div>

        <button
          type="button"
          className="my-profile-refresh"
          onClick={loadProfile}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="my-profile-inline-error">{error}</div>
      )}

      <section className="my-profile-hero">
        
        <div className="my-profile-avatar">
          {photoUrl ? (
            <img src={photoUrl} alt="Your profile" />
          ) : (
            <span>
              {student.full_name?.charAt(0)?.toUpperCase() || "S"}
            </span>
          )}
        </div>

        <div className="my-profile-hero-info">
          <span className="my-profile-label">STUDENT PROFILE</span>
          <h2>{student.full_name}</h2>
          <p>{student.admission_number || "Admission number unavailable"}</p>
          <span className={getStatusClass(student.registration_status)}>
            {student.registration_status || "Pending"}
          </span>
        </div>

        <button
  type="button"
  className="my-profile-edit-btn"
  onClick={openEditProfile}
>
  <User size={17} />
  Edit Profile
</button>

        <label className="my-profile-photo-btn">
          <Camera size={17} />
          {photoUploading ? "Uploading..." : "Update Photo"}
          <input
            type="file"
            accept=".jpg,.jpeg,.png"
            onChange={handlePhotoUpload}
            disabled={photoUploading}
            hidden
          />
        </label>
      </section>

      <div className="my-profile-content-grid">
        <section className="my-profile-card">
          <div className="my-profile-section-heading">
            <div className="my-profile-heading-icon">
              <User size={19} />
            </div>
            <div>
              <h3>Personal Information</h3>
              <p>Your registered personal details</p>
            </div>
          </div>

          <div className="my-profile-details-grid">
            <ProfileField icon={User} label="Full Name" value={student.full_name} />
            <ProfileField icon={Mail} label="Email Address" value={student.email} />
            <ProfileField icon={Phone} label="Mobile Number" value={student.mobile_number} />
            <ProfileField icon={Phone} label="WhatsApp Number" value={student.whatsapp_number} />
            <ProfileField icon={User} label="Gender" value={student.gender} />
            <ProfileField icon={CalendarDays} label="Date of Birth" value={formatDate(student.date_of_birth)} />
          </div>
        </section>

        <section className="my-profile-card">
          <div className="my-profile-section-heading">
            <div className="my-profile-heading-icon">
              <GraduationCap size={20} />
            </div>
            <div>
              <h3>Education Details</h3>
              <p>Your academic information</p>
            </div>
          </div>

          <div className="my-profile-details-grid">
            <ProfileField icon={GraduationCap} label="College / Institution" value={student.college_name} />
            <ProfileField icon={BookOpen} label="Department" value={student.department} />
            <ProfileField icon={BookOpen} label="Year of Study" value={student.year_of_study} />
            <ProfileField icon={MapPin} label="Address" value={student.address} full />
          </div>
        </section>

        <section className="my-profile-card my-profile-enrolled-card">
  <div className="my-profile-section-heading">
    <div className="my-profile-heading-icon">
      <GraduationCap size={20} />
    </div>

    <div>
      <h3>My Enrolled Courses</h3>
      <p>Courses approved by the training administration</p>
    </div>

    <span className="my-profile-document-count">
      {(student.enrolled_courses || []).length} Courses
    </span>
  </div>

  {!student.enrolled_courses ||
  student.enrolled_courses.length === 0 ? (
    <p className="my-profile-empty">
      You have no approved course enrolments yet.
      Explore Available Courses to enrol in a course.
    </p>
  ) : (
    <div className="my-profile-enrolled-list">
      {student.enrolled_courses.map((course) => (
        <div
          className="my-profile-enrolled-item"
          key={course.enrollment_id}
        >
          <div className="my-profile-enrolled-top">
            <div className="my-profile-enrolled-icon">
              <BookOpen size={21} />
            </div>

            <div className="my-profile-enrolled-title">
              <h4>{course.course_name}</h4>
              <span>{course.course_category}</span>
            </div>

            <span className="my-profile-status approved">
              {course.enrollment_status}
            </span>
          </div>

          <div className="my-profile-enrolled-details">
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
              <strong>
                ₹{Number(course.course_fee || 0).toLocaleString("en-IN")}
              </strong>
            </div>

            <div>
              <span>Enrolment Date</span>
              <strong>{formatDate(course.enrollment_date)}</strong>
            </div>
          </div>
        </div>
      ))}
    </div>
  )}
</section>

        <section className="my-profile-card my-profile-documents-card">
          <div className="my-profile-section-heading">
            <div className="my-profile-heading-icon">
              <FileText size={20} />
            </div>
            <div>
              <h3>My Documents</h3>
              <p>Your uploaded certificates and documents</p>
            </div>
            <span className="my-profile-document-count">
              {documents.length} Documents
            </span>
          </div>

          {documentError && (
            <div className="my-profile-inline-error">
              {documentError}
            </div>
          )}

          {documentsLoading ? (
            <p className="my-profile-empty">Loading your documents...</p>
          ) : documents.length === 0 ? (
            <p className="my-profile-empty">
              No documents have been uploaded to your profile yet.
            </p>
          ) : (
            <div className="my-profile-document-list">
              {documents.map((document) => (
                <div
                  className="my-profile-document"
                  key={document.document_id}
                >
                  <div className="my-profile-document-icon">
                    <FileText size={21} />
                  </div>

                  <div className="my-profile-document-info">
                    <strong>{document.file_name}</strong>
                    <span>
                      {document.document_type} · {formatDate(document.uploaded_at)}
                    </span>
                  </div>

                  <div className="my-profile-document-actions">
                    <button
                      type="button"
                      onClick={() => handleDocumentPreview(document)}
                      title="Preview document"
                    >
                      <Eye size={16} />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDocumentDownload(document)}
                      title="Download document"
                    >
                      <Download size={16} />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>


{editOpen && (
  <div className="my-profile-modal-overlay">
    <div className="my-profile-edit-modal">
      <div className="my-profile-modal-header">
        <div>
          <h2>Edit My Profile</h2>
          <p>Update your personal and education information.</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditOpen(false);
            setEditError("");
          }}
          className="my-profile-modal-close"
          disabled={savingProfile}
        >
          ×
        </button>
      </div>

      <form onSubmit={handleProfileUpdate}>
        {editError && (
          <div className="my-profile-inline-error">
            {editError}
          </div>
        )}

        <div className="my-profile-edit-grid">
          <label>
            Full Name *
            <input
              type="text"
              name="full_name"
              value={editForm.full_name}
              onChange={handleEditChange}
              required
            />
          </label>

          <label>
            Mobile Number *
            <input
              type="tel"
              name="mobile_number"
              value={editForm.mobile_number}
              onChange={handleEditChange}
              maxLength={10}
              required
            />
          </label>

          <label>
            WhatsApp Number
            <input
              type="tel"
              name="whatsapp_number"
              value={editForm.whatsapp_number}
              onChange={handleEditChange}
              maxLength={10}
            />
          </label>

          <label>
            Gender *
            <select
              name="gender"
              value={editForm.gender}
              onChange={handleEditChange}
              required
            >
              <option value="">Select Gender</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label>
            Date of Birth *
            <input
              type="date"
              name="date_of_birth"
              value={editForm.date_of_birth}
              onChange={handleEditChange}
              max={new Date().toISOString().split("T")[0]}
              required
            />
          </label>

          <label>
            College / Institution *
            <input
              type="text"
              name="college_name"
              value={editForm.college_name}
              onChange={handleEditChange}
              required
            />
          </label>

          <label>
            Department *
            <select
              name="department"
              value={editForm.department}
              onChange={handleEditChange}
              required
            >
              <option value="">Select Department</option>
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="AIDS">AIDS</option>
              <option value="ECE">ECE</option>
              <option value="EEE">EEE</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label>
            Year of Study *
            <select
              name="year_of_study"
              value={editForm.year_of_study}
              onChange={handleEditChange}
              required
            >
              <option value="">Select Year</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="Completed">Completed</option>
            </select>
          </label>

          <label className="my-profile-edit-full">
            Address *
            <textarea
              name="address"
              value={editForm.address}
              onChange={handleEditChange}
              rows={3}
              required
            />
          </label>
        </div>

        <div className="my-profile-modal-actions">
          <button
            type="button"
            className="my-profile-cancel-btn"
            onClick={() => {
              setEditOpen(false);
              setEditError("");
            }}
            disabled={savingProfile}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="my-profile-save-btn"
            disabled={savingProfile}
          >
            {savingProfile ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}


      <p className="my-profile-note">
        To correct your registered personal or education details, please contact the Training Coordinator.
      </p>
    </div>
  );
}

function ProfileField({ icon: Icon, label, value, full = false }) {
  return (
    <div className={`my-profile-field ${full ? "full-width" : ""}`}>
      <div className="my-profile-field-label">
        <Icon size={15} />
        <span>{label}</span>
      </div>
      <strong>{value || "—"}</strong>
    </div>
  );
}

export default MyProfile;
