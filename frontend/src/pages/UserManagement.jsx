
import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Users,
  Pencil,
  Power,
  X,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../services/api";

const initialForm = {
  full_name: "",
  email: "",
  mobile_number: "",
  password: "",
  role_name: "ADMIN",
};

const staffRoles = [
  { value: "ADMIN", label: "Admin" },
  { value: "TRAINING_COORDINATOR", label: "Training Coordinator" },
  { value: "TECHNICAL_TRAINER", label: "Technical Trainer" },
];

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialForm);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get("/users/");
      setUsers(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error(
        error.response?.data?.detail || "Unable to load users"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const openCreateForm = () => {
    setEditingUser(null);
    setForm(initialForm);
    setShowForm(true);
  };

  const openEditForm = (user) => {
    setEditingUser(user);
    setForm({
      full_name: user.full_name || "",
      email: user.email || "",
      mobile_number: user.mobile_number || "",
      password: "",
      role_name: user.role?.role_name || "ADMIN",
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!/^\d{10}$/.test(form.mobile_number)) {
      toast.error("Enter a valid 10-digit mobile number");
      return;
    }

    if (!editingUser && form.password.length < 8) {
      toast.error("Password must contain at least 8 characters");
      return;
    }

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      mobile_number: form.mobile_number.trim(),
      role_name: form.role_name,
    };

    if (!editingUser) {
      payload.password = form.password;
    }

    try {
      setSaving(true);

      if (editingUser) {
        await api.put(`/users/${editingUser.user_id}`, payload);
        toast.success("User updated successfully");
      } else {
        await api.post("/users/", payload);
        toast.success("Staff account created successfully");
      }

      setShowForm(false);
      setForm(initialForm);
      setEditingUser(null);
      await loadUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.detail || "Unable to save user"
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user) => {
    const action = user.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this account?`)) {
      return;
    }

    try {
      await api.patch(`/users/${user.user_id}/status`, {
        is_active: !user.is_active,
      });

      toast.success(`Account ${action}d successfully`);
      await loadUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.detail || "Unable to update account status"
      );
    }
  };

  const filteredUsers = users.filter((user) => {
    const searchValue = search.toLowerCase();

    return (
      user.full_name?.toLowerCase().includes(searchValue) ||
      user.email?.toLowerCase().includes(searchValue) ||
      user.role?.role_name?.toLowerCase().includes(searchValue)
    );
  });

  return (
    <div className="user-management">
      <div className="page-heading">
        <div>
          <h1>User Management</h1>
          <p>Manage staff accounts and their access permissions.</p>
        </div>

        <button className="primary-btn" onClick={openCreateForm}>
          <Plus size={18} />
          Add Staff
        </button>
      </div>

      <div className="user-summary">
        <div className="summary-icon">
          <Users size={25} />
        </div>
        <div>
          <span>Total Staff Accounts</span>
          <h2>{users.length}</h2>
        </div>
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <h3>Staff Accounts</h3>

          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search name, email or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            className="refresh-btn"
            onClick={loadUsers}
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {loading ? (
          <p className="table-message">Loading staff accounts...</p>
        ) : (
          <div className="table-responsive">
            <table className="learnhub-table">
              <thead>
                <tr>
                  <th>Staff Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="table-message">
                      No staff accounts found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.user_id}>
                      <td>{user.full_name}</td>
                      <td>{user.email}</td>
                      <td>{user.mobile_number || "—"}</td>
                      <td>
                        {user.role?.role_name?.replaceAll("_", " ") || "—"}
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            user.is_active ? "active" : "inactive"
                          }`}
                        >
                          {user.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="icon-btn edit"
                            onClick={() => openEditForm(user)}
                            title="Edit"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            className="icon-btn status"
                            onClick={() => toggleStatus(user)}
                            title={user.is_active ? "Deactivate" : "Activate"}
                          >
                            <Power size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="user-modal">
            <div className="modal-heading">
              <div>
                <h2>{editingUser ? "Edit Staff" : "Create Staff Account"}</h2>
                <p>Enter the staff account details below.</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setShowForm(false)}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Full Name</label>
              <input
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter email address"
                required
                disabled={!!editingUser}
              />

              <label>Mobile Number</label>
              <input
                name="mobile_number"
                value={form.mobile_number}
                onChange={handleChange}
                placeholder="10-digit mobile number"
                maxLength={10}
                required
              />

              <label>Staff Role</label>
              <select
                name="role_name"
                value={form.role_name}
                onChange={handleChange}
                required
              >
                {staffRoles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>

              {!editingUser && (
                <>
                  <label>Password</label>
                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    required
                  />
                </>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingUser
                    ? "Update User"
                    : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserManagement;
