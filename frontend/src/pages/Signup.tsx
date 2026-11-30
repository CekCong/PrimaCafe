import { useState } from "react";
import "./Signup.css";
import "../styles/AlertBar.css";
import api from "../api/axios";
import { isAxiosError } from "axios";

function Signup() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirm_password, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");

  const handleSignup = async () => {
    try {
      // phone number validation
      if (!/^[89]\d{7}$/.test(phone)) {
        console.error("Invalid phone number format");
        setMessage("Phone number must be 8 digits and start with 8 or 9");
        setMessageType("error");
        return;
      }

      // password validation
      if (password.length < 8) {
        console.error("Password must be at least 8 characters long");
        setMessage("Password must be at least 8 characters long");
        setMessageType("error");
        return;
      }

      if (
        !/\d/.test(password) ||
        !/[a-zA-Z]/.test(password) ||
        !/[!@#$%^&*]/.test(password)
      ) {
        console.error(
          "Password must include letters, numbers, and special characters",
        );
        setMessage(
          "Password must include letters, numbers, and special characters",
        );
        setMessageType("error");
        return;
      }
      if (password !== confirm_password) {
        console.error("Passwords do not match");
        setMessage("Passwords do not match");
        setMessageType("error");
        return;
      }
      if (name.trim() === "") {
        console.error("Name cannot be empty");
        setMessage("Name cannot be empty");
        setMessageType("error");
        return;
      }

      // send signup request
      const res = await api.post("/signup", {
        phone,
        password,
        name,
      });

      console.log(res.data);

      // success
      if (res.status === 201) {
        console.log("Signup successful, please log in");
        setMessage("Signup successful! Please log in.");
        setMessageType("success");
        setPhone("");
        setPassword("");
        setConfirmPassword("");
        setName("");
      }
    } catch (error: unknown) {
      const errorMessage = isAxiosError(error)
        ? error.response?.data?.message || error.message
        : "Signup failed. Please try again.";

      console.error(
        "Signup failed:",
        errorMessage,
      );
      setMessage(errorMessage);
      setMessageType("error");
    }
  };

  return (
    <div className="signup-container">
      <div className="auth-card-heading">
        <span aria-hidden="true">✦</span>
        <div>
          <h2>Join Prima Cafe</h2>
          <p>Create an account and start earning rewards.</p>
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

      <div className="signup-phone-input">
        <span aria-hidden="true">+65</span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="tel-national"
          aria-label="Phone number"
          maxLength={8}
          placeholder="8-digit phone number"
          value={phone}
          onChange={(event) =>
            setPhone(event.target.value.replace(/\D/g, "").slice(0, 8))
          }
        />
      </div>

      <input
        type="password"
        placeholder="Password (>8 characters, include letters, numbers and symbols)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <input
        type="password"
        placeholder="Confirm Password"
        value={confirm_password}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />

      <input
        type="text"
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <button onClick={handleSignup}>Create account</button>
    </div>
  );
}

export default Signup;
