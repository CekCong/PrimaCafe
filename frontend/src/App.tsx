import { BrowserRouter, Link, Routes, Route } from "react-router-dom";
import { useEffect, useState } from "react";

import "./App.css";
import Home from "./pages/Home.tsx";

import Login from "./pages/Login.tsx";
import Signup from "./pages/Signup.tsx";
import StaffLogin from "./pages/StaffLogin.tsx";
import api from "./api/axios.ts";

type Member = {
  id: number;
  phone: string | number;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
  created_at: string;
};

function App() {
  const [member, setMember] = useState<Member | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const memberId = member?.id;

  useEffect(() => {
    const handleUnauthorized = () => setMember(null);
    window.addEventListener("prima-cafe:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener("prima-cafe:unauthorized", handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;

    api
      .get<{ member: Member }>("/login/session")
      .then((response) => {
        if (isCurrent) {
          setMember(response.data.member);
        }
      })
      .catch(() => {
        if (isCurrent) {
          setMember(null);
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
    if (!memberId) {
      return;
    }

    let isCurrent = true;

    const refreshMember = async () => {
      try {
        const response = await api.get<{ member: Member }>(
          `/members/${memberId}`,
        );

        if (isCurrent) {
          setMember(response.data.member);
        }
      } catch (error) {
        console.error("Could not refresh member account", error);
      }
    };

    refreshMember();

    const refreshInterval = window.setInterval(refreshMember, 10000);

    return () => {
      isCurrent = false;
      window.clearInterval(refreshInterval);
    };
  }, [memberId]);

  const handleLogin = (loggedInMember: Member) => {
    setMember(loggedInMember);
  };

  const handleLogout = () => {
    void api.post("/login/logout").catch((error) => {
      console.error("Could not end member session", error);
    });
    setMember(null);
  };

  if (isSessionLoading) {
    return <main className="auth-wrapper">Loading...</main>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/staff/home" element={<StaffLogin />} />
        <Route
          path="*"
          element={
            member ? (
              <Home member={member} onLogout={handleLogout} />
            ) : (
              <div className="auth-wrapper">
                <header className="auth-brand">
                  <span className="auth-brand-mark" aria-hidden="true">
                    ☕
                  </span>
                  <div>
                    <p>Freshly brewed, warmly served</p>
                    <h1>Welcome to Prima Cafe</h1>
                    <span>Your cosy corner for coffee, treats, and rewards.</span>
                  </div>
                </header>
                <div className="auth-page">
                  <Login onLogin={handleLogin} />
                  <Signup />
                </div>
                <Link className="staff-access-link" to="/staff/login">
                  Staff access
                </Link>
              </div>
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
