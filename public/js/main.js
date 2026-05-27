// currentTrips holds the full list returned by the last API call so the
// search filter can re-render without making a new network request
let currentTrips = [];

// editingTripId is null when the add/edit modal is in "add" mode, or holds
// the trip_id of the trip currently being edited
let editingTripId = null;

// JWT / auth state helpers
// The JWT and user details are persisted in localStorage so the session survives 
// a page refresh without requiring a new login
function getToken() {
  return localStorage.getItem("authToken");
}

function saveAuth(token, username, isAdmin) {
  localStorage.setItem("authToken", token);
  localStorage.setItem("authUsername", username);
  localStorage.setItem("isAdmin", isAdmin ? "1" : "0");
}

function clearAuth() {
  localStorage.removeItem("authToken");
  localStorage.removeItem("authUsername");
  localStorage.removeItem("isAdmin");
}

function getUsername() {
  return localStorage.getItem("authUsername") || "";
}

function getIsAdmin() {
  return localStorage.getItem("isAdmin") === "1";
}

// Builds the headers object required by every protected API call
// The Bearer scheme is the standard way to send a JWT in an HTTP request
function authHeaders() {
  const token = getToken();
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

// Section visibility
// Only one of auth-section / app-section / admin-section is visible at a time
// The user-bar (username + logout) is shared between the regular and admin views
function showApp() {
  document.getElementById("auth-section").hidden = true;
  document.getElementById("user-bar").hidden = false;
  document.getElementById("app-section").hidden = false;
  document.getElementById("admin-section").hidden = true;

  const greeting = document.getElementById("user-greeting");
  if (greeting) {
    greeting.textContent = `Logged in as ${getUsername()}`;
  }
}

function showAdminView() {
  document.getElementById("auth-section").hidden = true;
  document.getElementById("user-bar").hidden = false;
  document.getElementById("app-section").hidden = true;
  document.getElementById("admin-section").hidden = false;

  const greeting = document.getElementById("user-greeting");
  if (greeting) {
    greeting.textContent = `Admin: ${getUsername()}`;
  }
}

function showAuth() {
  document.getElementById("auth-section").hidden = false;
  document.getElementById("user-bar").hidden = true;
  document.getElementById("app-section").hidden = true;
  document.getElementById("admin-section").hidden = true;
}

// Called whenever a 401 response is received — clears the invalid token and
// forces the user back to the login screen
function handleUnauthorized() {
  clearAuth();
  showAuth();
}

// Auth tab switching
function setupAuthTabs() {
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  if (!tabLogin || !tabRegister || !loginForm || !registerForm) {
    return;
  }

  // Toggle which form is visible and which tab appears active.
  tabLogin.addEventListener("click", () => {
    loginForm.hidden = false;
    registerForm.hidden = true;
    tabLogin.classList.add("auth-tab-active");
    tabRegister.classList.remove("auth-tab-active");
  });

  tabRegister.addEventListener("click", () => {
    registerForm.hidden = false;
    loginForm.hidden = true;
    tabRegister.classList.add("auth-tab-active");
    tabLogin.classList.remove("auth-tab-active");
  });
}

// Login

function setupLogin() {
  const loginBtn = document.getElementById("login-btn");
  const errorEl = document.getElementById("login-error");

  if (!loginBtn) {
    return;
  }

  const submit = async () => {
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    if (!username || !password) {
      errorEl.textContent = "Please enter username and password.";
      return;
    }

    errorEl.textContent = "";
    // Disable the button while the request is in flight to prevent double-submits
    loginBtn.disabled = true;

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        errorEl.textContent = data.error || "Login failed.";
        return;
      }

      // Persist the token and user details, then route to the correct view
      saveAuth(data.token, data.username, data.isAdmin);
      document.getElementById("login-username").value = "";
      document.getElementById("login-password").value = "";

      // Admin users see a read-only dashboard of all trips; regular users see
      // their own trip management view
      if (data.isAdmin) {
        showAdminView();
        await loadAdminBookings();
      } else {
        showApp();
        await loadCities();
        await loadBookings();
      }
    } catch {
      errorEl.textContent = "Could not connect to server.";
    } finally {
      loginBtn.disabled = false;
    }
  };

  loginBtn.addEventListener("click", submit);

  // Allow submitting the login form by pressing Enter in the password field
  document.getElementById("login-password").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      submit();
    }
  });
}

