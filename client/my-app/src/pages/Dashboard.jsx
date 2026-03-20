import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:8000";

export default function Dashboard() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [schedule, setSchedule] = useState([]);

  const load = async() => {
    const p = await axios.get(`${API}/patients`);
    const d = await axios.get(`${API}/doctors`);
    const sp = await axios.get(`${API}/specialties`);
    const sc = await axios.get(`${API}/schedule`);
    const a = await axios.get(`${API}/appointments/unconfirmed`);
    setPatients(p.data)
    setDoctors(d.data)
    setSpecialties(sp.data)
    setSchedule(sc.data)
    setAppointments(a.data)
  };

  useEffect(() => {
    load();
  }, []);

  const confirmAppointment = async (appointmentId) => {
    const res = await axios.put(`${API}/appointments/${appointmentId}/confirm`)
    alert(res.data.message)
    load()
  }
  const cancelAppointment = async (appointmentId) => {
    const res = await axios.put(`${API}/appointments/${appointmentId}/cancel`)
    alert(res.data.message)
    load()
  }

  return (
    <div>
      <h2>Неподтвержденные записи</h2>

      {appointments.map(a => (
        <div key={a.id} style={{ border: "1px solid #ccc", margin: 10, padding: 10 }}>
          <p>Дата: {a.date}</p>
          <p>Начало в {a.start_time}</p>
          <p>Пациент: {(patients.find(patient => patient.id === a.patient_id)).name}</p>
          <p>Врач: {(doctors.find(doctor => doctor.id === a.doctor_id)).name}</p>
          <button onClick={() => confirmAppointment(a.id)} className="btn btn-success m-2">Подтвердить</button>
          <button onClick={() => cancelAppointment(a.id)} className="btn btn-danger m-2">Отменить</button>
        </div>
      ))}
    </div>
  );
}