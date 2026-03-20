import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:8000";

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [countAppointments, setCountAppointments] = useState(0);

  // 🔹 модалка
  const [isModalCreateAppointmentOpen, setIsModalCreateAppointmentOpen] = useState(false);
  const [isModalHistoryAppointmentsOpen, setIsModalHistoryAppointmentsOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);

  // 🔹 данные для формы записи
  const [specialties, setSpecialties] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [schedule, setSchedule] = useState([]);

  const [selectedSpecialty, setSelectedSpecialty] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const filteredDoctors = doctors.filter(
    d => d.specialization === selectedSpecialty
  );

  const load = async() => {
    const p = await axios.get(`${API}/patients`);
    const d = await axios.get(`${API}/doctors`);
    const sp = await axios.get(`${API}/specialties`);
    const sc = await axios.get(`${API}/schedule`);
    setPatients(p.data)
    setDoctors(d.data)
    setSpecialties(sp.data)
    setSchedule(sc.data)
  };

  useEffect(() => {
    load();
  }, []);

  const createPatient = async () => {
    const res = await axios.post(`${API}/patients`, {
      full_name: name,
      phone: phone
    })
      .then(() => {
        setName("");
        setPhone("");
        load();
      })
      .catch(err => alert(err.response.data.detail));
    alert(res.data.message)
  };

  // 🔹 открыть модалку
  const openModalCreateAppointment = async (patient) => {
    setSelectedPatient(patient);
    const res = await axios.get(`${API}/appointments/count/${patient.id}`);
    setCountAppointments(res.data.count);
    if (res.data.count == 2) {
      alert("У пациента имеется 2 записи")
      setCountAppointments(0)
      return;
    }
    setIsModalCreateAppointmentOpen(true);
  };

  const openModalHistoryAppointments = async (patient) => {
    setSelectedPatient(patient);
    const res = await axios.get(`${API}/appointments/${patient.id}`);
    setAppointments(res.data)
    if (schedule.length === 0) {
      const res = await axios.get(`${API}/schedule`);
      setSchedule(res.data)
    }
    setIsModalHistoryAppointmentsOpen(true)
  };

  function nameStatus(statusEN){
    switch(statusEN){
      case "booked":
        return "Забронирована"
      case "confirmed":
        return "Подтверждена"
      case "cancelled":
        return "Отменена"
      case "completed":
        return "Завершена"
    }
  }

  // 🔹 при выборе специальности
  const handleSpecialtyChange = (value) => {
    setSelectedSpecialty(value);
    setSelectedDoctor("")
  };

  // 🔹 при выборе врача
  const handleDoctorChange = (value) => {
    setSelectedDoctor(value);
    axios.get(`${API}/slots/${value}`)
      .then(res => setSlots(res.data));
  };

  // 🔹 создать запись
  const createAppointment = () => {
    if (!selectedPatient?.id) {
      alert("Не выбран пациент");
      return;
    }
    axios.post(`${API}/appointments`, {
      patient_id: selectedPatient.id,
      doctor_id: selectedDoctor,
      slot_id: selectedSlot
    }).then(() => {
      alert("Запись создана");
      setIsModalCreateAppointmentOpen(false);
    });
    load();
  };

  const confirmAppointment = async (appointmentId, patientId) => {
    const res = await axios.put(`${API}/appointments/${appointmentId}/confirm`)
    alert(res.data.message)
    const res1 = await axios.get(`${API}/appointments/${patientId}`);
    setAppointments(res1.data)
  }
  const cancelAppointment = async (appointmentId, patientId) => {
    const res = await axios.put(`${API}/appointments/${appointmentId}/cancel`)
    alert(res.data.message)
    const res1 = await axios.get(`${API}/appointments/${patientId}`);
    setAppointments(res1.data)
  }
  const completeAppointment = async (appointmentId, patientId) => {
    const res = await axios.put(`${API}/appointments/${appointmentId}/complete`)
    alert(res.data.message)
    const res1 = await axios.get(`${API}/appointments/${patientId}`);
    setAppointments(res1.data)
  }

  return (
    <div>
      <h2>Пациенты</h2>

      <div>
        <input
          placeholder="ФИО"
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <input
          placeholder="Телефон"
          value={phone}
          onChange={e => setPhone(e.target.value)}
        />
        <button onClick={createPatient} className="btn btn-primary m-2">
          Создать
        </button>
      </div>

      <ul>
        {patients.map(p => (
          <li key={p.id}>
            {p.name} ({p.phone})
            <button
              onClick={() => openModalCreateAppointment(p)}
              className="btn btn-success m-2"
            >
              Создать запись на приём
            </button>
            <button
              onClick={() => openModalHistoryAppointments(p)}
              className="btn btn-info m-2"
            >
              Посмотреть историю записей пациента
            </button>
          </li>
        ))}
      </ul>

      {/* 🔥 МОДАЛКИ */}
      {isModalCreateAppointmentOpen && (
        <div style={modalStyle}>
          <div style={modalContentStyle}>
            <h3>
              Создать запись для {selectedPatient?.name}
            </h3>

            {/* Специальность */}
            <select onChange={e => handleSpecialtyChange(e.target.value)}>
              <option value="">Выберите специальность</option>
              {specialties.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            {/* Врач */}
            <select onChange={e => handleDoctorChange(e.target.value)}>
              <option value="">Выберите врача</option>
              {filteredDoctors.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            {/* Слот */}
            <select onChange={e => setSelectedSlot(e.target.value)}>
              <option value="">Выберите время</option>
              {slots.map(s => (
                <option key={s.id} value={s.id}>
                  Дата: {s.date}, начало в {s.start_time}, конец в {s.end_time}
                </option>
              ))}
            </select>

            <div style={{ marginTop: 10 }}>
              <button
                onClick={createAppointment}
                className="btn btn-primary m-2"
              >
                Создать запись
              </button>

              <button
                onClick={() => setIsModalCreateAppointmentOpen(false)}
                className="btn btn-secondary m-2"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
      {isModalHistoryAppointmentsOpen && (
        <div style={modalStyle}>
          <div style={modalContentStyle}>
            <h3>
              История записей {selectedPatient?.name}
            </h3>
            <ul>
              {appointments.map(a => {
                const doctor = doctors.find(doctor => doctor.id === a.doctor_id);
                const slot = schedule.find(schedule => schedule.id === a.slot_id);

                // Если врач или слот не найдены, можно пропустить или показать заглушку
                return (
                  <li key={a.id}>
                    {/* Врач */}
                    {doctor ? `${doctor.name}` : 'Врач не найден'}
                    {' • '}
                    {/* Дата и время */}
                    Дата: {slot ? `${slot.date}, Начало в ${slot.start_time}, Конец в ${slot.end_time}` : 'Время не указано'} Статус: {nameStatus(a.status)}

                    {/* Кнопки управления (пример) */}
                    <button
                      onClick={() => confirmAppointment(a.id, selectedPatient?.id)}
                      className="btn btn-primary m-2"
                    >
                      Подтвердить
                    </button>
                    <button
                      onClick={() => cancelAppointment(a.id, selectedPatient?.id)}
                      className="btn btn-danger m-2"
                    >
                      Отменить
                    </button>
                    <button
                      onClick={() => completeAppointment(a.id, selectedPatient?.id)}
                      className="btn btn-success m-2"
                    >
                      Завершить
                    </button>
                  </li>
                );
              })}
            </ul>
            <div style={{ marginTop: 10 }}>
              <button
                onClick={() => setIsModalHistoryAppointmentsOpen(false)}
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