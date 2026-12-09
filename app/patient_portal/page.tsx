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
        timeZone: "America/Chicago",
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}

function chicagoDay(date: number | string) {
    return new Date(date).toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
}

function capitalize(text: string) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function describe(appointment: Appointment) {
    const status = appointment.status === "checked_in" ? "Checked in" : capitalize(appointment.status);
    const room = appointment.location_room ? `Room ${appointment.location_room}` : "";

    return [capitalize(appointment.appointment_type || "General"), `${appointment.duration_minutes} minutes`, room, status]
        .filter(Boolean)
        .join(", ");
}

function VisitList({ items }: { items: Appointment[] }) {
    return (
        <ul className={styles.list}>
            {items.map((appointment) => (
                <li className={styles.item} key={appointment.id}>
                    <div>{formatDate(appointment.scheduled_start_at)}</div>
                    <p className={styles.mutedText}>{describe(appointment)}</p>
                </li>
            ))}
        </ul>
    );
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
    const now = data?.loadedAt ?? 0;
    const isUpcoming = (a: Appointment) =>
        a.status === "checked_in"
            ? chicagoDay(a.scheduled_start_at) >= chicagoDay(now)
            : a.status === "scheduled" && new Date(a.scheduled_start_at).getTime() >= now;
    const [next, ...later] = appointments.filter(isUpcoming).reverse();
    const earlier = appointments.filter((a) => !isUpcoming(a));

    return (                                                                                    // Jacob S needs this as a locator.
        <div ref={containerRef} className={styles.container} data-theme={theme}>
            <div className={styles.content}>
                <main className={`${styles.main} ${styles.column}`}>
                    <header className={styles.header}>
                        <h1 className={styles.title}>
                            {!data ? "Your visits" : next
                                ? `Your next visit is ${formatDate(next.scheduled_start_at)}.`
                                : "You have no upcoming visits."}
                        </h1>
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
                            {next && <p>{describe(next)}</p>}

                            {later.length > 0 && (
                                <section className={styles.section}>
                                    <h2 className={styles.cardTitle}>After that</h2>
                                    <VisitList items={later} />
                                </section>
                            )}

                            <section className={styles.section}>
                                <h2 className={styles.cardTitle}>Medications</h2>
                                {data.medications.length === 0 && (
                                    <p className={styles.mutedText}>No medications on file.</p>
                                )}
                                <ul className={styles.list}>
                                    {data.medications.map((medication) => (
                                        <li className={styles.item} key={medication.id}>
                                            <div>
                                                {[medication.name, medication.dosage].filter(Boolean).join(", ")}
                                                {medication.status && medication.status.toLowerCase() !== "active"
                                                    ? ` (${medication.status})`
                                                    : ""}
                                            </div>
                                            <p className={styles.mutedText}>
                                                {capitalize([medication.route, medication.frequency].filter(Boolean).join(", "))}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            </section>

                            <section className={styles.section}>
                                <h2 className={styles.cardTitle}>Past and other visits</h2>
                                {earlier.length > 0
                                    ? <VisitList items={earlier} />
                                    : <p className={styles.mutedText}>None yet.</p>}
                            </section>
                        </>
                    )}

                    <section className={styles.section}>
                        <PatientSummary />
                    </section>

                    {patient && (
                        <section className={styles.section}>
                            <h2 className={styles.cardTitle}>Your details</h2>
                            {patient.date_of_birth && (
                                <p>Born {new Date(patient.date_of_birth).toLocaleDateString("en-US", { timeZone: "UTC" })}</p>
                            )}
                            {patient.height_in != null && <p>Height: {patient.height_in} in</p>}
                            {patient.weight_lb != null && <p>Weight: {patient.weight_lb} lb</p>}
                            <p className={styles.mutedText}>
                                {patient.measurements_updated_at
                                    ? `Last measured ${formatDate(patient.measurements_updated_at)}`
                                    : "Height and weight have not been recorded yet."}
                            </p>
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
}
