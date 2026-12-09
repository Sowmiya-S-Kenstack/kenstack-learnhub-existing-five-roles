import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./StudentRegistration.css";

const initialForm = {
  full_name: "",
  email: "",
  mobile_number: "",
  password: "",
  confirm_password: "",
  gender: "",
  date_of_birth: "",
  whatsapp_number: "",
  college_name: "",
  department: "",
  year_of_study: "",
  address: "",
  course_name: "",
};

function StudentRegistration() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [documentType, setDocumentType] = useState("ID Proof");
  const [documentFiles, setDocumentFiles] = useState([]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    if (form.mobile_number.length !== 10) {
      setMessage({
        type: "error",
        text: "Mobile number must contain exactly 10 digits.",
      });
      return;
    }

    if (
      form.whatsapp_number &&
      form.whatsapp_number.length !== 10
    ) {
      setMessage({
        type: "error",
        text: "WhatsApp number must contain exactly 10 digits.",
      });
      return;
    }

    if (form.password.length < 8) {
      setMessage({
        type: "error",
        text: "Password must contain at least 8 characters.",
      });
      return;
    }

    if (form.password !== form.confirm_password) {
      setMessage({
        type: "error",
        text: "Password and confirm password do not match.",
      });
      return;
    }

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      mobile_number: form.mobile_number,
      password: form.password,
      gender: form.gender,
      date_of_birth: form.date_of_birth || null,
      whatsapp_number: form.whatsapp_number || null,
      college_name: form.college_name.trim(),
      department: form.department,
      year_of_study: form.year_of_study,
      address: form.address.trim(),
      course_name: form.course_name,
    };

    if (documentFiles.length > 0) {
  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
  ];

  for (const file of documentFiles) {
    if (!allowedTypes.includes(file.type)) {
      setMessage({
        type: "error",
        text: "Only PDF, JPG and PNG documents are allowed.",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage({
        type: "error",
        text: `${file.name} exceeds the 10 MB file size limit.`,
      });
      return;
    }
  }
}
    
    try {
  setLoading(true);

  // PART 1: Register the student
  let response;

  try {
    response = await api.post("/students/register", payload);
  } catch (error) {
    const errorDetail = error.response?.data?.detail;

    setMessage({
      type: "error",
      text:
        typeof errorDetail === "string"
          ? errorDetail
          : "Unable to register student. Please check the details and try again.",
    });

    return;
  }

  const admissionNumber =
    response.data?.admission_number || "Not available";

  const studentId = response.data?.student_id;

  // PART 2: Upload documents separately
  if (documentFiles.length > 0 && studentId) {
    const failedUploads = [];

    for (const file of documentFiles) {
      try {
        const formData = new FormData();

        formData.append("file", file);
        formData.append("document_type", documentType);

        await api.post(
          `/students/${studentId}/documents`,
          formData
        );
      } catch (uploadError) {
        console.error(
          `Document upload failed: ${file.name}`,
          uploadError.response?.data || uploadError
        );

        failedUploads.push(file.name);
      }
    }

    if (failedUploads.length > 0) {
      setMessage({
        type: "error",
        text: `Student registered successfully! Admission Number: ${admissionNumber}. However, these documents could not be uploaded: ${failedUploads.join(", ")}. Please check the upload settings and try again.`,
      });
    } else {
      setMessage({
        type: "success",
        text: `Student registered successfully! Admission Number: ${admissionNumber}. All documents uploaded successfully. Registration status: Pending.`,
      });
    }
  } else if (documentFiles.length > 0 && !studentId) {
    setMessage({
      type: "error",
      text: `Student registered successfully! Admission Number: ${admissionNumber}. The backend did not return a student ID, so documents could not be uploaded.`,
    });
  } else {
    setMessage({
      type: "success",
      text: `Student registered successfully! Admission Number: ${admissionNumber}. Registration status: Pending.`,
    });
  }

  // Reset the form after successful registration
  setForm(initialForm);
  setDocumentFiles([]);
  setDocumentType("ID Proof");

} finally {
  setLoading(false);
}
  };

  return (
    <div className="student-registration-page">
      <div className="registration-heading">
        <div>
          <p className="registration-breadcrumb">STUDENT MANAGEMENT</p>
          <h1>Student Registration</h1>
          <p className="registration-subtitle">
            Register a new student and create their LearnHub account.
          </p>
        </div>

        <button
          type="button"
          className="registration-back-btn"
          onClick={() => navigate(-1)}
        >
          Back
        </button>
      </div>

      {message.text && (
        <div className={`registration-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <form className="registration-form" onSubmit={handleSubmit}>
        {/* Personal Details */}
        <section className="registration-section">
          <div className="section-heading">
            <span className="section-number">01</span>
            <div>
              <h2>Personal Information</h2>
              <p>Enter the student's basic details.</p>
            </div>
          </div>

          <div className="registration-grid">
            <div className="form-field">
              <label>Full Name *</label>
              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="form-field">
              <label>Email Address *</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="example@email.com"
                required
              />
            </div>

            <div className="form-field">
              <label>Mobile Number *</label>
              <input
                type="tel"
                name="mobile_number"
                value={form.mobile_number}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    mobile_number: event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10),
                  }))
                }
                placeholder="10-digit mobile number"
                maxLength="10"
                required
              />
            </div>

            <div className="form-field">
              <label>WhatsApp Number</label>
              <input
                type="tel"
                name="whatsapp_number"
                value={form.whatsapp_number}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    whatsapp_number: event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10),
                  }))
                }
                placeholder="10-digit WhatsApp number"
                maxLength="10"
              />
            </div>

            <div className="form-field">
              <label>Gender *</label>
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
                required
              >
                <option value="">Select gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-field">
              <label>Date of Birth *</label>
<input
  type="date"
  name="date_of_birth"
  value={form.date_of_birth}
  onChange={handleChange}
  max={new Date().toISOString().split("T")[0]}
  required
/>
            </div>

            <div className="form-field full-width">
              <label>Address</label>
              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter residential address"
                rows="3"
              />
            </div>
          </div>
        </section>

        {/* Education Details */}
        <section className="registration-section">
          <div className="section-heading">
            <span className="section-number">02</span>
            <div>
              <h2>Education Information</h2>
              <p>Enter the student's academic background.</p>
            </div>
          </div>

          <div className="registration-grid">
            <div className="form-field">
              <label>College / Institution *</label>
              <input
                type="text"
                name="college_name"
                value={form.college_name}
                onChange={handleChange}
                placeholder="Enter college name"
                required
              />
            </div>

            <div className="form-field">
              <label>Department *</label>
              <select
                name="department"
                value={form.department}
                onChange={handleChange}
                required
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

            <div className="form-field">
              <label>Year of Study *</label>
              <select
                name="year_of_study"
                value={form.year_of_study}
                onChange={handleChange}
                required
              >
                <option value="">Select year</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Passed Out">Passed Out</option>
              </select>
            </div>
          </div>
        </section>

        {/* Course Details */}
        <section className="registration-section">
          <div className="section-heading">
            <span className="section-number">03</span>
            <div>
              <h2>Course Information</h2>
              <p>Select the training programme for the student.</p>
            </div>
          </div>

          <div className="registration-grid">
            <div className="form-field">
              <label>Course *</label>
              <select
                name="course_name"
                value={form.course_name}
                onChange={handleChange}
                required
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
          </div>
        </section>


        {/* Student Documents */}
<section className="registration-section">
  <div className="section-heading">
    <span className="section-number">04</span>
    <div>
      <h2>Student Documents</h2>
      <p>Upload the student's certificates and supporting documents.</p>
    </div>
  </div>

  <div className="registration-grid">
    <div className="form-field">
      <label>Document Type *</label>
      <select
        value={documentType}
        onChange={(event) => setDocumentType(event.target.value)}
      >
        <option value="ID Proof">ID Proof</option>
        <option value="10th Certificate">10th Certificate</option>
        <option value="12th Certificate">12th Certificate</option>
        <option value="Degree Certificate">Degree Certificate</option>
        <option value="Resume">Resume</option>
        <option value="Other">Other</option>
      </select>
    </div>

    <div className="form-field">
      <label>Upload Documents</label>
      <input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        multiple
        onChange={(event) =>
          setDocumentFiles(Array.from(event.target.files || []))
        }
      />
      <small>PDF, JPG or PNG · Maximum 10 MB per file</small>
    </div>
  </div>

  {documentFiles.length > 0 && (
    <div className="registration-selected-files">
      <strong>Selected Documents</strong>

      {documentFiles.map((file, index) => (
        <p key={`${file.name}-${index}`}>
          {file.name}
        </p>
      ))}
    </div>
  )}
</section>

        {/* Account Details */}
        <section className="registration-section">
          <div className="section-heading">
            <span className="section-number">05</span>
            <div>
              <h2>Login Credentials</h2>
              <p>Create the student's LearnHub login password.</p>
            </div>
          </div>

          <div className="registration-grid">
            <div className="form-field">
              <label>Password *</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                minLength="8"
                required
              />
            </div>

            <div className="form-field">
              <label>Confirm Password *</label>
              <input
                type="password"
                name="confirm_password"
                value={form.confirm_password}
                onChange={handleChange}
                placeholder="Re-enter password"
                minLength="8"
                required
              />
            </div>
          </div>

          <p className="registration-note">
            New registrations will be submitted with Pending status until
            they are reviewed and approved.
          </p>
        </section>

        <div className="registration-actions">
          <button
            type="button"
            className="registration-cancel-btn"
            onClick={() => setForm(initialForm)}
            disabled={loading}
          >
            Clear Form
          </button>

          <button
            type="submit"
            className="registration-submit-btn"
            disabled={loading}
          >
            {loading ? "Registering..." : "Register Student"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default StudentRegistration;