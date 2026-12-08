
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SummaryForm from '@/app/components/afterVisitSummary/SummaryForm';   // Jacob Slinde's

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

    // Get appointments assigned to this doctor
    const { data: appointments, error: appointmentsError } = await supabase
        .from("appointments")
        .select("id, patient_id, scheduled_start_at")
        .eq("attending_employee_id", user.id)
        .order("scheduled_start_at", { ascending: true });

    // Get the patient IDs from those appointments
    const patientIds = [
        ...new Set(
            (appointments ?? []).map((appointment) => appointment.patient_id)
        ),
    ];

    // Get the patients associated with those appointments
    const { data: patients, error: patientsError } = patientIds.length
        ? await supabase
              .from("patients")
              .select("id, auth_user_id, first_name, last_name, date_of_birth")
              .in("auth_user_id", patientIds)
        : { data: [], error: null };

    // Calculate the counts
    const appointmentCount = appointments?.length ?? 0;
    const patientCount = patients?.length ?? 0;
        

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

                {patientsError ? (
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

                {appointmentsError ? (
                    <p className="opacity-70">
                        Unable to load appointments.
                    </p>
                ) : (
                    <p>
                        Appointments assigned to you:{" "}
                        {appointmentCount ?? 0}
                    </p>
                )}
            </section>
  </main>
    );
}