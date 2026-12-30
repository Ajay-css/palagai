
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import { auth } from "./firebase.js";


// =================================
// DOM ELEMENTS
// =================================

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const loginButton = document.getElementById("loginButton");
const loginButtonText = document.getElementById("loginButtonText");

const togglePassword = document.getElementById("togglePassword");
const passwordIcon = document.getElementById("passwordIcon");

const forgotPassword = document.getElementById("forgotPassword");
const authMessage = document.getElementById("authMessage");


// =================================
// MESSAGE HANDLER
// =================================

function showMessage(message, type = "error") {
  authMessage.textContent = message;
  authMessage.className = `auth-message ${type}`;
}

function hideMessage() {
  authMessage.textContent = "";
  authMessage.className = "auth-message hidden";
}


// =================================
// FIREBASE ERROR MESSAGES
// =================================

function getErrorMessage(error) {
  switch (error.code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/user-not-found":
      return "No account found with this email address.";

    case "auth/wrong-password":
      return "Incorrect password. Please try again.";

    case "auth/invalid-credential":
      return "Invalid email or password.";

    case "auth/user-disabled":
      return "This account has been disabled.";

    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";

    case "auth/network-request-failed":
      return "Network error. Check your internet connection.";

    default:
      return "Something went wrong. Please try again.";
  }
}


// =================================
// CHECK EXISTING LOGIN
// =================================

onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.replace("./index.html");
  }
});


// =================================
// SHOW / HIDE PASSWORD
// =================================

togglePassword.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";

  passwordInput.type = isPassword ? "text" : "password";

  passwordIcon.setAttribute(
    "icon",
    isPassword
      ? "solar:eye-closed-linear"
      : "solar:eye-linear"
  );

  togglePassword.setAttribute(
    "aria-label",
    isPassword ? "Hide password" : "Show password"
  );
});


// =================================
// LOGIN
// =================================

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  hideMessage();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showMessage("Please enter your email and password.");
    return;
  }

  loginButton.disabled = true;
  loginButtonText.textContent = "Signing in...";

  try {
    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    showMessage("Login successful! Redirecting...", "success");

    window.location.replace("./index.html");

  } catch (error) {
    showMessage(getErrorMessage(error));

    loginButton.disabled = false;
    loginButtonText.textContent = "Sign in";
  }
});


// =================================
// FORGOT PASSWORD
// =================================

forgotPassword.addEventListener("click", async () => {
  hideMessage();

  const email = emailInput.value.trim();

  if (!email) {
    showMessage("Enter your email address first.");
    emailInput.focus();
    return;
  }

  forgotPassword.disabled = true;
  forgotPassword.textContent = "Sending...";

  try {
    await sendPasswordResetEmail(auth, email);

    showMessage(
      "Password reset link sent. Please check your inbox.",
      "success"
    );

  } catch (error) {
    showMessage(getErrorMessage(error));

  } finally {
    forgotPassword.disabled = false;
    forgotPassword.textContent = "Forgot password?";
  }
});