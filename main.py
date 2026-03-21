from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from datetime import datetime, timedelta
from typing import Optional, List
import sqlite3
from fastapi.middleware.cors import CORSMiddleware
import random
import string
from fastapi.encoders import jsonable_encoder

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB = "clinic.db"


def get_db():
    return sqlite3.connect(DB)


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.execute("PRAGMA foreign_keys = ON")
    
    cur.execute("""
    CREATE TABLE IF NOT EXISTS patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT,
        last_name TEXT,
        middle_name TEXT,
        phone TEXT UNIQUE,
        password TEXT
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS doctors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT,
        last_name TEXT,
        middle_name TEXT,
        specialization TEXT
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER REFERENCES patients(id),
        doctor_id INTEGER REFERENCES doctors(id),
        slot_id INTEGER REFERENCES schedule(id),
        status TEXT
    )
    """)
    
    cur.execute("""
    CREATE TABLE IF NOT EXISTS schedule (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doctor_id INTEGER REFERENCES doctors(id),
        date TEXT,
        start_time TEXT,
        end_time TEXT
    )
    """)

    conn.commit()
    conn.close()


init_db()


# --------- MODELS ---------

class PatientCreate(BaseModel):
    full_name: str
    phone: str

class DoctorCreate(BaseModel):
    full_name: str
    specialization: str

class AppointmentCreate(BaseModel):
    patient_id: int
    doctor_id: int
    slot_id: int
    
class ScheduleCreate(BaseModel):
    doctor_id: int
    date: str
    start_time: str
    end_time: str

class StatusUpdate(BaseModel):
    status: str


# --------- Регистрация пациента ---------

@app.post("/patients")
def create_patient(patient: PatientCreate):
    conn = get_db()
    cur = conn.cursor()
    
    first_name, last_name, middle_name = patient.full_name.split(" ")
    password = ''.join(random.choices(string.digits, k=4))
    
    try:
        cur.execute("INSERT INTO patients (first_name, last_name, middle_name, phone, password) VALUES (?, ?, ?, ?, ?)",
                    (first_name, last_name, middle_name, patient.phone, password))
        conn.commit()
    except:
        raise HTTPException(400, "Пациент уже существует")

    return {"message": "Пациент создан, Логин: f{first_name} Пароль: f{password}"}

# --------- Список пациентов ---------

@app.get("/patients")
def get_patients():
    conn = get_db()
    cur = conn.cursor()
    
    cur.execute("SELECT id, first_name, last_name, middle_name, phone FROM patients")

    result = []
    for row in cur.fetchall():
        name = row[1] + " " + row[2] + " " + row[3]
        result.append({
            "id": row[0],
            "name": name,
            "phone": row[4]
        })

    return result


# --------- Доступные слоты ---------

@app.get("/slots/{doctor_id}")
def get_slots(doctor_id: int):
    conn = get_db()
    cur = conn.cursor()

    now = datetime.now().strftime("%d.%m.%Y")
    
    cur.execute("""
        SELECT s.id, s.doctor_id, s.date, s.start_time, s.end_time
        FROM schedule s
        LEFT JOIN appointments a ON s.id = a.slot_id
        WHERE a.slot_id IS NULL AND s.doctor_id = ? AND s.date > ?
        """, (doctor_id, now))
    
    result = []
    rows = cur.fetchall()
    for row in rows:
        
        result.append({
            "id": row[0],
            "doctor_id": row[1],
            "date": row[2],
            "start_time": row[3],
            "end_time": row[4]
        })
    
    return result

# --------- Получение количества записей у пациента ---------

@app.get("/appointments/count/{patient_id}")
def get_count_appointments(patient_id: int):
    conn = get_db()
    cur = conn.cursor()
    
    cur.execute("""
        SELECT COUNT(*) FROM appointments
        WHERE patient_id=? AND status IN ('booked', 'confirmed')
        """, (patient_id,))
    
    result = cur.fetchone()
    return {
        "count": result[0]
    }

# --------- Создание записи ---------

