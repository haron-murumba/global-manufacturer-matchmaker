"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api";
import styles from "./ContactForm.module.css";

const pageDetails = {
  "contact-us": {
    eyebrow: "GET IN TOUCH",
    title: "Send us a message",
    description:
      "Have a product sourcing question or need help getting started? Send our team a message.",
  },
  careers: {
    eyebrow: "CAREERS",
    title: "Join the GMM team",
    description:
      "Interested in working with Global Manufacturer Matchmaker? Send our HR team your enquiry.",
  },
  "clients-partners": {
    eyebrow: "CLIENTS & PARTNERS",
    title: "Let's work together",
    description:
      "Interested in partnering with GMM or exploring business opportunities? Contact our team.",
  },
  feedback: {
    eyebrow: "YOUR FEEDBACK",
    title: "Help us improve",
    description:
      "Share your experience, suggestions or feedback with the GMM team.",
  },
  "it-support": {
    eyebrow: "IT SUPPORT",
    title: "How can we help?",
    description:
      "Having a technical issue with GMM? Send our IT team the details so we can assist.",
  },
};

export default function ContactForm({ slug = "contact-us" }) {
  const details = pageDetails[slug] || pageDetails["contact-us"];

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
        body: JSON.stringify({
          ...form,
          pageSlug: slug,
        }),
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
        message:
          error.message || "Unable to send your message. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.contactSection}>
      <div className={styles.heading}>
        <span>{details.eyebrow}</span>
        <h2>{details.title}</h2>
        <p>{details.description}</p>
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
