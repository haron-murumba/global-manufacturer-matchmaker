"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api";
import styles from "./ContactForm.module.css";

export default function ContactForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [status, setStatus] = useState({
    type: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    setSubmitting(true);

    try {
      const result = await apiRequest("/api/contact", {
        method: "POST",
        body: JSON.stringify(form),
        timeoutMs: 20000,
      });

      setStatus({
        type: "success",
        message: result.message || "Your message has been sent.",
      });

      setForm({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "Unable to send your message. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.contactSection}>
      <div className={styles.heading}>
        <span>GET IN TOUCH</span>
        <h2>Send us a message</h2>
        <p>
          Have a product sourcing question or need help getting started?
          Send our team a message.
        </p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.fieldGrid}>
          <label>
            Full name
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              maxLength={120}
              autoComplete="name"
              required
              placeholder="Your full name"
            />
          </label>

          <label>
            Email address
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              maxLength={254}
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          </label>
        </div>

        <label>
          Subject
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            maxLength={200}
            required
            placeholder="How can we help?"
          />
        </label>

        <label>
          Message
          <textarea
            name="message"
            value={form.message}
            onChange={handleChange}
            maxLength={5000}
            rows={7}
            required
            placeholder="Tell us about your enquiry..."
          />
        </label>

        {status.message && (
          <p
            className={
              status.type === "success" ? styles.success : styles.error
            }
            role="status"
          >
            {status.message}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Sending..." : "Send message"}
        </button>

        <small>
          Your information will only be used to respond to your enquiry.
        </small>
      </form>
    </section>
  );
}
