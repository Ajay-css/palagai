
import {
  createUserWithEmailAndPassword,
  updateProfile,
  deleteUser,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { auth, db } from "./firebase.js";

// -------------------------------------
// DOM ELEMENTS
// -------------------------------------

const registerForm = document.getElementById("registerForm");

const nameInput = document.getElementById("name");
const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

const registerButton = document.getElementById("registerButton");
const registerButtonText = document.getElementById("registerButtonText");
const registerMessage = document.getElementById("registerMessage");

// -------------------------------------
// MESSAGE HANDLERS
// -------------------------------------

function showMessage(message, type = "error") {
  registerMessage.textContent = message;
  registerMessage.className = `auth-message ${type}`;
}

function hideMessage() {
  registerMessage.textContent = "";
  registerMessage.className = "auth-message hidden";
}

// -------------------------------------
// PASSWORD VISIBILITY
// -------------------------------------

document.querySelectorAll("[data-toggle-password]").forEach(button => {
  button.addEventListener("click", () => {
    const inputId = button.dataset.togglePassword;
    const input = document.getElementById(inputId);
    const icon = button.querySelector("[data-password-icon]");

    const showPassword = input.type === "password";
    input.type = showPassword ? "text" : "password";

    icon.setAttribute(
      "icon",
      showPassword
        ? "solar:eye-closed-linear"
        : "solar:eye-linear"
    );

    button.setAttribute(
      "aria-label",
      showPassword ? "Hide password" : "Show password"
    );
  });
});

// -------------------------------------
// FIREBASE ERROR HANDLER
// -------------------------------------

function getErrorMessage(error) {
  if (error.message === "USERNAME_ALREADY_EXISTS") {
    return "This username is already taken. Please choose another.";
  }

  switch (error.code) {
    case "auth/email-already-in-use":
      return "An account already exists with this email.";

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/weak-password":
      return "Your password is too weak. Use at least 8 characters.";

    case "auth/network-request-failed":
      return "Network error. Please check your internet connection.";

    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";

    case "permission-denied":
      return "Unable to save your profile. Please check Firestore rules.";

    default:
      return "Registration failed. Please try again.";
  }
}

// -------------------------------------
// REGISTER ACCOUNT
// -------------------------------------

registerForm.addEventListener("submit", async event => {
  event.preventDefault();
  hideMessage();

  const name = nameInput.value.trim();
  const username = usernameInput.value.trim().toLowerCase();
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  // Validation

  if (name.length < 2) {
    showMessage("Please enter your full name.");
    nameInput.focus();
    return;
  }

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    showMessage(
      "Username must be 3–20 characters and contain only letters, numbers or underscores."
    );
    usernameInput.focus();
    return;
  }

  if (password.length < 8) {
    showMessage("Password must contain at least 8 characters.");
    passwordInput.focus();
    return;
  }

  if (password !== confirmPassword) {
    showMessage("Passwords do not match.");
    confirmPasswordInput.focus();
    return;
  }

  registerButton.disabled = true;
  registerButtonText.textContent = "Creating account...";

  let newUser = null;
  let profileSaved = false;

  try {
    // Check username availability.

    const usernameRef = doc(db, "usernames", username);
    const usernameSnapshot = await getDoc(usernameRef);

    if (usernameSnapshot.exists()) {
      throw new Error("USERNAME_ALREADY_EXISTS");
    }

    // Create Firebase Authentication account.

    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    newUser = credential.user;

    // Set Firebase display name.

    await updateProfile(newUser, {
      displayName: name
    });

    // Save profile and username mapping atomically.

    await runTransaction(db, async transaction => {
      const userRef = doc(db, "users", newUser.uid);

      const existingUsername = await transaction.get(usernameRef);

      if (existingUsername.exists()) {
        throw new Error("USERNAME_ALREADY_EXISTS");
      }

      transaction.set(userRef, {
        uid: newUser.uid,
        name,
        username,
        email,
        createdAt: serverTimestamp()
      });

      transaction.set(usernameRef, {
        uid: newUser.uid
      });
    });

    profileSaved = true;

    showMessage(
      "Account created successfully! Redirecting...",
      "success"
    );

    registerButtonText.textContent = "Account created!";

    // Sign out after successful registration.

    try {
      await signOut(auth);
      window.location.replace("./login.html");
    } catch (signOutError) {
      console.error("Sign out error:", signOutError);
      // If sign-out fails, continue to the dashboard.
      window.location.replace("./index.html");
    }

  } catch (error) {
    console.error("Registration error:", error);

    // Clean up Auth account if profile creation failed.

    if (newUser && !profileSaved) {
      try {
        await deleteUser(newUser);
      } catch (cleanupError) {
        console.error("Account cleanup error:", cleanupError);
      }
    }

    showMessage(getErrorMessage(error));

    registerButton.disabled = false;
    registerButtonText.textContent = "Create account";
  }
});