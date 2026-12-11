
/* =================================
   MARVÉA — PIN SECURITY SYSTEM
================================= */

const PIN_STORAGE_KEY = "marvea_pin_v2";
const BACKGROUND_GRACE_MS = 60 * 1000;

let pinUnlocked = false;
let pinBusy = false;
let securityInitialized = false;

let enteredPin = "";
let firstPin = "";
let pinMode = "enter";

let backgroundLockTimer = null;
let backgroundDeadline = null;


/* =================================
   PIN HASHING
================================= */

function pinToBase64(bytes) {
  return btoa(
    String.fromCharCode(...new Uint8Array(bytes))
  );
}

function pinFromBase64(value) {
  return Uint8Array.from(
    atob(value),
    char => char.charCodeAt(0)
  );
}

async function hashPin(pin, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 150000,
      hash: "SHA-256"
    },
    material,
    256
  );

  return pinToBase64(hash);
}

async function saveNewPin(pin) {
  const salt = crypto.getRandomValues(
    new Uint8Array(16)
  );

  const hash = await hashPin(pin, salt);

  localStorage.setItem(
    PIN_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      salt: pinToBase64(salt),
      hash
    })
  );

  return true;
}

async function verifyPin(pin) {
  const saved = localStorage.getItem(PIN_STORAGE_KEY);

  if (!saved) return false;

  const record = JSON.parse(saved);

  const salt = pinFromBase64(record.salt);
  const hash = await hashPin(pin, salt);

  return hash === record.hash;
}


/* =================================
   SECURITY SCREEN
================================= */

function securityElement(id) {
  return document.getElementById(id);
}

function showSecureScreen() {
  const screen = securityElement("pinScreen");

  if (screen) screen.style.display = "flex";
}

function hideSecureScreen() {
  const screen = securityElement("pinScreen");

  if (screen) screen.style.display = "none";
}

function showSecureMessage(title, message) {
  const titleElement = securityElement("securityTitle");
  const messageElement = securityElement("securityMessage");

  if (titleElement) titleElement.textContent = title;
  if (messageElement) messageElement.textContent = message;

  clearSecurityError();
}

function showSecurityError(message) {
  const error = securityElement("securityError");

  if (error) error.textContent = message;
}

function clearSecurityError() {
  const error = securityElement("securityError");

  if (error) error.textContent = "";
}

function updateForgotPinVisibility() {
  const button = securityElement("forgotPinBtn");

  if (button) {
    button.hidden = pinMode !== "enter";
  }
}


/* =================================
   FORGOT PIN
================================= */

function forgotPin() {
  if (pinBusy || pinUnlocked) return;
  if (pinMode !== "enter") return;

  const confirmed = window.confirm(
    "Reset your MARVÉA PIN?\n\n" +
    "You will create a new 4-digit PIN."
  );

  if (!confirmed) return;

  firstPin = "";
  pinMode = "create";

  clearEnteredPin();

  showSecureMessage(
    "Create a new PIN",
    "Choose your new 4-digit PIN."
  );

  updateForgotPinVisibility();
}

window.forgotPin = forgotPin;


/* =================================
   PIN DISPLAY
================================= */

function updatePinDots() {
  const dots = securityElement("pinDots");

  if (!dots) return;

  [...dots.children].forEach((dot, index) => {
    dot.classList.toggle(
      "filled",
      index < enteredPin.length
    );
  });
}

function clearEnteredPin() {
  enteredPin = "";
  updatePinDots();
}

function showPinPanel() {
  const pinPanel = securityElement("pinPanel");
  const passphrasePanel = securityElement("passphrasePanel");

  if (pinPanel) pinPanel.hidden = false;
  if (passphrasePanel) passphrasePanel.hidden = true;

  clearEnteredPin();
}


/* =================================
   INITIAL SECURITY FLOW
================================= */

async function initializeMarveaSecurity() {
  if (securityInitialized || pinBusy) return;

  securityInitialized = true;

  showSecureScreen();
  showPinPanel();

  const savedPin = localStorage.getItem(PIN_STORAGE_KEY);

  if (!savedPin) {
    pinMode = "create";

    showSecureMessage(
      "Create your PIN",
      "Choose a 4-digit PIN."
    );

    updateForgotPinVisibility();
    return;
  }

  pinMode = "enter";

  showSecureMessage(
    "Welcome back.",
    "Enter your PIN to continue."
  );

  updateForgotPinVisibility();
}


/* =================================
   PIN KEYPAD
================================= */

async function handlePinInput(digit) {
  if (
    pinBusy ||
    enteredPin.length >= 4 ||
    !/^\d$/.test(String(digit))
  ) {
    return;
  }

  enteredPin += String(digit);
  updatePinDots();

  if (enteredPin.length === 4) {
    await processEnteredPin();
  }
}

