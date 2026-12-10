"use client";

import { useState } from "react";
import { searchPatients, getPatientAppointments, checkInPatient, savePatientMeasurements } from "./actions";

type Patient = {
    id: number;
    auth_user_id: string | null;
    first_name: string;
    last_name: string;
    date_of_birth: string | null;
    height_in: number | null;
    weight_lb: number | null;
    measurements_updated_at: string | null;
};

type Appointment = {
    id: number;
    patient_id: string;
    scheduled_start_at: string;
    duration_minutes: number;
    appointment_type: string | null;
    location_room: string | null;
    status: string;
};

export default function PatientCheckIn() {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState("");

    const [patients, setPatients] = useState<Patient[]>([]);
    const [appointments, setAppointments] = useState<Appointment[]>([]);

    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

    const [identityVerified, setIdentityVerified] = useState(false);
    const [appointmentVerified, setAppointmentVerified] = useState(false);

    const [searching, setSearching] = useState(false);
    const [loadingAppointments, setLoadingAppointments] = useState(false);
    const [checkingIn, setCheckingIn] = useState(false);
    const [searched, setSearched] = useState(false);
    const [success, setSuccess] = useState("");
    const [heightIn, setHeightIn] = useState("");
    const [weightLb, setWeightLb] = useState("");
    const [warning, setWarning] = useState("");

    const busy = searching || loadingAppointments || checkingIn;

    function resetSelection() {
        setHeightIn("");
        setWeightLb("");
        setWarning("");
        setSelectedPatient(null);
        setSelectedAppointment(null);
        setAppointments([]);
        setIdentityVerified(false);
        setAppointmentVerified(false);
    }

    
    async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (busy) return;
        if (!firstName.trim() && !lastName.trim() && !dateOfBirth) return;

        resetSelection();
        setPatients([]);
        setSuccess("");
        setSearched(false);
        setSearching(true);

        try {
            const results = await searchPatients(firstName, lastName, dateOfBirth);
            setPatients(results);
            setSearched(true);
        } catch (error) {
            console.error(error);
        } finally {
            setSearching(false);
        }
    }

    async function handlePatientSelect(patient: Patient) {
        if (busy) return;
        resetSelection();
        setSelectedPatient(patient);
        setSuccess("");

        if (!patient.auth_user_id) return;


        setLoadingAppointments(true);

        try {
            const results = await getPatientAppointments(patient.auth_user_id);
            setAppointments(results);
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingAppointments(false);
        }
    }
    async function handleCheckIn() {
        if (busy || !selectedPatient?.auth_user_id || !selectedAppointment) return;
        if (!identityVerified || !appointmentVerified) return;
        if (selectedAppointment.status !== "scheduled") return;

        setCheckingIn(true);
        setWarning("");
        setSuccess("");

        try {
            const result = await checkInPatient(
                selectedAppointment.id,
                selectedPatient.auth_user_id
            );

            if (result) {
                setSuccess("Patient successfully checked in!");

                if (heightIn || weightLb) {
                    const height = heightIn ? Number(heightIn) : null;
                    const weight = weightLb ? Number(weightLb) : null;

                    try {
                        await savePatientMeasurements(selectedPatient.id, height, weight);
                        const updated = {
                            ...selectedPatient,
                            height_in: height ?? selectedPatient.height_in,
                            weight_lb: weight ?? selectedPatient.weight_lb,
                            measurements_updated_at: new Date().toISOString()
                        };
                        setSelectedPatient(updated);
                        setPatients((list) => list.map((item) => item.id === updated.id ? updated : item));
                    } catch (error) {
                        console.error(error);
                        setWarning("Check-in complete, but measurements could not be saved.");
                    }
                }
                setHeightIn("");
                setWeightLb("");
                setSelectedAppointment(null);
                setIdentityVerified(false);
                setAppointmentVerified(false);
                setAppointments([]);

                const results = await getPatientAppointments(selectedPatient.auth_user_id);
                setAppointments(results);
            } else {
                console.error("Check-in failed");
            }
        } catch (error) {
            console.error(error);
        } finally {
            setCheckingIn(false);
        }
    }

    // Clear the search
    function handleClear() {
        if (busy) return;

        setFirstName("");
        setLastName("");
        setDateOfBirth("");
        setPatients([]);
        setSuccess("");
        setSearched(false);
        resetSelection();
    }

    function formatDate(date: string) {
        return new Date(date).toLocaleString("en-US", {
            timeZone: "America/Chicago"
        });
    }

    return (
        <div className="checkin-full">

            <div className="checkin-header">
                <h1>Patient Check-In</h1>
                <p>Search for the patient and check them in.</p>
            </div>

            {warning && (
                <div className="checkin-empty" role="alert">
                    {warning}
                </div>
            )}

            {success && (
                <div className="checkin-success" role="status">
                    {success}
                </div>
            )}

            <div className="checkin-layout">

                {/* Patient search */}
                <section className="checkin-box">
                    <h2>Find Patient</h2>

                    <form className="checkin-searching-form" onSubmit={handleSearch}>
                        <div className="checkin-form-grid">

                            <div className="checkin-fields">
                                <label htmlFor="firstName">First Name</label>
                                <input
                                    id="firstName"
                                    type="text"
                                    placeholder="Enter first name"
                                    value={firstName}
                                    disabled={busy}
                                    onChange={(e) => setFirstName(e.target.value)}
                                />
                            </div>

                            <div className="checkin-fields">
                                <label htmlFor="lastName">Last Name</label>
                                <input
                                    id="lastName"
                                    type="text"
                                    placeholder="Enter last name"
                                    value={lastName}
                                    disabled={busy}
                                    onChange={(e) => setLastName(e.target.value)}
                                />
                            </div>

                            <div className="checkin-fields">
                                <label htmlFor="dateOfBirth">Date of Birth</label>
                                <input
                                    id="dateOfBirth"
                                    type="date"
                                    value={dateOfBirth}
                                    disabled={busy}
                                    onChange={(e) => setDateOfBirth(e.target.value)}
                                />
                            </div>

                        </div>

                        <div className="checkin-buttons">
                            <button
                                type="submit"
                                className="checkin-button"
                                disabled={busy}
                            >
                                {searching ? "Searching..." : "Search Patient"}
                            </button>

                            <button
                                type="button"
                                className="checkin-clear-button"
                                onClick={handleClear}
                                disabled={busy}
                            >
                                Clear Search
                            </button>
                        </div>
                    </form>

                    {searching && (
                        <div className="loading-track" role="status" aria-label="Searching for patients">
                            <div className="loading-bar" />
                        </div>
                    )}

                    <div className="checkin-results">
                        <h3>Search Results</h3>

                        {!searched && !searching && (
                            <p className="checkin-empty">
                                Search for a patient to begin.
                            </p>
                        )}

                        {searched && patients.length === 0 && (
                            <p className="checkin-empty">
                                No matching patients found.
                            </p>
                        )}

                        {patients.map((patient) => (
                            <button
                                key={patient.id}
                                type="button"
                                disabled={busy}
                                aria-pressed={selectedPatient?.id === patient.id}
                                className={`checkin-patient-result ${selectedPatient?.id === patient.id ? "checkin-selected" : ""
                                    }`}
                                onClick={() => handlePatientSelect(patient)}
                            >
                                <strong>
                                    {patient.first_name} {patient.last_name}
                                </strong>

                                <span>Patient ID: {patient.id}</span>
                                <span>DOB: {patient.date_of_birth || "Not provided"}</span>
                            </button>
                        ))}
                    </div>
                </section>

                {/* Patient appointments */}
                <section className="checkin-box">
                    <h2>Patient Appointments</h2>

                    {!selectedPatient && (
                        <div className="checkin-empty">
                            Select a patient to view appointments.
                        </div>
                    )}

                    {selectedPatient && (
                        <div className="checkin-selected-patient">
                            <h3>
                                {selectedPatient.first_name} {selectedPatient.last_name}
                            </h3>

                            <p>Patient ID: {selectedPatient.id}</p>
                        </div>
                    )}

                    {loadingAppointments && (
                        <div role="status">
                            <div className="loading-track">
                                <div className="loading-bar" />
                            </div>

                            <p className="checkin-empty">
                                Loading appointments
                            </p>

                            <div className="loading-skeleton" />
                            <div className="loading-skeleton" />
                        </div>
                    )}

                    {selectedPatient && !loadingAppointments && appointments.length === 0 && (
                        <p className="checkin-empty">
                            No available appointments found.
                        </p>
                    )}

                    <div className="checkin-appointments">
                        {appointments.map((appointment) => (
                            <button
                                key={appointment.id}
                                type="button"
                                aria-pressed={selectedAppointment?.id === appointment.id}
                                className={`checkin-appointment ${selectedAppointment?.id === appointment.id ? "checkin-selected" : ""
                                    }`}
                                disabled={busy || appointment.status !== "scheduled"}
                                onClick={() => {
                                    setSelectedAppointment(appointment);
                                    setAppointmentVerified(false);
                                    setSuccess("");
                                }}
                            >
                                <div className="checkin-appointment-header">
                                    <strong>
                                        {appointment.appointment_type || "General"} Appointment
                                    </strong>

                                    <span className={`checkin-status ${appointment.status === "checked_in" ? "status-checked-in" : "status-scheduled"
                                        }`}>
                                        {appointment.status === "checked_in"
                                            ? "Checked In"
                                            : appointment.status === "scheduled"
                                                ? "Scheduled"
                                                : appointment.status}
                                    </span>
                                </div>

                                <span>{formatDate(appointment.scheduled_start_at)}</span>
                                <span>Room: {appointment.location_room || "Not assigned"}</span>
                                <span>Duration: {appointment.duration_minutes} minutes</span>
                            </button>
                        ))}
                    </div>


                    {selectedAppointment && (
                        <div className="checkin-verification">
                            <h3>Check-In Verification</h3>

                            <div className="checkin-fields">
                                <label htmlFor="heightIn">Height (in)</label>
                                <input
                                    id="heightIn"
                                    type="number"
                                    value={heightIn}
                                    disabled={busy}
                                    onChange={(e) => setHeightIn(e.target.value)}
                                />
                            </div>
                            <div className="checkin-fields">
                                <label htmlFor="weightLb">Weight (lb)</label>
                                <input
                                    id="weightLb"
                                    type="number"
                                    value={weightLb}
                                    disabled={busy}
                                    onChange={(e) => setWeightLb(e.target.value)}
                                />
                            </div>
                            {selectedPatient?.measurements_updated_at && (
                                <p className="checkin-empty">
                                    Last recorded: {selectedPatient.height_in ?? "-"} in, {selectedPatient.weight_lb ?? "-"} lb ({formatDate(selectedPatient.measurements_updated_at)})
                                </p>
                            )}

                            <label>
                                <input
                                    type="checkbox"
                                    checked={identityVerified}
                                    disabled={busy}
                                    onChange={(e) => setIdentityVerified(e.target.checked)}
                                />
                                Patient identity verified
                            </label>

                            <label>
                                <input
                                    type="checkbox"
                                    checked={appointmentVerified}
                                    disabled={busy}
                                    onChange={(e) => setAppointmentVerified(e.target.checked)}
                                />
                                Appointment confirmed
                            </label>
                        </div>
                    )}

                    <button
                        type="button"
                        className="checkin-button checkin-complete"
                        onClick={handleCheckIn}
                        disabled={
                            busy ||
                            !selectedPatient?.auth_user_id ||
                            !selectedAppointment ||
                            !identityVerified ||
                            !appointmentVerified
                        }
                    >
                        {checkingIn && <span className="loading-spinner" />}

                        {checkingIn ? "Checking In..." : "Complete Check-In"}
                    </button>

                </section>

            </div>
        </div>
    );
}