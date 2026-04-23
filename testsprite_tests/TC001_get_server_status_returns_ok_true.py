import requests

def test_get_server_status_returns_ok_true():
    base_url = "http://localhost:5000"
    url = f"{base_url}/status"
    headers = {
        "Accept": "application/json"
    }
    try:
        response = requests.get(url, headers=headers, timeout=30)
        response.raise_for_status()  # will raise HTTPError for bad HTTP status codes
        json_data = response.json()
        assert response.status_code == 200, f"Expected status code 200 but got {response.status_code}"
        assert isinstance(json_data, dict), f"Response JSON is not a dict but {type(json_data)}"
        assert "ok" in json_data, "'ok' key not found in response JSON"
        assert json_data["ok"] is True, f"Expected 'ok' to be True but got {json_data['ok']}"
    except requests.RequestException as e:
        raise AssertionError(f"Request to {url} failed: {e}")

test_get_server_status_returns_ok_true()