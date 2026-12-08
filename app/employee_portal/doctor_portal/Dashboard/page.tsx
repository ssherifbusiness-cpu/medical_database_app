import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SummaryForm from "@/app/components/afterVisitSummary/SummaryForm";

export default async function DoctorDashboard() {
    const supabase = await createClient();

    // Get the currently signed-in user
    const { data: { user }, error } =
        await supabase.auth.getUser();

    // Check authentication
    if (error || !user) {
        redirect("/welcome");
    }

    // Only doctors can access this dashboard
    if (user.app_metadata?.role !== "doctor") {
        redirect("/");
    }

    // Retrieve and count appointments assigned to the logged-in doctor
    const {
        data: appointments,
        count: appointmentCount,
        error: appointmentError
    } = await supabase
        .from("appointments")
        .select("id, patient_id, scheduled_start_at", {
            count: "exact"
        })
        .eq("attending_employee_id", user.id)
        .order("scheduled_start_at", { ascending: true });

    // Retrieve a preview of the doctor's assigned patients
    const {
        data: patients,
        count: patientCount,
        error: patientError
    } = await supabase
        .from("patients")
        .select("id, first_name, last_name", {
            count: "exact"
        })
        .order("last_name", { ascending: true })
        .limit(5);

    // Get the unique patient IDs associated with the doctor's appointments
    const patientIds = [
        ...new Set(
            (appointments ?? [])
                .map((appointment) => appointment.patient_id)
                .filter((id) => id != null)
        )
    ];

    // Retrieve patient details for after-visit summaries
    const {
        data: appointmentPatients,
        error: appointmentPatientsError
    } = patientIds.length
        ? await supabase
            .from("patients")
            .select("auth_user_id, first_name, last_name, date_of_birth")
            .in("auth_user_id", patientIds)
        : { data: [], error: null };

    return (
        <main className="p-6">
            <h1 className="text-2xl font-bold mb-4">
                Doctor Dashboard
            </h1>

            <p className="text-lg">
                Welcome, {user.email}!
            </p>

            {/* My Patients Section */}
            <section className="mt-6">
                <h2 className="text-xl font-semibold mb-2">
                    My Patients
                </h2>

                {patientError ? (
                    <p className="opacity-70">
                        Unable to load patient information.
                    </p>
                ) : (
                    <>
                        <p className="mb-3">
                            Patients assigned to you: {patientCount ?? 0}
                        </p>

                        {patients?.length === 0 ? (
                            <p className="opacity-70">
                                No patients currently assigned.
                            </p>
                        ) : (
                            <ul className="list-disc pl-5 mb-3">
                                {patients?.map((patient) => (
                                    <li key={patient.id}>
                                        {patient.first_name}{" "}
                                        {patient.last_name}
                                        {" "}— Patient ID: {patient.id}
                                    </li>
                                ))}
                            </ul>
                        )}

                        <Link
                            href="/employee_portal/doctor_portal/Patients"
                            className="underline hover:opacity-75"
                        >
                            View patient records and medications
                        </Link>
                    </>
                )}
            </section>

            {/* My Appointments Section */}
            <section className="mt-6">
                <h2 className="text-xl font-semibold mb-2">
                    My Appointments
                </h2>

                {appointmentError ? (
                    <p className="opacity-70">
                        Unable to load appointments.
                    </p>
                ) : (
                    <>
                        <p className="mb-3">
                            Appointments assigned to you:{" "}
                            {appointmentCount ?? 0}
                        </p>

                        {appointmentPatientsError && (
                            <p className="opacity-70">
                                Unable to load appointment patient details.
                            </p>
                        )}

                        {appointments?.length ? (
                            appointments.map((appointment) => {
                                const patient = appointmentPatients?.find(
                                    (person) =>
                                        person.auth_user_id ===
                                        appointment.patient_id
                                );

                                const patientName = patient
                                    ? `${patient.first_name} ${patient.last_name}`
                                    : "Patient information unavailable";

                                const visitDate = new Date(
                                    appointment.scheduled_start_at
                                ).toLocaleDateString("en-US", {
                                    timeZone: "America/Chicago"
                                });

                                const visitTime = new Date(
                                    appointment.scheduled_start_at
                                ).toLocaleTimeString("en-US", {
                                    timeZone: "America/Chicago",
                                    hour: "numeric",
                                    minute: "2-digit"
                                });

                                return (
                                    <div
                                        key={appointment.id}
                                        className="border rounded p-4 mb-3"
                                    >
                                        <p className="font-semibold">
                                            Appointment #{appointment.id}
                                        </p>

                                        <p>Patient: {patientName}</p>

                                        <p>Date: {visitDate}</p>

                                        <p>Time: {visitTime}</p>

                                        <div className="mt-3">
                                            {patient ? (
                                                <SummaryForm
                                                    appointmentId={appointment.id}
                                                    visitDetails={{
                                                        patientName: patientName,
                                                        dateOfBirth:
                                                            patient.date_of_birth ?? "",
                                                        visitDate: visitDate,
                                                        clinician: user.email ?? ""
                                                    }}
                                                />
                                            ) : (
                                                <p className="opacity-70">
                                                    Summary unavailable without
                                                    patient information.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="opacity-70">
                                No appointments currently assigned.
                            </p>
                        )}
                    </>
                )}
            </section>
        </main>
    );
}