
"use client";

import { useState } from "react";
import {
    searchPatients,
    getPatientAppointments,
    checkInPatient
} from "./actions";

type Patient = {
    id: number;
    auth_user_id: string | null;
    first_name: string;
    last_name: string;
    date_of_birth: string | null;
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

    const [appointmentVerified, setAppointmentVerified] =
        useState(false);

    const [searching, setSearching] = useState(false);
    const [loadingAppointments, setLoadingAppointments] =
        useState(false);

    const [checkingIn, setCheckingIn] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [searched, setSearched] = useState(false);

    const busy = searching || loadingAppointments || checkingIn;

    
    async function handleSearch(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (busy) return;

        setError("");
        setSuccess("");
        setPatients([]);
        setAppointments([]);
        setSelectedPatient(null);
        setSelectedAppointment(null);
        setIdentityVerified(false);
        setAppointmentVerified(false);
        setSearched(false);

        if (!firstName.trim() &&
            !lastName.trim() &&
            !dateOfBirth) {

            setError("Enter patient information.");
            return;
        }

        setSearching(true);

        try {
            const results = await searchPatients(
                firstName,
                lastName,
                dateOfBirth
            );

            setPatients(results);
            setSearched(true);

        } catch {
            setError("Unable to search for patients.");

        } finally {
            setSearching(false);
        }
    }

    
    async function handlePatientSelect(patient: Patient) {

        if (busy) return;

        setSelectedPatient(patient);
        setSelectedAppointment(null);
        setAppointments([]);
        setIdentityVerified(false);
        setAppointmentVerified(false);
        setError("");
        setSuccess("");

        if (!patient.auth_user_id) {
            setError(
                "This patient does not have a linked user account."
            );
            return;
        }

        setLoadingAppointments(true);

        try {
            const results = await getPatientAppointments(
                patient.auth_user_id
            );

            setAppointments(results);

        } catch {
            setError("Unable to retrieve appointments.");

        } finally {
            setLoadingAppointments(false);
        }
    }

    
    async function handleCheckIn() {

        if (busy ||
            !selectedPatient?.auth_user_id ||
            !selectedAppointment ||
            selectedAppointment.status !== "scheduled" ||
            !identityVerified ||
            !appointmentVerified) {
            return;
        }

        setCheckingIn(true);
        setError("");
        setSuccess("");

        try {
            await checkInPatient(
                selectedAppointment.id,
                selectedPatient.auth_user_id
            );

            setAppointments(previous =>
                previous.map(appointment =>
                    appointment.id === selectedAppointment.id
                        ? {
                            ...appointment,
                            status: "checked_in"
                        }
                        : appointment
                )
            );

            setSuccess(
                `${selectedPatient.first_name} ` +
                `${selectedPatient.last_name} ` +
                `has successfully checked in.`
            );

            setSelectedAppointment(null);
            setIdentityVerified(false);
            setAppointmentVerified(false);

        } catch {
            setError(
                "Check-in failed. The appointment may already " +
                "be checked in. Select the patient again to refresh."
            );

        } finally {
            setCheckingIn(false);
        }
    }

    
    function handleClear() {

        if (busy) return;

        setFirstName("");
        setLastName("");
        setDateOfBirth("");
        setPatients([]);
        setAppointments([]);
        setSelectedPatient(null);
        setSelectedAppointment(null);
        setIdentityVerified(false);
        setAppointmentVerified(false);
        setError("");
        setSuccess("");
        setSearched(false);
    }

    
    function formatDate(date: string) {
        return new Date(date).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZone: "America/Chicago"
        });
    }

    return (
        <div className="checkin-full">

            <div className="checkin-header">
                <h1>Patient Check-In</h1>
                <p>
                    Search for the patient and check them in.
                </p>
            </div>

            {error && (
                <div className="checkin-error" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="checkin-success" role="status">
                    {success}
                </div>
            )}

            <div className="checkin-layout">

                
                <section className="checkin-box">

                    <h2>Find Patient</h2>

                    <form
                        className="checkin-searching-form"
                        onSubmit={handleSearch}
                    >

                        <div className="checkin-form-grid">

                            <div className="checkin-fields">
                                <label htmlFor="firstName">
                                    First Name
                                </label>

                                <input
                                    id="firstName"
                                    type="text"
                                    placeholder="Enter first name"
                                    value={firstName}
                                    disabled={busy}
                                    onChange={event =>
                                        setFirstName(event.target.value)
                                    }
                                />
                            </div>

                            <div className="checkin-fields">
                                <label htmlFor="lastName">
                                    Last Name
                                </label>

                                <input
                                    id="lastName"
                                    type="text"
                                    placeholder="Enter last name"
                                    value={lastName}
                                    disabled={busy}
                                    onChange={event =>
                                        setLastName(event.target.value)
                                    }
                                />
                            </div>

                            <div className="checkin-fields">
                                <label htmlFor="dateOfBirth">
                                    Date of Birth
                                </label>

                                <input
                                    id="dateOfBirth"
                                    type="date"
                                    value={dateOfBirth}
                                    disabled={busy}
                                    onChange={event =>
                                        setDateOfBirth(event.target.value)
                                    }
                                />
                            </div>

                        </div>

                        <div className="checkin-buttons">

                            <button
                                type="submit"
                                className="checkin-button"
                                disabled={busy}
                            >
                                {searching
                                    ? "Searching..."
                                    : "Search Patient"}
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
                        <div
                            className="loading-track"
                            role="status"
                            aria-label="Searching for patients"
                        >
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

                        {patients.map(patient => (
                            <button
                                key={patient.id}
                                type="button"
                                disabled={busy}
                                aria-pressed={
                                    selectedPatient?.id === patient.id
                                }
                                className={
                                    `checkin-patient-result ${selectedPatient?.id === patient.id
                                        ? "checkin-selected"
                                        : ""
                                    }`
                                }
                                onClick={() =>
                                    handlePatientSelect(patient)
                                }
                            >
                                <strong>
                                    {patient.first_name}{" "}
                                    {patient.last_name}
                                </strong>

                                <span>
                                    Patient ID: {patient.id}
                                </span>

                                <span>
                                    DOB: {
                                        patient.date_of_birth
                                        || "Not provided"
                                    }
                                </span>
                            </button>
                        ))}

                    </div>

                </section>

                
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
                                {selectedPatient.first_name}{" "}
                                {selectedPatient.last_name}
                            </h3>

                            <p>
                                Patient ID: {selectedPatient.id}
                            </p>

                        </div>
                    )}

                    {loadingAppointments && (
                        <div role="status">

                            <div className="loading-track">
                                <div className="loading-bar" />
                            </div>

                            <p className="checkin-empty">
                                Loading appointments...
                            </p>

                            <div className="loading-skeleton" />
                            <div className="loading-skeleton" />

                        </div>
                    )}

                    {!loadingAppointments &&
                        selectedPatient &&
                        appointments.length === 0 && (
                            <p className="checkin-empty">
                                No available appointments found.
                            </p>
                        )}

                    <div className="checkin-appointments">

                        {appointments.map(appointment => (
                            <button
                                key={appointment.id}
                                type="button"
                                aria-pressed={
                                    selectedAppointment?.id
                                    === appointment.id
                                }
                                className={
                                    `checkin-appointment ${selectedAppointment?.id
                                        === appointment.id
                                        ? "checkin-selected"
                                        : ""
                                    }`
                                }
                                disabled={
                                    busy ||
                                    appointment.status !== "scheduled"
                                }
                                onClick={() => {
                                    setSelectedAppointment(appointment);
                                    setAppointmentVerified(false);
                                    setSuccess("");
                                }}
                            >

                                <div className="checkin-appointment-header">

                                    <strong>
                                        {appointment.appointment_type
                                            || "General"} Appointment
                                    </strong>

                                    <span
                                        className={
                                            `checkin-status ${appointment.status
                                                === "checked_in"
                                                ? "status-checked-in"
                                                : "status-scheduled"
                                            }`
                                        }
                                    >
                                        {appointment.status
                                            === "checked_in"
                                            ? "Checked In"
                                            : "Scheduled"}
                                    </span>

                                </div>

                                <span>
                                    {formatDate(
                                        appointment.scheduled_start_at
                                    )}
                                </span>

                                <span>
                                    Room: {
                                        appointment.location_room
                                        || "Not assigned"
                                    }
                                </span>

                                <span>
                                    Duration: {
                                        appointment.duration_minutes
                                    } minutes
                                </span>

                            </button>
                        ))}

                    </div>

                    {selectedAppointment && (
                        <div className="checkin-verification">

                            <h3>Check-In Verification</h3>

                            <label>
                                <input
                                    type="checkbox"
                                    checked={identityVerified}
                                    disabled={busy}
                                    onChange={event =>
                                        setIdentityVerified(
                                            event.target.checked
                                        )
                                    }
                                />

                                Patient identity verified
                            </label>

                            <label>
                                <input
                                    type="checkbox"
                                    checked={appointmentVerified}
                                    disabled={busy}
                                    onChange={event =>
                                        setAppointmentVerified(
                                            event.target.checked
                                        )
                                    }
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
                            !selectedAppointment ||
                            !identityVerified ||
                            !appointmentVerified
                        }
                    >

                        {checkingIn && (
                            <span className="loading-spinner" />
                        )}

                        {checkingIn
                            ? "Checking In..."
                            : "Complete Check-In"}

                    </button>

                </section>

            </div>

        </div>
    );
}
