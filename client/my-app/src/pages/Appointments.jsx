import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:8000";

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [nullAppointments, setNullAppointments] = useState([])
  const [specializations, setSpecializations] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);

  const load = async () => {
    const p = await axios.get(`${API}/patients`);
    const d = await axios.get(`${API}/doctors`);
    const sp = await axios.get(`${API}/specialties`);
    const sc = await axios.get(`${API}/schedule`);
    const a = await axios.get(`${API}/appointments`);
    setPatients(p.data)
    setDoctors(d.data)
    setSpecializations(sp.data)
    setSchedule(sc.data)
    setAppointments(a.data)
  };

  useEffect(() => {
    const filtered = appointments.filter(app => app.status === "delete");
    setNullAppointments(filtered);
  }, [appointments])

  useEffect(() => {
    load();
  }, []);

  const deleteAppointments = async (id) => {
    try {
      await axios.delete(`${API}/appointments/${id}`);
      await load(); // Обновляем расписание после удаления
      alert("Запись успешно удалена");
    } catch (err) {
      alert(err.response?.data?.detail || "Ошибка при удалении записи");
    }
  };

  return (
    <div>
      <h2>Все записи</h2>

      {nullAppointments.map(a => (
        <div key={a.id} style={{ border: "1px solid #ccc", margin: 10, padding: 10 }}>
          <p>Пациент: {(patients.find(patient => patient.id === a.patient_id)).name} ({(patients.find(patient => patient.id === a.patient_id)).phone})</p>
          <p>Врач: {(doctors.find(doctor => doctor.id === a.doctor_id)).name} ({(doctors.find(doctor => doctor.id === a.doctor_id)).specialization})</p>
          <p>Дата: {(schedule.find(s => s.id === a.slot_id)).date}</p>
          <p>Время: {(schedule.find(s => s.id === a.slot_id)).start_time}–{(schedule.find(s => s.id === a.slot_id)).end_time}</p>
          <p>Причина: врач не сможет осуществить приём</p>
          <button onClick={() => deleteAppointments(a.id)} className="btn btn-success m-2">Пациент уведомлён</button>
        </div>
      ))}
    </div>
  );
}