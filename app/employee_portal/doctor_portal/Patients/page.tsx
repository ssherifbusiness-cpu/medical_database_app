import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export default async function DoctorPatients() {
    const supabase = await createClient();

    // Get the currently signed-in user
    const { data: { user }, error: authError } =
        await supabase.auth.getUser();

    // Check that the user is authenticated
    if (authError || !user) {
        redirect("/welcome");
    }

    // Only doctors can access this page
    if (user.app_metadata?.role !== "doctor") {
        redirect("/");
    }

    // Fetch patient information and related medications
    const { data: patients, error: patientError } =
        await supabase
            .from("patients")
            .select(`
                id,
                first_name,
                last_name,
                date_of_birth,
                medications (
                    id,
                    name,
                    dosage,
                    frequency,
                    status
                )
            `)
            .order("last_name", { ascending: true });

    // Handle database errors
    if (patientError) {
        console.error(
            "Patient query failed:",
            patientError.code,
            patientError.message
        );

        return (
            <main className="p-6">
                <h1 className="text-2xl font-bold mb-4">
                    My Patients
                </h1>

                <p>Unable to retrieve patient information.</p>
            </main>
        );
    }

    return (
        <main className="p-6">
            <h1 className="text-2xl font-bold mb-4">
                My Patients
            </h1>

            <p className="mb-6">
                Patients assigned to you: {patients?.length ?? 0}
            </p>

            {patients?.length === 0 ? (
                <p>No patients are currently assigned to you.</p>
            ) : (
                <div className="flex flex-col gap-4">
                    {patients?.map((patient) => (
                        <section key={patient.id} className="box">
                            <h2 className="text-xl font-semibold mb-2">
                                {patient.first_name} {patient.last_name}
                            </h2>

                            <p>
                                Patient ID: {patient.id}
                            </p>

                            <p>
                                Date of Birth:{" "}
                                {patient.date_of_birth ?? "Not recorded"}
                            </p>

                            <h3 className="text-lg font-semibold mt-4 mb-2">
                                Medications
                            </h3>

                            {patient.medications.length === 0 ? (
                                <p>No medications recorded.</p>
                            ) : (
                                <ul className="list-disc pl-5">
                                    {patient.medications.map((medication) => (
                                        <li key={medication.id}>
                                            {medication.name} -{" "}
                                            {medication.dosage ?? "No dosage"} -{" "}
                                            {medication.frequency ?? "No frequency"}
                                            {" "}({medication.status})
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    ))}
                </div>
            )}
        </main>
    );
}