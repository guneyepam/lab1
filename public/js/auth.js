(function () {
  const ACCESS_TOKEN_KEY = "accessToken";

  function getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY) || "";
  }

  function setAccessToken(token) {
    if (token) {
      localStorage.setItem(ACCESS_TOKEN_KEY, token);
    }
  }

  function clearAccessToken() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }

  function showStatus(message, isError) {
    const statusEl = document.getElementById("status");
    if (!statusEl) {
      return;
    }
    statusEl.style.display = "block";
    statusEl.textContent = message;
    statusEl.classList.toggle("error", Boolean(isError));
  }

  async function apiRequest(path, options) {
    const accessToken = getAccessToken();
    const headers = {
      "Content-Type": "application/json",
      ...(options && options.headers ? options.headers : {}),
    };

    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const res = await fetch(path, {
      ...(options || {}),
      headers,
      credentials: "include",
    });

    const text = await res.text();
    const body = text ? JSON.parse(text) : null;

    if (!res.ok) {
      const error = new Error((body && body.message) || "Request failed");
      error.status = res.status;
      error.body = body;
      throw error;
    }

    return body;
  }

  async function tryRefresh() {
    const body = await apiRequest("/api/auth/refresh", {
      method: "POST",
    });
    setAccessToken(body.accessToken);
    return body;
  }

  async function fetchMeWithRefresh() {
    try {
      return await apiRequest("/api/auth/me", { method: "GET" });
    } catch (error) {
      if (error.status === 401) {
        await tryRefresh();
        return apiRequest("/api/auth/me", { method: "GET" });
      }
      throw error;
    }
  }

  function readForm(formEl) {
    const formData = new FormData(formEl);
    return Object.fromEntries(formData.entries());
  }

  const registerForm = document.getElementById("register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const body = await apiRequest("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(readForm(registerForm)),
        });
        setAccessToken(body.accessToken);
        showStatus("Registration successful. Redirecting to dashboard...");
        window.location.href = "/dashboard.html";
      } catch (error) {
        showStatus(error.message, true);
      }
    });
  }

  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const body = await apiRequest("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(readForm(loginForm)),
        });
        setAccessToken(body.accessToken);
        showStatus("Login successful. Redirecting to dashboard...");
        window.location.href = "/dashboard.html";
      } catch (error) {
        showStatus(error.message, true);
      }
    });
  }

  const forgotForm = document.getElementById("forgot-form");
  if (forgotForm) {
    forgotForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const body = await apiRequest("/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify(readForm(forgotForm)),
        });
        showStatus(body.message);
      } catch (error) {
        showStatus(error.message, true);
      }
    });
  }

  const resetForm = document.getElementById("reset-form");
  if (resetForm) {
    const params = new URLSearchParams(window.location.search);
    const tokenInput = document.getElementById("token");
    const emailInput = document.getElementById("email");

    const token = params.get("token");
    const email = params.get("email");
    if (token && tokenInput) {
      tokenInput.value = token;
    }
    if (email && emailInput) {
      emailInput.value = email;
    }

    resetForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const body = await apiRequest("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify(readForm(resetForm)),
        });
        showStatus(body.message);
      } catch (error) {
        showStatus(error.message, true);
      }
    });
  }

  const changePasswordForm = document.getElementById("change-password-form");
  if (changePasswordForm) {
    const meEl = document.getElementById("me");

    fetchMeWithRefresh()
      .then((body) => {
        meEl.textContent = `Logged in as: ${body.user.email}`;
      })
      .catch(() => {
        meEl.textContent = "Not authenticated. Redirecting to login...";
        window.location.href = "/login.html";
      });

    changePasswordForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const body = await apiRequest("/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify(readForm(changePasswordForm)),
        });
        clearAccessToken();
        showStatus(body.message);
        window.location.href = "/login.html";
      } catch (error) {
        showStatus(error.message, true);
      }
    });

    const refreshBtn = document.getElementById("refresh-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", async () => {
        try {
          await tryRefresh();
          const body = await apiRequest("/api/auth/me", { method: "GET" });
          meEl.textContent = `Logged in as: ${body.user.email}`;
          showStatus("Session refreshed.");
        } catch (error) {
          clearAccessToken();
          showStatus(error.message, true);
        }
      });
    }

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          await apiRequest("/api/auth/logout", { method: "POST" });
        } finally {
          clearAccessToken();
          window.location.href = "/login.html";
        }
      });
    }
  }
})();
