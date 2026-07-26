import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";
import StaffOrders from "./StaffOrders";
import "./StaffLogin.css";

type Staff = {
  staff_id: string;
  role_name: "Staff" | "Manager" | "Admin";
};

type StaffLoginResponse = {
  message: string;
  staff: Staff;
};

function StaffLogin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [staffId, setStaffId] = useState("");
  const [password, setPassword] = useState("");
  const [staff, setStaff] = useState<Staff | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleUnauthorized = () => setStaff(null);
    window.addEventListener("prima-cafe:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener("prima-cafe:unauthorized", handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;

    api
      .get<{ staff: Staff }>("/staff/login/session")
      .then((response) => {
        if (isCurrent) {
          setStaff(response.data.staff);
        }
      })
      .catch(() => {
        if (isCurrent) {
          setStaff(null);
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsSessionLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (isSessionLoading) {
      return;
    }

    if (staff && location.pathname === "/staff/login") {
      navigate("/staff/home", { replace: true });
    } else if (!staff && location.pathname === "/staff/home") {
      navigate("/staff/login", { replace: true });
    }
  }, [isSessionLoading, location.pathname, navigate, staff]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!staffId.trim() || !password) {
      setError("Enter your staff ID and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post<StaffLoginResponse>("/staff/login", {
        staff_id: staffId.trim(),
        password,
      });
      setStaff(response.data.staff);
      setPassword("");
    } catch (loginError) {
      console.error("Staff login failed", loginError);
      setError("Invalid staff ID or password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    void api.post("/staff/login/logout").catch((logoutError) => {
      console.error("Could not end staff session", logoutError);
    });
    setStaff(null);
    navigate("/staff/login", { replace: true });
  };

  if (isSessionLoading) {
    return <main className="staff-login-page">Loading...</main>;
  }

  if (staff) {
    return <StaffOrders staff={staff} onLogout={handleLogout} />;
  }

  return (
    <main className="staff-login-page">
      <section className="staff-login-card">
        <div className="staff-card-header">
          <div className="staff-mark" aria-hidden="true">
            ☕
          </div>
          <div>
            <p className="staff-eyebrow">Prima Cafe Operations</p>
            <h1>Staff sign in</h1>
          </div>
        </div>

        <p className="staff-login-description">
          Restricted access for authorised cafe staff.
        </p>

        {error && <div className="staff-login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="staff-id">Staff ID</label>
          <input
            id="staff-id"
            autoComplete="username"
            value={staffId}
            onChange={(event) => setStaffId(event.target.value)}
            placeholder="Enter staff ID"
          />

          <label htmlFor="staff-password">Password</label>
          <input
            id="staff-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter password"
          />

          <button className="staff-submit-button" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <Link className="customer-site-link" to="/">
          Return to customer site
        </Link>
      </section>
    </main>
  );
}

export default StaffLogin;
