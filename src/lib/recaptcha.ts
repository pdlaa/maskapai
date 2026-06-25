const RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY || "";

export async function verifyReCaptcha(token: string): Promise<boolean> {
  // If the secret key is not set, or we use the testing bypass token, return true.
  // Wait, for testing / development: Google provides test keys where verification always succeeds.
  // If we are in dev and use standard test keys, we can call the API or return true if it matches the test key.
  if (!token) return false;
  if (!RECAPTCHA_SECRET_KEY) {
    console.warn("reCAPTCHA Secret Key is missing. Bypassing verification.");
    return true;
  }

  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `secret=${encodeURIComponent(RECAPTCHA_SECRET_KEY)}&response=${encodeURIComponent(token)}`,
    });

    const data = await response.json();
    return !!data.success;
  } catch (error) {
    console.error("reCAPTCHA validation error:", error);
    return false;
  }
}
