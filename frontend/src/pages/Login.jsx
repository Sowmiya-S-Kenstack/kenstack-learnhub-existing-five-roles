
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { toast } from "react-toastify";
import api from "../services/api";
import { saveAuth, getDashboardPath } from "../utils/auth";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter email and password");
      return;
    }

    try {
      setLoading(true);

      // Step 1: Authenticate user
      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password: password,
      });

      const token = response.data.access_token;

      // Step 2: Temporarily save token for profile request
      sessionStorage.setItem("access_token", token);

      // Step 3: Fetch logged-in user profile
      const profileResponse = await api.get("/auth/me");

      const user = profileResponse.data;

      // Step 4: Save authentication details
      saveAuth(token, user);

      // Step 5: Redirect according to role
      const dashboard = getDashboardPath(user.role.role_name);

      if (dashboard === "/login") {
        sessionStorage.clear();
        toast.error("Your account role is not recognized");
        return;
      }

      toast.success(`Welcome, ${user.full_name}!`);

      navigate(dashboard, { replace: true });

    } catch (error) {
      sessionStorage.removeItem("access_token");

      const message =
        error.response?.data?.detail ||
        "Unable to login. Please try again.";

      toast.error(message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="login-left">

        <div className="login-brand">
          <div className="brand-icon">
            <GraduationCap size={32} />
          </div>

          <div>
            <h2>KENSTACK</h2>
            <span>LEARNHUB</span>
          </div>
        </div>

        <div className="login-intro">
          <span className="intro-tag">LEARN. BUILD. GROW.</span>

          <h1>
            Your Learning Journey
            <span> Starts Here.</span>
          </h1>

          <p>
            One platform to manage training,
            students, courses and learning progress.
          </p>

          <div className="login-decoration">
            <GraduationCap size={110} strokeWidth={1} />
          </div>
        </div>

        <p className="left-footer">
          © 2026 Kenstack Technologies
        </p>

      </div>

      <div className="login-right">

        <form className="login-form" onSubmit={handleLogin}>

          <div className="mobile-logo">
            <GraduationCap size={36} color="#E75480" />
            <h2>KENSTACK LEARNHUB</h2>
          </div>

          <span className="form-tag">WELCOME BACK</span>

          <h1>Sign in to your account</h1>

          <p className="form-description">
            Enter your credentials to access your portal.
          </p>

          <label>Email Address</label>

          <div className="login-input">
            <Mail size={19} />

            <input
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <label>Password</label>

          <div className="login-input">
            <Lock size={19} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <div className="login-options">
            <span>Secure Login</span>
            <span className="secure-text">
              <Lock size={13} /> Protected Access
            </span>
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <div className="login-bottom">
            <p>
              Training & Learning Management Portal
            </p>

            <span>Version 1.0</span>
          </div>

        </form>

      </div>

    </div>
  );
}

export default Login;