// Register

function setupRegister() {
  const registerBtn = document.getElementById("register-btn");
  const errorEl = document.getElementById("register-error");

  if (!registerBtn) {
    return;
  }

  const submit = async () => {
    const username = document.getElementById("reg-username").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;

    if (!username || !email || !password) {
      errorEl.textContent = "Please fill in all fields.";
      return;
    }

    // Enforce minimum password length on the client before sending to the server
    if (password.length < 8) {
      errorEl.textContent = "Password must be at least 8 characters.";
      return;
    }

    errorEl.textContent = "";
    registerBtn.disabled = true;

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        errorEl.textContent = data.error || "Registration failed.";
        return;
      }

      // The server returns a JWT immediately after registration so the user
      // doesn't need to log in again as a separate step
      saveAuth(data.token, data.username);
      document.getElementById("reg-username").value = "";
      document.getElementById("reg-email").value = "";
      document.getElementById("reg-password").value = "";
      showApp();
      await loadCities();
      await loadBookings();
    } catch {
      errorEl.textContent = "Could not connect to server.";
    } finally {
      registerBtn.disabled = false;
    }
  };

  registerBtn.addEventListener("click", submit);

  document.getElementById("reg-password").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      submit();
    }
  });
}

// Logout
function setupLogout() {
  const logoutBtn = document.getElementById("logout-btn");

  if (!logoutBtn) {
    return;
  }

  logoutBtn.addEventListener("click", () => {
    // Clear the token and cached trip data, then show the auth screen
    clearAuth();
    currentTrips = [];
    editingTripId = null;
    showAuth();
  });
}

// Formatting helpers
function formatDate(dateString) {
  const [year, month, day] = String(dateString).slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-AU");
}

function formatTime(timeString) {
  return timeString ? timeString.slice(0, 5) : "";
}

function toTimeInputValue(timeString) {
  return formatTime(timeString);
}

// View trip modal
function closeViewModal() {
  const viewModal = document.getElementById("view-modal");
  if (!viewModal) {
    return;
  }

  viewModal.classList.remove("is-open");
  viewModal.setAttribute("aria-hidden", "true");
}

function openViewModal(trip) {
  const viewModal = document.getElementById("view-modal");
  const detailAirlineReference = document.getElementById("detail-airline-reference");
  const detailOrigin = document.getElementById("detail-origin");
  const detailDestination = document.getElementById("detail-destination");
  const detailDate = document.getElementById("detail-date");
  const detailTime = document.getElementById("detail-time");
  const detailSeats = document.getElementById("detail-seats");

  if (
    !viewModal ||
    !detailAirlineReference ||
    !detailOrigin ||
    !detailDestination ||
    !detailDate ||
    !detailTime ||
    !detailSeats
  ) {
    return;
  }

  // Populate each detail field from the trip object
  detailAirlineReference.textContent = trip.airline_reference;
  detailOrigin.textContent = trip.origin_city;
  detailDestination.textContent = trip.destination_city;
  detailDate.textContent = formatDate(trip.date_of_departure);
  detailTime.textContent = formatTime(trip.departure_time);
  detailSeats.textContent = String(trip.seats_booked);

  // Store the trip ID on the modal element so the Edit button can look up
  // the full trip object from currentTrips when the user clicks it
  viewModal.dataset.tripId = String(trip.trip_id);

  viewModal.classList.add("is-open");
  viewModal.setAttribute("aria-hidden", "false");
}

// Delete trip

