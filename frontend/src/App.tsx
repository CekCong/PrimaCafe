import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState } from "react";

import "./App.css";
import Home from "./pages/Home.tsx";

import Login from "./pages/Login.tsx";
import Signup from "./pages/Signup.tsx";

type Member = {
  id: number;
  phone: string;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
  created_at: string;
};

function App() {
  const [member, setMember] = useState<Member | null>(null); //initially no member data
  //const [selectedCategory, setSelectedCategory] = useState("Hot Beverages"); //initial page show hot drinks

  //Before Logged in: display log in page
  if (!member) {
    return (
      <div className="auth-wrapper">
        <h1>Welcome to Prima Cafe</h1>
        <div className="auth-page">
          <Login onLogin={setMember} />
          <Signup />
        </div>
      </div>
    );
  }

  //After Logged in: display home page
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home member={member} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
