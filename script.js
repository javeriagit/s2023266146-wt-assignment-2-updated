const form = document.getElementById("admissionForm");
const submitButton = document.getElementById("submitButton");
const resultSection = document.getElementById("resultSection");
const statusMessage = document.getElementById("statusMessage");
const jsonResponse = document.getElementById("jsonResponse");

const fieldRules = [
  { id: "fullName", errorId: "fullNameError" },
  { id: "rollNumber", errorId: "rollNumberError" },
  { id: "email", errorId: "emailError" },
  { id: "mobile", errorId: "mobileError" },
  { id: "dob", errorId: "dobError" },
  { id: "course", errorId: "courseError" },
  { id: "address", errorId: "addressError" },
  { id: "password", errorId: "passwordError" },
  { id: "confirmPassword", errorId: "confirmPasswordError" }
];

function showError(errorId, message) {
  document.getElementById(errorId).textContent = message;
}

function setFieldState(field, message = "") {
  const error = document.getElementById(`${field.id}Error`);
  if (error) error.textContent = message;
  field.classList.toggle("invalid", Boolean(message));
  field.classList.toggle("valid", !message && field.value.trim() !== "");
  field.setAttribute("aria-invalid", message ? "true" : "false");
}

function calculateAge(dateString) {
  if (!dateString) return -1;
  const today = new Date();
  const birthDate = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(birthDate.getTime()) || birthDate > today) return -1;

  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayNotReached =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate());
  if (birthdayNotReached) age--;
  return age;
}

function validateForm() {
  let isValid = true;
  const fullName = document.getElementById("fullName");
  const rollNumber = document.getElementById("rollNumber");
  const email = document.getElementById("email");
  const mobile = document.getElementById("mobile");
  const dob = document.getElementById("dob");
  const course = document.getElementById("course");
  const address = document.getElementById("address");
  const password = document.getElementById("password");
  const confirmPassword = document.getElementById("confirmPassword");
  const terms = document.getElementById("terms");

  const checks = [
    [fullName, /^[A-Za-z ]+$/.test(fullName.value.trim()) && fullName.value.trim() !== "", "Enter a name using letters and spaces only."],
    [rollNumber, /^\d+$/.test(rollNumber.value.trim()) && rollNumber.value.trim() !== "", "Enter your roll number using digits only."],
    [email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), "Enter a valid email address."],
    [mobile, /^\d{11}$/.test(mobile.value.trim()), "Enter exactly 11 digits, e.g. 03001234567."],
    [dob, calculateAge(dob.value) >= 16, "Select a valid date of birth. You must be at least 16 years old."],
    [course, course.value !== "", "Please select a course."],
    [address, address.value.trim().length >= 20, "Enter at least 20 characters."],
    [password, password.value.length >= 8, "Password must be at least 8 characters."],
    [confirmPassword, confirmPassword.value !== "" && confirmPassword.value === password.value, "Confirm password must match the password."]
  ];

  checks.forEach(([field, passed, message]) => {
    setFieldState(field, passed ? "" : message);
    if (!passed) isValid = false;
  });

  const selectedGender = form.querySelector('input[name="gender"]:checked');
  showError("genderError", selectedGender ? "" : "Please select a gender.");
  if (!selectedGender) isValid = false;

  const selectedInterests = [...form.querySelectorAll('input[name="interests"]:checked')];
  showError("interestsError", selectedInterests.length ? "" : "Select at least one interest or subject.");
  if (!selectedInterests.length) isValid = false;

  showError("termsError", terms.checked ? "" : "You must agree to the terms and conditions.");
  if (!terms.checked) isValid = false;

  return isValid;
}

function getApplicationData() {
  return {
    name: document.getElementById("fullName").value.trim(),
    rollNumber: document.getElementById("rollNumber").value.trim(),
    email: document.getElementById("email").value.trim(),
    mobile: document.getElementById("mobile").value.trim(),
    dateOfBirth: document.getElementById("dob").value,
    course: document.getElementById("course").value,
    gender: form.querySelector('input[name="gender"]:checked').value,
    interests: [...form.querySelectorAll('input[name="interests"]:checked')].map((item) => item.value),
    address: document.getElementById("address").value.trim(),
    password: document.getElementById("password").value,
    // Confirm-password is intentionally excluded from the submitted object.
    termsAccepted: document.getElementById("terms").checked
  };
}

function showStatus(message, type) {
  resultSection.hidden = false;
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validateForm()) {
    resultSection.hidden = true;
    const firstInvalid = form.querySelector(".invalid");
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  const applicationData = getApplicationData();
  submitButton.disabled = true;
  submitButton.textContent = "Submitting...";
  showStatus("Your application is being sent to the demo server…", "success");
  jsonResponse.textContent = "";

  try {
    const response = await fetch("https://jsonplaceholder.typicode.com/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(applicationData)
    });

    if (!response.ok) {
      throw new Error(`The server returned HTTP ${response.status}. Please try again.`);
    }

    const data = await response.json();
    showStatus(`Success! HTTP ${response.status} Created — the server accepted the demo POST request.`, "success");
    jsonResponse.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    showStatus(`Submission failed: ${error.message}. Check your internet connection and try again.`, "failure");
    jsonResponse.textContent = "";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Submit application";
  }
});

form.addEventListener("reset", () => {
  // Wait for the browser to reset input values before clearing validation styling.
  window.setTimeout(() => {
    fieldRules.forEach(({ id, errorId }) => {
      const field = document.getElementById(id);
      field.classList.remove("invalid", "valid");
      field.removeAttribute("aria-invalid");
      showError(errorId, "");
    });
    ["genderError", "interestsError", "termsError"].forEach((id) => showError(id, ""));
    resultSection.hidden = true;
    statusMessage.textContent = "";
    statusMessage.className = "status-message";
    jsonResponse.textContent = "{}";
  }, 0);
});

// Clear a field's previous error while the user edits it; full validation runs on Submit.
fieldRules.forEach(({ id }) => {
  const field = document.getElementById(id);
  field.addEventListener("input", () => {
    if (field.classList.contains("invalid")) setFieldState(field, "");
  });
  field.addEventListener("change", () => {
    if (field.classList.contains("invalid")) setFieldState(field, "");
  });
});