async function deleteTrip(tripId) {
  const response = await fetch(`/api/bookings/${tripId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (response.status === 401) {
    handleUnauthorized();
    throw new Error("Session expired.");
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    // Throw so the calling code (setupRowActions) can catch and show an alert
    throw new Error(data.error || `Server error: ${response.status}`);
  }
}

// Render trips
// Used by both loadBookings (full list) and filterAndRender (filtered by search)

function renderTrips(trips) {
  const tbody = document.getElementById("added-trips-body");
  if (!tbody) {
    return;
  }

  tbody.innerHTML = "";

  if (trips.length === 0) {
    // Show a different message depending on whether the empty result is due
    // to a search filter or simply no trips existing yet
    const searchInput = document.getElementById("trip-search");
    const hasQuery = searchInput && searchInput.value.trim().length > 0;
    tbody.innerHTML = `<tr><td colspan="8">${hasQuery ? "No trips match your search." : "No trips found."}</td></tr>`;
    return;
  }

  trips.forEach((booking) => {
    const row = document.createElement("tr");
    const viewCell = document.createElement("td");
    const deleteCell = document.createElement("td");
    const viewButton = document.createElement("button");
    const deleteButton = document.createElement("button");

    // The six data columns in display order
    const values = [
      booking.airline_reference,
      booking.origin_city,
      booking.destination_city,
      formatDate(booking.date_of_departure),
      formatTime(booking.departure_time),
      String(booking.seats_booked),
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    // data-action and data-trip-id are read by the delegated click handler in
    // setupRowActions to determine what to do when a button is clicked
    viewButton.type = "button";
    viewButton.className = "table-action-btn";
    viewButton.dataset.action = "view";
    viewButton.dataset.tripId = String(booking.trip_id);
    viewButton.textContent = "View";

    deleteButton.type = "button";
    deleteButton.className = "table-action-btn table-action-delete";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.tripId = String(booking.trip_id);
    deleteButton.textContent = "Delete";

    viewCell.appendChild(viewButton);
    deleteCell.appendChild(deleteButton);
    row.appendChild(viewCell);
    row.appendChild(deleteCell);

    tbody.appendChild(row);
  });
}

// Live search

// Reads the current search input, filters currentTrips in memory, and
// re-renders the table — no additional network request is needed
function filterAndRender() {
  const searchInput = document.getElementById("trip-search");
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

  if (!query) {
    renderTrips(currentTrips);
    return;
  }

  // Concatenate all visible column values into a single string so the query
  // only needs one .includes() check per row
  const filtered = currentTrips.filter((trip) => {
    const haystack = [
      trip.airline_reference,
      trip.origin_city,
      trip.destination_city,
      formatDate(trip.date_of_departure),
      formatTime(trip.departure_time),
      String(trip.seats_booked),
    ].join(" ").toLowerCase();

    return haystack.includes(query);
  });

  renderTrips(filtered);
}

function setupSearch() {
  const searchInput = document.getElementById("trip-search");
  if (!searchInput) {
    return;
  }
  searchInput.addEventListener("input", filterAndRender);
}

// Load bookings

async function loadBookings() {
  try {
    const response = await fetch("/api/bookings", {
      headers: authHeaders(),
    });

    if (response.status === 401) {
      handleUnauthorized();
      return;
    }

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    currentTrips = await response.json();

    // Re-apply the current search term after refreshing data so typing a query
    // and then saving/deleting a trip doesn't reset the filter
    filterAndRender();
  } catch (err) {
    console.error("Failed to load bookings:", err);
    const tbody = document.getElementById("added-trips-body");
    if (tbody) {
      tbody.innerHTML =
        '<tr><td colspan="8">Error loading trips. Is the server running?</td></tr>';
    }
  }
}

// Row actions

function setupRowActions() {
  const tbody = document.getElementById("added-trips-body");

  if (!tbody) {
    return;
  }

  // Single delegated listener on the tbody instead of attaching one per row.
  // This keeps working after renderTrips replaces the inner HTML
  tbody.addEventListener("click", async (event) => {
    const target = event.target;

    if (!(target instanceof HTMLButtonElement)) {
      return;
    }

    const action = target.dataset.action;
    const tripId = Number(target.dataset.tripId);

    if (!action || !Number.isInteger(tripId)) {
      return;
    }

    if (action === "view") {
      const trip = currentTrips.find((item) => item.trip_id === tripId);
      if (trip) {
        openViewModal(trip);
      }
      return;
    }

    if (action === "delete") {
      const shouldDelete = window.confirm("Delete this trip?");
      if (!shouldDelete) {
        return;
      }

      try {
        await deleteTrip(tripId);
        closeViewModal();
        await loadBookings();
      } catch (err) {
        console.error("Failed to delete trip:", err);
        window.alert("Could not delete trip. Try again.");
      }
    }
  });
}

// View modal setup

function setupViewModal() {
  const viewModal = document.getElementById("view-modal");
  const closeBtn = document.getElementById("view-modal-close-btn");
  const editBtn = document.getElementById("view-modal-edit-action");
  const closeActionBtn = document.getElementById("view-modal-close-action");

  if (!viewModal || !closeBtn || !closeActionBtn || !editBtn) {
    return;
  }

  closeBtn.addEventListener("click", closeViewModal);

  editBtn.addEventListener("click", () => {
    // Read the trip ID stored on the modal element when the view modal was opened
    const tripId = Number(viewModal.dataset.tripId);
    const trip = currentTrips.find((item) => item.trip_id === tripId);

    if (!trip) {
      window.alert("Trip not found.");
      return;
    }

    // Re-use the add/edit modal by pre-filling all fields with the trip's
    // current values and switching it into "edit" mode
    const modal = document.getElementById("add-modal");
    const modalTitle = document.getElementById("booking-modal-title");
    const saveBtn = document.getElementById("modal-save-btn");
    const airlineRefInput = document.getElementById("airline-reference");
    const originSelect = document.getElementById("origin-city");
    const destinationSelect = document.getElementById("destination-city");
    const departureDateInput = document.getElementById("departure-date");
    const departureTimeInput = document.getElementById("departure-time");
    const seatsBookedInput = document.getElementById("seats-booked");
    const errorMessage = document.getElementById("city-error");

    if (
      !modal ||
      !modalTitle ||
      !saveBtn ||
      !airlineRefInput ||
      !originSelect ||
      !destinationSelect ||
      !departureDateInput ||
      !departureTimeInput ||
      !seatsBookedInput
    ) {
      return;
    }

    airlineRefInput.value = trip.airline_reference;
    originSelect.value = String(trip.origin_id);
    destinationSelect.value = String(trip.destination_id);
    departureDateInput.value = trip.date_of_departure
      ? String(trip.date_of_departure).slice(0, 10)
      : "";
    departureTimeInput.value = toTimeInputValue(trip.departure_time);
    seatsBookedInput.value = String(trip.seats_booked);

    editingTripId = trip.trip_id;
    modalTitle.textContent = "Edit Trip";
    saveBtn.textContent = "UPDATE";

    if (errorMessage) {
      errorMessage.textContent = "";
    }

    closeViewModal();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  });

  closeActionBtn.addEventListener("click", closeViewModal);

  // Close the modal by clicking the backdrop behind the modal content
  viewModal.addEventListener("click", (event) => {
    if (event.target === viewModal) {
      closeViewModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && viewModal.classList.contains("is-open")) {
      closeViewModal();
    }
  });
}

// Load cities

async function loadCities() {
  const originSelect = document.getElementById("origin-city");
  const destinationSelect = document.getElementById("destination-city");

  if (!originSelect || !destinationSelect) {
    return;
  }

  // Check against calling this twice (e.g. after login and again on refresh)
  // which would append duplicate options to the dropdowns
  if (originSelect.options.length > 1) {
    return;
  }

  try {
    const response = await fetch("/api/cities", {
      headers: authHeaders(),
    });

    if (response.status === 401) {
      handleUnauthorized();
      return;
    }

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const cities = await response.json();

    const buildOption = (city) => {
      const option = document.createElement("option");
      option.value = city.city_id;
      option.textContent = `${city.city_name}, ${city.country}`;
      return option;
    };

    // Append the same city list to both the origin and destination dropdowns
    cities.forEach((city) => {
      originSelect.appendChild(buildOption(city));
      destinationSelect.appendChild(buildOption(city));
    });
  } catch (err) {
    console.error("Failed to load cities:", err);
  }
}

// City validation

function setupCityValidation() {
  const originSelect = document.getElementById("origin-city");
  const destinationSelect = document.getElementById("destination-city");
  const errorMessage = document.getElementById("city-error");
  const saveBtn = document.getElementById("modal-save-btn");

  if (!originSelect || !destinationSelect || !errorMessage || !saveBtn) {
    return;
  }

  const validate = () => {
    const origin = originSelect.value;
    const destination = destinationSelect.value;

    // Disable the save button and show an error if both dropdowns have the
    // same city selected
    if (origin && destination && origin === destination) {
      errorMessage.textContent = "Origin and destination must be different.";
      saveBtn.disabled = true;
      return;
    }

    errorMessage.textContent = "";
    saveBtn.disabled = false;
  };

  originSelect.addEventListener("change", validate);
  destinationSelect.addEventListener("change", validate);
  validate();
}

// Booking modal (add / edit)

function setupBookingModal() {
  const bookBtn = document.getElementById("add-trip-btn");
  const modal = document.getElementById("add-modal");
  const closeBtn = document.getElementById("modal-close-btn");
  const saveBtn = document.getElementById("modal-save-btn");
  const cancelBtn = document.getElementById("modal-cancel-btn");
  const airlineRefInput = document.getElementById("airline-reference");
  const originSelect = document.getElementById("origin-city");
  const destinationSelect = document.getElementById("destination-city");
  const departureDateInput = document.getElementById("departure-date");
  const departureTimeInput = document.getElementById("departure-time");
  const seatsBookedInput = document.getElementById("seats-booked");
  const errorMessage = document.getElementById("city-error");

  if (!bookBtn || !modal || !closeBtn || !saveBtn || !cancelBtn) {
    return;
  }

  const openModal = () => {
    const modalTitle = document.getElementById("booking-modal-title");
    saveBtn.textContent = "SAVE";
    editingTripId = null;
    if (modalTitle) {
      modalTitle.textContent = "Add a Trip";
    }

    // Clear all fields so previous input from an earlier add or edit session
    // does not carry over into a fresh add form
    if (airlineRefInput) airlineRefInput.value = "";
    if (originSelect) originSelect.value = "";
    if (destinationSelect) destinationSelect.value = "";
    if (departureDateInput) departureDateInput.value = "";
    if (departureTimeInput) departureTimeInput.value = "";
    if (seatsBookedInput) seatsBookedInput.value = "";
    if (errorMessage) errorMessage.textContent = "";

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  };

  const closeModal = () => {
    const modalTitle = document.getElementById("booking-modal-title");

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");

    if (modalTitle) {
      modalTitle.textContent = "Add a Trip";
    }

    saveBtn.textContent = "SAVE";
    editingTripId = null;
  };

  const submitBooking = async () => {
    if (
      !airlineRefInput ||
      !originSelect ||
      !destinationSelect ||
      !departureDateInput ||
      !departureTimeInput ||
      !seatsBookedInput
    ) {
      return;
    }

    const airlineReference = airlineRefInput.value.trim();
    const originId = originSelect.value;
    const destinationId = destinationSelect.value;
    const departureDate = departureDateInput.value;
    const departureTime = departureTimeInput.value;
    const seatsBooked = Number(seatsBookedInput.value);

    // Client-side validation
    if (!airlineReference || !originId || !destinationId || !departureDate || !departureTime) {
      if (errorMessage) {
        errorMessage.textContent = "Please complete all fields.";
      }
      return;
    }

    if (!Number.isInteger(seatsBooked) || seatsBooked < 1) {
      if (errorMessage) {
        errorMessage.textContent = "Seats booked must be 1 or more.";
      }
      return;
    }

    if (originId === destinationId) {
      if (errorMessage) {
        errorMessage.textContent = "Origin and destination must be different.";
      }
      return;
    }

    try {
      // editingTripId being set means we are updating an existing trip
      // otherwise we are creating a new one
      const isEdit = Number.isInteger(editingTripId);
      const response = await fetch(
        isEdit ? `/api/bookings/${editingTripId}` : "/api/bookings",
        {
          method: isEdit ? "PUT" : "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            airline_reference: airlineReference,
            origin_id: Number(originId),
            destination_id: Number(destinationId),
            departure_date: departureDate,
            departure_time: departureTime,
            seats_booked: seatsBooked,
          }),
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      if (errorMessage) {
        errorMessage.textContent = "";
      }

      closeModal();
      // Refresh the table so the new or updated trip appears immediately
      await loadBookings();
    } catch (err) {
      console.error("Failed to save booking:", err);
      if (errorMessage) {
        errorMessage.textContent = err.message || "Could not save booking. Try again.";
      }
    }
  };

  bookBtn.addEventListener("click", openModal);
  closeBtn.addEventListener("click", closeModal);
  saveBtn.addEventListener("click", submitBooking);
  cancelBtn.addEventListener("click", closeModal);

  // Close by clicking the backdrop
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });
}

// Admin view
// The admin dashboard mirrors the user trip list but shows every trip from
// every user and includes a username column

let currentAdminTrips = [];

function renderAdminTrips(trips) {
  const tbody = document.getElementById("admin-trips-body");
  if (!tbody) {
    return;
  }

  tbody.innerHTML = "";

  if (trips.length === 0) {
    const searchInput = document.getElementById("admin-search");
    const hasQuery = searchInput && searchInput.value.trim().length > 0;
    tbody.innerHTML = `<tr><td colspan="7">${hasQuery ? "No trips match your search." : "No trips found."}</td></tr>`;
    return;
  }

  trips.forEach((trip) => {
    const row = document.createElement("tr");

    const values = [
      trip.username,
      trip.airline_reference,
      trip.origin_city,
      trip.destination_city,
      formatDate(trip.date_of_departure),
      formatTime(trip.departure_time),
      String(trip.seats_booked),
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    tbody.appendChild(row);
  });
}

// Same pattern as filterAndRender for the user table, extended to also match
// on the username column
function filterAndRenderAdmin() {
  const searchInput = document.getElementById("admin-search");
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

  if (!query) {
    renderAdminTrips(currentAdminTrips);
    return;
  }

  const filtered = currentAdminTrips.filter((trip) => {
    const haystack = [
      trip.username,
      trip.airline_reference,
      trip.origin_city,
      trip.destination_city,
      formatDate(trip.date_of_departure),
      formatTime(trip.departure_time),
      String(trip.seats_booked),
    ].join(" ").toLowerCase();

    return haystack.includes(query);
  });

  renderAdminTrips(filtered);
}

function setupAdminSearch() {
  const searchInput = document.getElementById("admin-search");
  if (!searchInput) {
    return;
  }
  searchInput.addEventListener("input", filterAndRenderAdmin);
}

async function loadAdminBookings() {
  try {
    const response = await fetch("/api/admin/bookings", {
      headers: authHeaders(),
    });

    // 401 means the token is invalid or expired; 403 means the account is not
    // an admin. Both cases should return to the login screen.
    if (response.status === 401 || response.status === 403) {
      handleUnauthorized();
      return;
    }

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    currentAdminTrips = await response.json();
    filterAndRenderAdmin();
  } catch (err) {
    console.error("Failed to load admin bookings:", err);
    const tbody = document.getElementById("admin-trips-body");
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="7">Error loading trips. Is the server running?</td></tr>';
    }
  }
}

// Init

document.addEventListener("DOMContentLoaded", () => {
  setupAuthTabs();
  setupLogin();
  setupRegister();
  setupLogout();
  setupSearch();
  setupAdminSearch();
  setupCityValidation();
  setupBookingModal();
  setupRowActions();
  setupViewModal();

  // If a token is already stored (e.g. page refresh), skip the login screen
  // and restore the appropriate view directly
  if (getToken()) {
    if (getIsAdmin()) {
      showAdminView();
      loadAdminBookings();
    } else {
      showApp();
      loadCities();
      loadBookings();
    }
  } else {
    showAuth();
  }
});
