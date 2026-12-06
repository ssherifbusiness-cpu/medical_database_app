import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SummaryForm from '@/app/components/afterVisitSummary/SummaryForm';   // Jacob Slinde's

export default async function DoctorDashboard() {
    const supabase = await createClient();

    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
        redirect('/welcome')
    }
    if (user.app_metadata?.role !== 'doctor') {
        redirect('/');
    }
    const { data: appointments, error: appointmentsError } = await supabase
    .from("appointments")
    .select("id, patient_id, scheduled_start_at")       // pull info from supa
    .eq("attending_employee_id", user.id)
    .order("scheduled_start_at", { ascending: true });
    const patientIds = (appointments ?? []).map((appointment) => appointment.patient_id);

    const { data: patients, error: patientsError } = patientIds.length
    ? await supabase
        .from("patients")
        .select("auth_user_id, first_name, last_name, date_of_birth")
        .in("auth_user_id", patientIds)
    : { data: [], error: null };
    return (
        <main className="p-6">
            <h1 className="text-2xl font-bold mb-4">Doctor Dashboard</h1>
        <p className="text-lg">Welcome, {user.email}!</p>
        <section className="mt-6">
            <h2 className="text-xl font-semibold mb-2">My Patients</h2>
            <p className="text-gray-600">Here you can view and manage your patients.</p>
        </section>

        <section className="mt-6">
            <h2 className="text-xl font-semibold mb-2">My Appointments</h2>
            <p className="text-gray-600">Here you can view and manage your appointments.</p>
            {patientsError && <p>Could not load patient details.</p>}
            {appointmentsError ? (
    <p>Could not load appointments.</p>
) : appointments?.length ? (
    appointments.map((appointment) => {
    const patient = patients?.find(
        (person) => person.auth_user_id === appointment.patient_id
    );

    return (
        <div key={appointment.id} className="mt-3">
            <p>Appointment #{appointment.id}</p>
            <SummaryForm
                appointmentId={appointment.id}
                visitDetails={{
                    patientName: patient
                        ? [patient.first_name, patient.last_name].filter(Boolean).join(" ")
                        : "",
                    dateOfBirth: patient?.date_of_birth ?? "",
                    visitDate: new Date(appointment.scheduled_start_at)
                        .toLocaleDateString("en-US", { timeZone: "America/Chicago" }),
                    clinician: user.email ?? "",
                }}
            />
        </div>
    );
    })
) : (
    <p>No appointments are assigned to you.</p>
)}
        </section> 
        </main>
    );
}
