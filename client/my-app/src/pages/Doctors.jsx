import React, { useEffect, useState } from "react";
import axios from "axios";
import Appointments from "./Appointments";

const API = "http://localhost:8000";

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [patients, setPatients] = useState([])
  const [appointments, setAppointments] = useState([])
  const [schedule, setSchedule] = useState([]);
  const [doctorSchedule, setDoctorSchedule] = useState([]);
  const [isModalChangeScheduleOpen, setIsModalChangeScheduleOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(0);
  const [count, setCount] = useState(0);

  const createDoctor = () => {
    axios.post(`${API}/doctors`, {
      full_name: name,
      specialization: specialization
    })
      .then(() => {
        setName("");
        setSpecialization("");
        load();
      })
      .catch(err => alert(err.response.data.detail));
  };

  const openModalChangeSchedule = (doctor) => {
    setSelectedDoctor(doctor);
    const filteredSchedule = schedule
      .filter(slot => slot.doctor_id === doctor.id)
      .filter(slot => {
        const appointment = appointments.find(app => app.slot_id === slot.id);
        // Проверяем, что запись существует и статус не "delete"
        return appointment && appointment.status !== "delete";
      })
      .sort((a, b) => {
        const [dayA, monthA, yearA] = a.date.split('.');
        const [dayB, monthB, yearB] = b.date.split('.');
        const dateA = new Date(yearA, monthA - 1, dayA);
        const dateB = new Date(yearB, monthB - 1, dayB);
        return dateA - dateB;
      });
    setDoctorSchedule(filteredSchedule);
    setIsModalChangeScheduleOpen(true);
  };

  const load = async () => {
    const p = await axios.get(`${API}/patients`);
    const d = await axios.get(`${API}/doctors`);
    const sc = await axios.get(`${API}/schedule`);
    const a = await axios.get(`${API}/appointments`);
    setPatients(p.data)
    setDoctors(d.data)
    setSchedule(sc.data)
    setAppointments(a.data)
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (selectedDoctor && schedule.length > 0) {
      const filtered = schedule
        .filter(slot => slot.doctor_id === selectedDoctor.id)
        .filter(slot => {
          const appointment = appointments.find(app => app.slot_id === slot.id);
          // Проверяем, что запись существует и статус не "delete"
          return appointment && appointment.status !== "delete";
        })
        .sort((a, b) => {
          // Преобразуем даты в формате DD.MM.YYYY в объект Date
          const [dayA, monthA, yearA] = a.date.split('.');
          const [dayB, monthB, yearB] = b.date.split('.');
          const dateA = new Date(yearA, monthA - 1, dayA); // month - 1, т.к. месяцы в JS с 0
          const dateB = new Date(yearB, monthB - 1, dayB);

          return dateA - dateB; // Сортировка по возрастанию
        });
      setDoctorSchedule(filtered);
    }
  }, [schedule, selectedDoctor, appointments]);



  const createSlot = async () => {
    const res = await axios.post(`${API}/schedule`, {
      doctor_id: selectedDoctor.id,
      date: date,
      start_time: startTime,
      end_time: endTime
    })
      .then(() => {
        setDate("");
        setStartTime("");
        setEndTime("");
      })
      .catch(err => alert(err.response.data.detail));
    await load()
  }

  const deleteSlot = async (id) => {
    try {
      await axios.put(`${API}/schedule/${id}`);
      await load(); // Обновляем расписание после удаления
      alert("Слот успешно удалён");
    } catch (err) {
      alert(err.response?.data?.detail || "Ошибка при удалении слота");
    }
  }

  return (
    <div>
      <h2>Врачи</h2>
      <div>
        <input
          placeholder="ФИО"
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <input
          placeholder="Специализация"
          value={specialization}
          onChange={e => setSpecialization(e.target.value)}
        />
        <button onClick={createDoctor} className="btn btn-primary m-2">
          Создать
        </button>
      </div>
      <ul>
        {doctors.map(d => (
          <li key={d.id}>
            {d.name} — {d.specialization}
            <button
              onClick={() => openModalChangeSchedule(d)}
              className="btn btn-warning m-2"
            >
              Изменить расписание
            </button>
          </li>
        ))}
      </ul>
      {/* 🔥 МОДАЛКИ */}
      {isModalChangeScheduleOpen && (
        <div style={modalStyle}>
          <div style={modalContentStyle}>
            <h3>
              Изменить расписание для для {selectedDoctor?.name}, специальность – {selectedDoctor?.specialization}
            </h3>

            {/* Важная информация */}
            <div className="btn btn-dark m-2">
              <span className="badge badge-pill badge-info">Формат даты: 31.12.2026</span>
            </div>
            <div className="btn btn-dark m-2">
              <span className="badge badge-pill badge-info">Формат времени: 23:59</span>
            </div>

            {/* Добавление нового слота */}

            <div>
              <input
                placeholder="Дата"
                value={date}
                onChange={e => setDate(e.target.value)}
              />
              <input
                placeholder="Время начала приёма"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
              />
              <input
                placeholder="Время конца приёма"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
              />
              <button onClick={() => createSlot()} className="btn btn-primary m-2">
                Создать новый слот
              </button>
            </div>

            {/* Слоты */}
            <ul>
              {doctorSchedule.map(ds => (
                <li key={ds.id}>
                  Дата: {ds.date}, начало приёма: {ds.start_time}, конец приёма: {ds.end_time}
                  <button
                    onClick={() => deleteSlot(ds.id)}
                    className="btn btn-danger m-2"
                  >
                    Удалить слот
                  </button>
                </li>
              ))}
            </ul>

            <div style={{ marginTop: 10 }}>
              <button
                onClick={() => setIsModalChangeScheduleOpen(false)}
                className="btn btn-secondary m-2"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// 🔹 стили модалки
const modalStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  background: "rgba(0,0,0,0.5)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center"
};

const modalContentStyle = {
  background: "white",
  padding: 20,
  borderRadius: 10,
  minWidth: 300
};