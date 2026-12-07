
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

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

    // Count appointments assigned to the logged-in doctor
    const { count: appointmentCount, error: appointmentError } =
        await supabase
            .from("appointments")
            .select("id", {
                count: "exact",
                head: true
            })
            .eq("attending_employee_id", user.id);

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
                    <p>
                        Appointments assigned to you:{" "}
                        {appointmentCount ?? 0}
                    </p>
                )}
            </section>
        </main>
    );
}