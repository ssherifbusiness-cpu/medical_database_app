"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./PatientPortal.module.css";
import PatientSummary from "@/app/components/afterVisitSummary/PatientSummary"; // patient version of after visit summary
import { getPortalData } from "./actions";

type Appointment = {
    id: number;
    scheduled_start_at: string;
    duration_minutes: number;
    appointment_type: string | null;
    location_room: string | null;
    status: string;
};

type PortalData = Awaited<ReturnType<typeof getPortalData>> & { loadedAt: number };

function formatDate(date: string) {
    return new Date(date).toLocaleString("en-US", {
        timeZone: "America/Chicago"
    });
}

function statusLabel(status: string) {
    return status === "checked_in" ? "Checked In" : status === "scheduled" ? "Scheduled" : status;
}

function AppointmentList({ items, empty }: { items: Appointment[]; empty: string }) {
    if (items.length === 0) return <p className={styles.mutedText}>{empty}</p>;

    return items.map((appointment) => (
        <div className={styles.row} key={appointment.id}>
            <div>
                <strong>{appointment.appointment_type || "General"} Appointment</strong>
                <div>{formatDate(appointment.scheduled_start_at)}</div>
                <p className={styles.mutedText}>
                    Room: {appointment.location_room || "Not assigned"} | Duration: {appointment.duration_minutes} minutes
                </p>
            </div>
            <span className={`checkin-status ${appointment.status === "checked_in" ? "status-checked-in" : "status-scheduled"}`}>
                {statusLabel(appointment.status)}
            </span>
        </div>
    ));
}

export default function PatientPortal() {
    const [data, setData] = useState<PortalData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [theme, setTheme] = useState<"light" | "dark" | undefined>(undefined);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;

        async function loadPortalData() {
            try {
                const response = await getPortalData();
                if (isMounted) setData({ ...response, loadedAt: Date.now() });
            } catch (err) {
                console.error("Failed to fetch portal data:", err);
                if (isMounted) setError("Unable to load portal data.");
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        loadPortalData();
        return () => {
            isMounted = false;
        };
    }, []);

    const handleToggleTheme = () => {
        if (!containerRef.current) return;
        const isCurrentlyDark = getComputedStyle(containerRef.current).colorScheme === "dark";
        setTheme(isCurrentlyDark ? "light" : "dark");
    };

    const patient = data?.patient;
    const appointments: Appointment[] = data?.appointments ?? [];
    const isUpcoming = (a: Appointment) =>
        a.status === "checked_in" ||
        (a.status === "scheduled" && new Date(a.scheduled_start_at).getTime() >= (data?.loadedAt ?? 0));
    const upcoming = appointments.filter(isUpcoming).reverse();
    const past = appointments.filter((a) => !isUpcoming(a));

    const details = [
        {
            label: "Date of birth",
            value: patient?.date_of_birth
                ? new Date(patient.date_of_birth).toLocaleDateString("en-US", { timeZone: "UTC" })
                : "Not provided"
        },
        { label: "Height", value: patient?.height_in != null ? `${patient.height_in} in` : "Not recorded yet" },
        { label: "Weight", value: patient?.weight_lb != null ? `${patient.weight_lb} lb` : "Not recorded yet" },
        {
            label: "Last measured",
            value: patient?.measurements_updated_at ? formatDate(patient.measurements_updated_at) : "Not recorded yet"
        }
    ];

    return (                                                                                    // Jacob S needs this as a locator.
        <div ref={containerRef} className={styles.container} data-theme={theme}>
            <div className={styles.content}>
                <main className={styles.main}>
                    <header className={styles.header}>
                        <PatientSummary />
                        <div>
                            <h1 className={styles.title}>
                                {patient?.first_name ? `Welcome back, ${patient.first_name}` : "Patient Portal"}
                            </h1>
                            <p className={styles.subtitle}>Health summary and recent records</p>
                        </div>
                        <button type="button" onClick={handleToggleTheme} className={styles.themeBtn}>
                            Toggle Theme
                        </button>
                    </header>

                    {error && <p role="alert">{error}</p>}

                    {loading && (
                        <div className="loading-track" role="status" aria-label="Loading portal data">
                            <div className="loading-bar" />
                        </div>
                    )}

                    {data && (
                        <>
                            <section className={styles.vitalsBar} aria-label="Patient Details">
                                {details.map(({ label, value }) => (
                                    <div key={label} className={styles.vitalItem}>
                                        <span className={styles.vitalLabel}>{label}</span>
                                        <strong>{value}</strong>
                                    </div>
                                ))}
                            </section>

                            <div className={styles.grid}>
                                <section className={styles.card}>
                                    <h2 className={styles.cardTitle}>Upcoming Appointment</h2>
                                    <AppointmentList items={upcoming} empty="No upcoming visits scheduled." />
                                </section>

                                <section className={styles.card}>
                                    <h2 className={styles.cardTitle}>Past Appointments</h2>
                                    <AppointmentList items={past} empty="No past appointments." />
                                </section>
                            </div>

                            <div className={styles.grid}>
                                <section className={styles.card}>
                                    <h2 className={styles.cardTitle}>Medications</h2>
                                    {data.medications.length === 0 && (
                                        <p className={styles.mutedText}>No medications on file.</p>
                                    )}
                                    {data.medications.map((medication) => (
                                        <div className={styles.row} key={medication.id}>
                                            <div>
                                                <div>{medication.name}</div>
                                                <span className={styles.mutedText}>
                                                    {[medication.dosage, medication.route, medication.frequency].filter(Boolean).join(" | ")}
                                                </span>
                                            </div>
                                            <span className={styles.tag}>{medication.status}</span>
                                        </div>
                                    ))}
                                </section>
                            </div>
                        </>
                    )}
                </main>
            </div>
        </div>
    );
}