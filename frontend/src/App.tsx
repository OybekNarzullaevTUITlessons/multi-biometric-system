import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  Navigate,
} from "react-router";

// O'zimiz yaratgan komponentlarni chaqirib olamiz
import BiometricEnrollment from "./pages/BiometricEnrollment";
import BiometricAuth from "./pages/BiometricAuth";

const App: React.FC = () => {
  return (
    <Router>
      <div
        style={{
          fontFamily: "sans-serif",
          margin: "0 auto",
          maxWidth: "800px",
          padding: "20px",
        }}
      >
        {/* Yuqori navigatsiya paneli (Menu) */}
        <nav
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "30px",
            marginBottom: "40px",
            paddingBottom: "15px",
            borderBottom: "2px solid #e9ecef",
          }}
        >
          <Link
            to="/auth"
            style={{
              textDecoration: "none",
              color: "#007bff",
              fontSize: "18px",
              fontWeight: "bold",
              padding: "10px 20px",
              borderRadius: "5px",
              backgroundColor: "#f8f9fa",
            }}
          >
            🔒 Tizimga Kirish (Auth)
          </Link>

          <Link
            to="/enroll"
            style={{
              textDecoration: "none",
              color: "#28a745",
              fontSize: "18px",
              fontWeight: "bold",
              padding: "10px 20px",
              borderRadius: "5px",
              backgroundColor: "#f8f9fa",
            }}
          >
            👤 Yangi Shaxs Qo'shish (Enroll)
          </Link>
        </nav>

        {/* Sahifalarni yo'naltirish (Routing) */}
        <Routes>
          {/* Asosiy sahifa sifatida Tizimga Kirishni belgilaymiz */}
          <Route path="/" element={<Navigate to="/auth" replace />} />

          <Route path="/auth" element={<BiometricAuth />} />
          <Route path="/enroll" element={<BiometricEnrollment />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
