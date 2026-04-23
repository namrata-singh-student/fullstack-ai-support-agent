import requests

BASE_URL = "http://localhost:5000"

def test_unauthenticated_access_get_auth_me_returns_401():
    url = f"{BASE_URL}/auth/me"
    try:
        response = requests.get(url, timeout=30)
    except requests.RequestException as e:
        assert False, f"Request to {url} failed: {e}"
    assert response.status_code == 401, f"Expected status code 401 but got {response.status_code}"
    
test_unauthenticated_access_get_auth_me_returns_401()