import requests

BASE_URL = "http://localhost:5000"
TIMEOUT = 30

def test_authenticated_get_auth_me_returns_user_info():
    session = requests.Session()
    login_url = f"{BASE_URL}/auth/e2e/login"
    auth_me_url = f"{BASE_URL}/auth/me"
    test_user = {
        "id": "test-user-123",
        "email": "testuser@example.com",
        "name": "Test User"
    }

    try:
        # Perform E2E login to obtain session cookie
        login_response = session.post(login_url, json=test_user, timeout=TIMEOUT)
        assert login_response.status_code == 200, f"Login failed with status {login_response.status_code}"
        login_json = login_response.json()
        assert login_json.get("ok") is True, "Login response does not contain ok: true"
        # Verify that session cookie is set by checking cookies in session
        cookies = session.cookies.get_dict()
        assert any(cookie for cookie in cookies), "No session cookies found after login"

        # Use the authenticated session to get user info
        auth_me_response = session.get(auth_me_url, timeout=TIMEOUT)
        assert auth_me_response.status_code == 200, f"GET /auth/me failed with status {auth_me_response.status_code}"
        response_json = auth_me_response.json()
        user = response_json.get("user")
        assert user is not None, "Response JSON does not contain 'user'"
        assert user.get("id") == test_user["id"], f"User ID mismatch: expected {test_user['id']}, got {user.get('id')}"
        assert user.get("email") == test_user["email"], f"User email mismatch: expected {test_user['email']}, got {user.get('email')}"
        assert user.get("name") == test_user["name"], f"User name mismatch: expected {test_user['name']}, got {user.get('name')}"
    finally:
        # Cleanup: logout or delete session if such API available (not specified)
        # Since no logout/delete API documented, skip cleanup
        session.close()

test_authenticated_get_auth_me_returns_user_info()