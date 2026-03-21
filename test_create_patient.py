import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch
import sys
import os

# Добавляем директорию с основным кодом в путь Python
sys.path.insert(0, os.path.dirname(__file__))

# Импортируем приложение
from main import app, init_db

client = TestClient(app)

@pytest.fixture(scope="function", autouse=True)
def setup_database():
    """Инициализирует БД перед каждым тестом"""
    init_db()
    yield
    # Здесь можно очистить БД, если нужно

def test_create_patient_success():
    """Тест успешного создания пациента"""
    response = client.post(
        "/patients",
        json={"full_name": "Иванов Иван Иванович", "phone": "+79991234537"}
    )
    assert response.status_code == 200

def test_create_patient_duplicate_phone():
    """Тест на создание пациента с уже существующим телефоном"""
    # Сначала создаём пациента
    client.post(
        "/patients",
        json={"full_name": "Петров Петр Петрович", "phone": "+79991234568"}
    )
    # Пытаемся создать другого с тем же телефоном
    response = client.post(
        "/patients",
        json={"full_name": "Сидоров Сидор Сидорович", "phone": "+79991234568"}
    )
    assert response.status_code == 400
    assert "Пациент уже существует" in response.text

def test_get_patients_list():
    """Тест получения списка пациентов"""
    # Сначала создаём пациента
    client.post(
        "/patients",
        json={"full_name": "Козлов Алексей Алексеевич", "phone": "+79991234569"}
    )
    response = client.get("/patients")
    assert response.status_code == 200