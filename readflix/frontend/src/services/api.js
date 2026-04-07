// frontend/src/services/api.js
export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const response = await fetch(`http://localhost:5000/api${endpoint}`, {
    ...options,
    headers,
  });
  if (!response.ok) {
    const error = new Error(`API request failed: ${response.status}`);
    error.status = response.status;
    // Спроба отримати текст помилки з відповіді
    try {
      const data = await response.json();
      error.message = data.message || error.message;
    } catch (e) {}
    throw error;
  }
  return response.json();
}