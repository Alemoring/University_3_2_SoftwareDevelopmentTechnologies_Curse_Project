import React from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Patients from "./pages/Patients";
import Doctors from "./pages/Doctors";
import Appointments from "./pages/Appointments";

function App() {
  return (
    <Router>
      <div style={{ display: "flex" }}>
        
        {/* Sidebar */}
        <nav style={{ width: 200, background: "#eee", padding: 20 }}>
          <h3>Меню</h3>
          <ul>
            <li><Link to="/">Главная</Link></li>
            <li><Link to="/patients">Пациенты</Link></li>
            <li><Link to="/doctors">Врачи</Link></li>
            <li><Link to="/appointments">Записи, по которым надо уведомить пациентов</Link></li>
            {/* <li><Link to="/create">Создать запись</Link></li> */}
          </ul>
        </nav>

        {/* Pages */}
        <div style={{ padding: 20 }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/appointments" element={<Appointments />} />
            {/* <Route path="/create" element={<CreateAppointment />} /> */}
          </Routes>
        </div>

      </div>
    </Router>
  );
}

export default App;