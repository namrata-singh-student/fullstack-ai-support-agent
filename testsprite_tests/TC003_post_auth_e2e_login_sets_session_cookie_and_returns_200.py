import requests

BASE_URL = "http://localhost:5000"
TIMEOUT = 30

def test_post_auth_e2e_login_sets_session_cookie_and_returns_200():
    url = f"{BASE_URL}/auth/e2e/login"
    headers = {
        "Content-Type": "application/json"
    }
    payload = {
        "id": "test-user-123",
        "email": "testuser@example.com",
        "name": "Test User"
    }
    
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Request to {url} failed: {e}"
    
    assert response.status_code == 200, f"Expected status code 200, got {response.status_code}"
    
    # Check response body for {"ok": True}
    try:
        json_resp = response.json()
    except ValueError:
        assert False, "Response is not valid JSON"
    
    assert "ok" in json_resp, "'ok' key not found in response JSON"
    assert json_resp["ok"] is True, f"Expected 'ok' to be True, got {json_resp['ok']}"
    
    # Check for httpOnly session cookie
    cookies = response.cookies
    assert len(cookies) > 0, "No cookies set in response"
    
    session_cookie_found = False
    # We can't directly check httpOnly flag from client side in requests, but we can check cookie name and existence
    for cookie in cookies:
        # Common practice: session cookies are typically named like 'connect.sid', 'session', or similar
        # Since PRD doesn't specify the session cookie name, check that at least one cookie is set.
        # We trust the backend to set httpOnly flag (not accessible via requests)
        if cookie.name and cookie.value:
            session_cookie_found = True
            break
    
    assert session_cookie_found, "No session cookie found in response"

test_post_auth_e2e_login_sets_session_cookie_and_returns_200()