function deletePinDigit() {
  if (pinBusy) return;

  enteredPin = enteredPin.slice(0, -1);
  updatePinDots();
}

function clearPinDigits() {
  if (pinBusy) return;

  clearEnteredPin();
}


/* =================================
   PROCESS PIN
================================= */

async function processEnteredPin() {
  if (pinBusy) return;

  pinBusy = true;

  const pin = enteredPin;

  try {

    /* CREATE NEW PIN */
    if (pinMode === "create") {
      firstPin = pin;
      pinMode = "confirm";

      clearEnteredPin();

      showSecureMessage(
        "Confirm your PIN",
        "Enter your new 4-digit PIN again."
      );

      updateForgotPinVisibility();
      return;
    }

    /* CONFIRM NEW PIN */
    if (pinMode === "confirm") {

      if (pin !== firstPin) {
        firstPin = "";
        pinMode = "create";

        clearEnteredPin();

        showSecureMessage(
          "Create a new PIN",
          "The PINs did not match. Try again."
        );

        showSecurityError(
          "Please enter your PIN again."
        );

        updateForgotPinVisibility();
        return;
      }

      const saved = await saveNewPin(pin);

      if (!saved) {
        throw new Error("Unable to save PIN.");
      }

      firstPin = "";
      clearEnteredPin();

      await continueAfterPin();
      return;
    }

    /* VERIFY EXISTING PIN */
    const valid = await verifyPin(pin);

    if (!valid) {
      clearEnteredPin();

      showSecurityError(
        "Incorrect PIN. Try again."
      );

      return;
    }

    clearEnteredPin();

    await continueAfterPin();

  } catch (error) {

    console.error("MARVÉA PIN error:", error);

    clearEnteredPin();

    window.alert(
      "PIN ERROR: " + String(error)
    );

  } finally {
    pinBusy = false;
  }

} // IMPORTANT: closes processEnteredPin()


/* =================================
   AFTER PIN
================================= */

async function continueAfterPin() {
  await finishSecuritySetup();
}


/* =================================
   FINISH UNLOCK
================================= */

async function finishSecuritySetup() {
  const started = startMarveaApp();

  if (!started) {
    showSecurityError(
      "Unable to open MARVÉA. Please try again."
    );

    return;
  }

  clearBackgroundLock();

  pinUnlocked = true;
  securityInitialized = true;

  hideSecureScreen();
}


/* =================================
   BACKGROUND LOCK TIMER
================================= */

function clearBackgroundLock() {
  if (backgroundLockTimer !== null) {
    clearTimeout(backgroundLockTimer);
  }

  backgroundLockTimer = null;
  backgroundDeadline = null;
}

function lockMarveaNow() {
  clearBackgroundLock();

  if (!pinUnlocked) return;

  pinUnlocked = false;

  lockVault();

  clearEnteredPin();

  securityInitialized = false;
  pinMode = "enter";
  firstPin = "";

  showSecureScreen();
  showPinPanel();
  updateForgotPinVisibility();
}

function startBackgroundLock() {
  if (!pinUnlocked) return;

  if (backgroundDeadline !== null) return;

  backgroundDeadline = Date.now() + BACKGROUND_GRACE_MS;

  backgroundLockTimer = setTimeout(() => {
    if (!document.hidden) {
      clearBackgroundLock();
      return;
    }

    const remaining = backgroundDeadline - Date.now();

    if (remaining > 0) {
      backgroundLockTimer = setTimeout(
        lockMarveaNow,
        remaining
      );

      return;
    }

    lockMarveaNow();

  }, BACKGROUND_GRACE_MS);
}

function handleAppVisibility() {
  if (document.hidden) {
    startBackgroundLock();
    return;
  }

  if (backgroundDeadline !== null) {
    const expired = Date.now() >= backgroundDeadline;

    if (expired) {
      lockMarveaNow();
    } else {
      clearBackgroundLock();
    }
  }

  if (!pinUnlocked) {
    initializeMarveaSecurity();
  }
}


/* =================================
   EVENT LISTENERS
================================= */

function initializePinListeners() {
  const keypad = document.querySelector(".pin-keypad");

  if (keypad) {
    keypad.addEventListener("click", event => {
      const digitButton = event.target.closest("[data-digit]");
      const deleteButton = event.target.closest('[data-action="delete"]');
      const clearButton = event.target.closest('[data-action="clear"]');

      if (digitButton) {
        handlePinInput(digitButton.dataset.digit);
      }

      if (deleteButton) {
        deletePinDigit();
      }

      if (clearButton) {
        clearPinDigits();
      }
    });
  }

  initializeMarveaSecurity();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializePinListeners
  );
} else {
  initializePinListeners();
}

document.addEventListener(
  "visibilitychange",
  handleAppVisibility
);

window.forgotPin = forgotPin;

console.log("MARVÉA PIN FILE LOADED");
console.log("FORGOT PIN:", typeof window.forgotPin);
