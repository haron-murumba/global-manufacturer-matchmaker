
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { customerRegister } from "@/lib/api";

export default function CustomerRegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister(event) {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const data = await customerRegister({
        fullName,
        email,
        password,
      });

      localStorage.setItem("customerToken", data.token);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="customer-registration-page">
      <section className="customer-registration-card">
        <Link href="/" className="registration-back-link">
          ← Back to Home
        </Link>

        <div className="registration-heading"><span className="registration-eyebrow">CUSTOMER ACCOUNT</span><h1>Create Your Customer Account</h1><p>Manage sourcing projects, connect with manufacturing partners and compare supplier quotations.</p></div>



        <div className="registration-information">
          <strong style={{ color: "#ffffff" }}>Creating a customer account?</strong>
          <br />
          This registration is for businesses sourcing products. Manufacturers
          must submit a separate company application for verification.
        </div>

        {error && (
          <p role="alert" style={{ color: "#ff8585" }}>
            {error}
          </p>
        )}

        <form className="customer-registration-form" onSubmit={handleRegister}>
          <label className="customer-registration-field">
            Full Name
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="customer-registration-input"
            />
          </label>

          <label className="customer-registration-field">
            Email Address
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="customer-registration-input"
            />
          </label>

          <label className="customer-registration-field">
            Password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="customer-registration-input"
            />
          </label>

          <label className="customer-registration-field">
            Confirm Password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="customer-registration-input"
            />
          </label>

          <button className="customer-registration-submit" type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="registration-signin">
          Already have a customer account?{" "}
          <Link href="/login">
            Sign In
          </Link>
        </p>

        <div className="registration-partner-link">
          Are you a manufacturer?
          <br />
          <Link href="/manufacturers">
            Apply as a Manufacturing Partner →
          </Link>
        </div>
      </section>
    </main>
  );
}
