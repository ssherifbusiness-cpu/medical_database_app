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
    cancellation_reason?: string | null;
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

function VisitDetails({ visit }: { visit: Appointment }) {
    return (
        <>
            <div className="checkin-appointment-header">
                <strong>{formatDate(visit.scheduled_start_at)}</strong>
                <span className={`checkin-status ${visit.status === "checked_in" ? "status-checked-in" : visit.status === "cancelled" ? styles.statusCancelled : "status-scheduled"}`}>
                    {visit.status === "checked_in" ? "Checked In" : visit.status === "cancelled" ? "Cancelled" : capitalize(visit.status)}
                </span>
            </div>
            <p>{capitalize(visit.appointment_type || "General")} Appointment</p>
            <p>Room: {visit.location_room || "Not assigned"}</p>
            <p>Duration: {visit.duration_minutes} minutes</p>
            {visit.status === "cancelled" && visit.cancellation_reason && (
                <p>Reason: {visit.cancellation_reason}</p>
            )}
        </>
    );
}

function VisitList({ items, empty }: { items: Appointment[]; empty: string }) {
    if (items.length === 0) return <p>{empty}</p>;

    return (
        <div className={styles.list}>
            {items.map((visit) => (
                <div className={styles.entry} key={visit.id}>
                    <VisitDetails visit={visit} />
                </div>
            ))}
        </div>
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
        <div ref={containerRef} className={`checkin-full ${styles.page}`} data-theme={theme}>
            <div className={`checkin-header ${styles.top}`}>
                <h1>{patient?.first_name ? `Welcome, ${patient.first_name}` : "Patient Portal"}</h1>
                <div className={styles.actions}>
                    <PatientSummary />
                    <button type="button" onClick={handleToggleTheme} className="checkin-clear-button">
                        Toggle Theme
                    </button>
                </div>
            </div>

            {error && <p role="alert">{error}</p>}

            {loading && (
                <div className="loading-track" role="status" aria-label="Loading portal data">
                    <div className="loading-bar" />
                </div>
            )}

            {data && (
                <div className={styles.list}>
                    <section className="checkin-box">
                        <h2>Next Visit</h2>
                        {next ? <VisitDetails visit={next} /> : <p>No upcoming visits scheduled.</p>}
                    </section>

                    <div className="checkin-layout">
                        <div className={styles.list}>
                            {later.length > 0 && (
                                <section className="checkin-box">
                                    <h2>Later Visits</h2>
                                    <VisitList items={later} empty="" />
                                </section>
                            )}
                            <section className="checkin-box">
                                <h2>Past and Cancelled Appointments</h2>
                                <VisitList items={earlier} empty="No past appointments." />
                            </section>
                        </div>

                        <div className={styles.list}>
                            <section className="checkin-box">
                                <h2>Medications</h2>
                                {data.medications.length === 0 && <p>No medications on file.</p>}
                                <div className={styles.list}>
                                    {data.medications.map((medication) => (
                                        <div className={styles.entry} key={medication.id}>
                                            <strong>{medication.name}</strong>
                                            <p>{[medication.dosage, medication.route, medication.frequency].filter(Boolean).join(", ")}</p>
                                            {medication.status && <p>Status: {capitalize(medication.status)}</p>}
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {patient && (
                                <section className="checkin-box">
                                    <h2>Your Details</h2>
                                    <p>Date of birth: {patient.date_of_birth
                                        ? new Date(patient.date_of_birth).toLocaleDateString("en-US", { timeZone: "UTC" })
                                        : "Not provided"}</p>
                                    <p>Height: {patient.height_in != null ? `${patient.height_in} in` : "Not recorded yet"}</p>
                                    <p>Weight: {patient.weight_lb != null ? `${patient.weight_lb} lb` : "Not recorded yet"}</p>
                                    {patient.measurements_updated_at && (
                                        <p>Last measured: {formatDate(patient.measurements_updated_at)}</p>
                                    )}
                                </section>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
