  import {
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup
  } from "firebase/auth";

  import { auth } from "../lib/firebase.js";

  const form = document.querySelector("#login-form")!;
  const email = document.querySelector("#email") as HTMLInputElement;
  const password = document.querySelector("#password") as HTMLInputElement;
  const message = document.querySelector("#message")!;
  const loginBtn = document.querySelector("#login-btn") as HTMLButtonElement;
  const googleBtn = document.querySelector("#google-btn") as HTMLButtonElement;

  function showMessage(text: string) {
    message.textContent = text;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginBtn.disabled = true;
    showMessage("Sedang memeriksa akun...");

    try {
      await signInWithEmailAndPassword(
        auth,
        email.value,
        password.value
      );

      window.location.href = "/dashboard";
    } catch (error) {
      console.error("Firebase login error:", error); showMessage("Login gagal: " + ((error as any)?.code || "unknown"));
      loginBtn.disabled = false;
    }
  });

  googleBtn.addEventListener("click", async () => {
    googleBtn.disabled = true;
    showMessage("Menghubungkan akun Google...");

    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      window.location.href = "/dashboard";
    } catch (error) {
      showMessage("Login Google gagal. Silakan coba kembali.");
      googleBtn.disabled = false;
    }
  });
