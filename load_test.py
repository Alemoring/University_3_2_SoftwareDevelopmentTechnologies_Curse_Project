import requests
import time

# URL вашего FastAPI-сервера
BASE_URL = "http://localhost:8000"

# Список GET-эндпоинтов для тестирования
ENDPOINTS = [
    "/patients",
    "/doctors",
    "/schedule",
    "/appointments",
    "/appointments/unconfirmed",
]

def test_get_requests():
    """Тестирует GET-запросы и выводит время выполнения"""
    for endpoint in ENDPOINTS:
        url = BASE_URL + endpoint
        start_time = time.time()

        try:
            response = requests.get(url)
            end_time = time.time()
            elapsed = end_time - start_time

            print(f"GET {endpoint} -> {response.status_code}, время: {elapsed:.4f}с")

        except Exception as e:
            end_time = time.time()
            elapsed = end_time - start_time
            print(f"GET {endpoint} -> ОШИБКА: {e}, время: {elapsed:.4f}с")

if __name__ == "__main__":
    test_get_requests()