@app.post("/appointments")
def create_appointment(app_data: AppointmentCreate):
    conn = get_db()
    cur = conn.cursor()

    # проверка лимита (2 активные записи)
    cur.execute("""
    SELECT COUNT(*) FROM appointments
    WHERE patient_id=? AND status IN ('booked', 'confirmed')
    """, (app_data.patient_id,))
    count = cur.fetchone()[0]

    if count >= 2:
        raise HTTPException(400, "У пациента уже 2 активные записи")

    cur.execute("""
    INSERT INTO appointments (patient_id, doctor_id, slot_id, status)
    VALUES (?, ?, ?, 'booked')
    """, (app_data.patient_id, app_data.doctor_id, app_data.slot_id))

    conn.commit()
    return {"message": "Запись создана"}


# --------- Отмена ---------

@app.put("/appointments/{id}/cancel")
def cancel_appointment(id: int):
    conn = get_db()
    cur = conn.cursor()

    cur.execute("UPDATE appointments SET status='cancelled' WHERE id=?", (id,))
    conn.commit()

    return {"message": "Отменено"}


# --------- Подтверждение ---------

@app.put("/appointments/{id}/confirm")
def confirm_appointment(id: int):
    conn = get_db()
    cur = conn.cursor()

    cur.execute("UPDATE appointments SET status='confirmed' WHERE id=?", (id,))
    conn.commit()

    return {"message": "Подтверждено"}

# --------- Подтверждение ---------

@app.put("/appointments/{id}/complete")
def complete_appointment(id: int):
    conn = get_db()
    cur = conn.cursor()

    cur.execute("UPDATE appointments SET status='completed' WHERE id=?", (id,))
    conn.commit()

    return {"message": "Подтверждено"}

# --------- Неподтвержденные ---------

@app.get("/appointments/unconfirmed")
def unconfirmed():
    conn = get_db()
    cur = conn.cursor()

    now = datetime.now()
    limit = now + timedelta(hours=24)

    cur.execute("""
    SELECT a.id, a.patient_id, a.doctor_id, a.slot_id, a.status,
           s.date AS appointment_date, s.start_time AS appointment_time
    FROM appointments a
    INNER JOIN schedule s ON a.slot_id = s.id
    WHERE a.status = 'booked'
    """)

    result = []
    for row in cur.fetchall():
        appointment_id, patient_id, doctor_id, slot_id, status, date_str, time_str = row

        # Проверяем, что дата и время не None
        if not date_str or not time_str:
            continue  # Пропускаем, если данные отсутствуют

        try:
            appointment_datetime = datetime.strptime(f"{date_str} {time_str}", "%d.%m.%Y %H:%M")
        except ValueError:
            print(f"Некорректный формат даты или времени: {date_str} {time_str}")  # Для отладки
            continue  # Пропускаем некорректные даты

        # Проверяем, попадает ли время приёма в диапазон [now, now + 24 часа]
        if now <= appointment_datetime <= limit:
            result.append({
                "id": appointment_id,
                "patient_id": patient_id,
                "doctor_id": doctor_id,
                "slot_id": slot_id,
                "status": status,
                "date": date_str,
                "start_time": time_str
            })

    return jsonable_encoder(result)

# --------- История ---------

@app.get("/appointments")
def get_all_appointments():
    conn = get_db()
    cur = conn.cursor()

    query = "SELECT * FROM appointments"

    cur.execute(query)
    rows = cur.fetchall()
    result = []
    for row in rows:
        result.append({
            "id": row[0],
            "patient_id": row[1],
            "doctor_id": row[2],
            "slot_id": row[3],
            "status": row[4]
        })
    return jsonable_encoder(result)

# --------- История ---------

@app.get("/appointments/{patient_id}")
def get_appointments(patient_id:int):
    conn = get_db()
    cur = conn.cursor()

    query = "SELECT * FROM appointments WHERE slot_id NOT NULL"
    params = []

    if patient_id:
        query += " AND patient_id=?"
        params.append(patient_id)

    cur.execute(query, params)
    rows = cur.fetchall()
    result = []
    for row in rows:
        result.append({
            "id": row[0],
            "patient_id": row[1],
            "doctor_id": row[2],
            "slot_id": row[3],
            "status": row[4]
        })
    return result

