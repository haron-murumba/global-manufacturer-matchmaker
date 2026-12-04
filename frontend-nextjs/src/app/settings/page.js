"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCustomerProfile } from "@/lib/api";
import styles from "./settings.module.css";

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function SettingsPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const result = await getCustomerProfile(token);
        if (active) setCustomer(result.customer);
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load your account details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  const initials = customer?.fullName
    ? customer.fullName
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "CU";

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/dashboard" className={styles.backLink}>
          ← Back to dashboard
        </Link>

        <header className={styles.header}>
          <div>
            <span className={styles.eyebrow}>ACCOUNT MANAGEMENT</span>
            <h1>Settings</h1>
            <p>View your account information and manage account security.</p>
          </div>
          <div className={styles.headerIcon}>⚙</div>
        </header>

        {loading ? (
          <div className={styles.message}>Loading your account details…</div>
        ) : error ? (
          <div className={styles.error}>
            <strong>We couldn&apos;t load your account.</strong>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        ) : customer ? (
          <>
            <section className={styles.card}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>Personal information</h2>
                  <p>Your registered customer account details.</p>
                </div>
                <span className={styles.status}>Active session</span>
              </div>

              <div className={styles.identity}>
                <div className={styles.avatar}>{initials}</div>
                <div>
                  <strong>{customer.fullName}</strong>
                  <span>GMM Customer</span>
                </div>
              </div>

              <div className={styles.details}>
                <div className={styles.detail}>
                  <span>Full name</span>
                  <strong>{customer.fullName || "Not available"}</strong>
                </div>
                <div className={styles.detail}>
                  <span>Email address</span>
                  <strong>{customer.email || "Not available"}</strong>
                </div>
                <div className={styles.detail}>
                  <span>Account type</span>
                  <strong>Customer</strong>
                </div>
                <div className={styles.detail}>
                  <span>Member since</span>
                  <strong>{formatDate(customer.createdAt)}</strong>
                </div>
              </div>

              <p className={styles.note}>
                Profile details are currently read-only. Profile editing will
                be enabled when secure account-update functionality is available.
              </p>
            </section>

            <section className={styles.card}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>Account security</h2>
                  <p>Keep your account access secure.</p>
                </div>
                <span className={styles.securityIcon}>◆</span>
              </div>

              <div className={styles.securityRow}>
                <div>
                  <strong>Password</strong>
                  <p>
                    Use the secure password-reset process to choose a new
                    password for your account.
                  </p>
                </div>
                <Link href="/forgot-password" className={styles.action}>
                  Reset password →
                </Link>
              </div>
            </section>

            <section className={styles.card}>
              <h2>More account help</h2>
              <p className={styles.description}>
                Need help using GMM or understanding your sourcing workflow?
              </p>
              <Link href="/help" className={styles.helpLink}>
                Visit the Help Center →
              </Link>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}

