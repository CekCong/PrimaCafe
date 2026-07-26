import { useState } from "react";
import login from "../api/loginApi";
import "./Login.css";
import "../styles/AlertBar.css";

//prop type
type Member = {
  id: number;
  phone: string | number;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
  created_at: string;
};

type LoginProps = {
  onLogin: (member: Member) => void;
};

//component function
function Login({ onLogin }: LoginProps) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");

  const handleLogin = async () => {
    if (!phone) {
      setMessage("Please enter your phone number.");
      setMessageType("error");
      return;
    }
    if (!password) {
      setMessage("Please enter your password.");
      setMessageType("error");
      return;
    }
    try {
      const res = await login(phone, password);
      //if log in correctly
      onLogin(res.member);
      setMessage("Login successful!");
      setMessageType("success");
    } catch (error) {
      setMessage("Invalid phone number or password.");
      setMessageType("error");
      console.error("Login failed", error); //if error 404,401,500
    }
  };
  return (
    <div className="log-in-container">
      <div className="auth-card-heading">
        <span aria-hidden="true">☕</span>
        <div>
          <h2>Welcome back</h2>
          <p>Sign in and pick up where you left off.</p>
        </div>
      </div>

      {message && (
        <div className={`alert-bar ${messageType}`}>
          <span>{message}</span>

          <button className="alert-close" onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}

      <input
        type="text"
        placeholder="Phone Number"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <button onClick={handleLogin}>Sign in</button>
    </div>
  );
}

export default Login;
