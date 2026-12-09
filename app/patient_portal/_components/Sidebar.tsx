"use client";
import styles from "../PatientPortal.module.css";
import { useState } from "react";
import PortalSidebar from "@/app/components/PortalSidebar";

export interface Patient {
    name: string;
    dob: string;
    mrn: string;
    provider: string;
    bloodType: string;
    allergies: string[];
}

export interface Vital {
    value: string;
    unit?: string;
}

export interface LabResult {
    id: number;
    testName: string;
    value: number;
    unit: string;
    minRange: number;
    maxRange: number;
    date: string;
}

export interface Appointment {
    id: number;
    dateTime: string;
    reason: string;
    provider: string;
    location: string;
}

export interface Medication {
    id: number;
    name: string;
    dosage: string;
    frequency: string;
}

export interface PortalData {
    patient: Patient;
    vitals: Record<string, Vital>;
    labs: LabResult[];
    appointments: Appointment[];
    medications: Medication[];
}

const INITIAL_DATA: PortalData = {
    patient: {
        name: "",
        dob: "",
        mrn: "",
        provider: "",
        bloodType: "",
        allergies: [],
    },
    vitals: {},
    labs: [],
    appointments: [],
    medications: [],
};

export default function Sidebar() {
    const [data, setData] = useState<PortalData>(INITIAL_DATA);
    const { patient, medications } = data;
    const initials = patient.name;

    return (
        <PortalSidebar
            title="Patient Portal"
            links={[
                {
                    label: "Dashboard",
                    href: "/patient_portal",
                },
            ]}
        >
            <div className={styles.sidebarContent}>
                <div className={styles.profile}>
                    <div className={styles.avatar} aria-hidden="true">
                        {initials || "?"}
                    </div>

                    <div>
                        <div className={styles.profileName}>
                            {patient.name || "Your name"}
                        </div>

                        <p className={styles.profileMeta}>
                            {patient.mrn ? `MRN ${patient.mrn}` : "Patient"}
                        </p>
                    </div>
                </div>

                <section className={styles.meds} aria-label="Medications">
                    <h2 className={styles.medsTitle}>Medications</h2>

                    {medications.length > 0 ? (
                        <ul className={styles.medList}>
                            {medications.map((med) => (
                                <li key={med.id} className={styles.medItem}>
                                    <span className={styles.medName}>
                                        {med.name}
                                    </span>

                                    <span className={styles.profileMeta}>
                                        {med.dosage} · {med.frequency}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className={styles.profileMeta}>
                            No medications on file.
                        </p>
                    )}
                </section>
            </div>
        </PortalSidebar>
    );
}