# --------- Удаление записи ---------

@app.delete("/appointments/{appointment_id}")
def delete_slot(appointment_id: int):
    conn = get_db()
    cur = conn.cursor()

    try:
        cur.execute("SELECT slot_id FROM appointments WHERE id = ?", (appointment_id,))
        slot_id = cur.fetchone()
        cur.execute("DELETE FROM appointments WHERE id = ?", (appointment_id,))
        cur.execute("DELETE FROM schedule WHERE id = ?", (slot_id[0],))
        conn.commit()
        return {"message": "Запись удалена"}
    
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при удалении записи: {str(e)}")
    
    finally:
        conn.close()

# --------- Удаление слота из расписания ---------

@app.put("/schedule/{slot_id}")
def delete_slot(slot_id: int):
    conn = get_db()
    cur = conn.cursor()

    try:
        # Проверяем, существует ли слот
        cur.execute("SELECT id FROM schedule WHERE id = ?", (slot_id,))
        slot = cur.fetchone()
        if not slot:
            raise HTTPException(status_code=404, detail="Слот не найден")

        # Обнуляем slot_id в appointments, связанных с этим слотом
        cur.execute("UPDATE appointments SET status = 'delete' WHERE slot_id = ?", (slot_id,))

        # Удаляем сам слот
        # cur.execute("DELETE FROM schedule WHERE id = ?", (slot_id,))

        conn.commit()
        return {"message": "Слот удален, связи с записями обнулены"}
    
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при удалении слота: {str(e)}")
    
    finally:
        conn.close()

# --------- Получение расписания ---------

@app.get("/schedule")
def get_schedule():
    conn = get_db()
    cur = conn.cursor()
    
    cur.execute("SELECT id, doctor_id, date, start_time, end_time FROM schedule")

    result = []
    for row in cur.fetchall():
        result.append({
            "id": row[0],
            "doctor_id": row[1],
            "date": row[2],
            "start_time": row[3],
            "end_time": row[4]
        })
    return result

# --------- Создание нового слота в расписании ---------

@app.post("/schedule")
def create_schedule(schedule: ScheduleCreate):
    conn = get_db()
    cur = conn.cursor()
    
    try:
        cur.execute("INSERT INTO schedule (doctor_id, date, start_time, end_time) VALUES (?, ?, ?, ?)",
                    (schedule.doctor_id, schedule.date, schedule.start_time, schedule.end_time))
        conn.commit()
    except:
        raise HTTPException(400, "Слот уже существует")

    return {"message": "Слот создан"}

# --------- Создание нового врача ---------

@app.post("/doctors")
def create_patient(doctor: DoctorCreate):
    conn = get_db()
    cur = conn.cursor()
    
    first_name, last_name, middle_name = doctor.full_name.split(" ")
    
    try:
        cur.execute("INSERT INTO doctors (first_name, last_name, middle_name, specialization) VALUES (?, ?, ?, ?)",
                    (first_name, last_name, middle_name, doctor.specialization))
        conn.commit()
    except:
        raise HTTPException(400, "Врач уже существует")

    return {"message": "Врач создан"}

# --------- Получение всех врачей ---------

@app.get("/doctors")
def get_all_doctors():
    conn = get_db()
    cur = conn.cursor()
    
    cur.execute("SELECT id, first_name, last_name, middle_name, specialization FROM doctors")

    result = []
    for row in cur.fetchall():
        name = row[1] + " " + row[2] + " " + row[3]
        result.append({
            "id": row[0],
            "name": name,
            "specialization": row[4]
        })

    return result

# --------- Получение всех специальностей ---------

@app.get("/specialties")
def get_all_specialties():
    conn = get_db()
    cur = conn.cursor()
    
    cur.execute("SELECT specialization FROM doctors")

    result = cur.fetchall()

    return result