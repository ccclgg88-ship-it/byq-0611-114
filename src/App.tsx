import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HealthDashboard from "@/pages/HealthDashboard";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HealthDashboard />} />
      </Routes>
    </Router>
  );
}
