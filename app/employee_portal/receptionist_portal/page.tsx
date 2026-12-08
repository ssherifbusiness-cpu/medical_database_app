
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export default async function ReceptionistPortal() {

    const supabase = await createClient();

    // Verify receptionist authorization
    const { data: { user }, error } =
        await supabase.auth.getUser();

    if (error || !user) {
        redirect("/");
    }

    if (user.app_metadata?.role !== "receptionist") {
        redirect("/");
    }

    // Retrieve dashboard statistics
    const [
        patients,
        appointments,
        checkedIn
    ] = await Promise.all([

        // Total registered patients
        supabase
            .from("patients")
            .select("id", {
                count: "exact",
                head: true
            }),

        // Total appointments
        supabase
            .from("appointments")
            .select("id", {
                count: "exact",
                head: true
            }),

        // Total checked-in appointments
        supabase
            .from("appointments")
            .select("id", {
                count: "exact",
                head: true
            })
            .eq("status", "checked_in")

    ]);

    const totalPatients = patients.error
        ? "Unavailable"
        : patients.count ?? 0;

    const totalAppointments = appointments.error
        ? "Unavailable"
        : appointments.count ?? 0;

    const totalCheckedIn = checkedIn.error
        ? "Unavailable"
        : checkedIn.count ?? 0;

    const databaseError =
        patients.error ||
        appointments.error ||
        checkedIn.error;

    const portalPath =
        "/employee_portal/receptionist_portal";

    return (
        <div className="receptionist-container">

            <main className="receptionist-main">

                <section
                    id="dashboard"
                    className="receptionist-section"
                >

                    <h1>Receptionist Dashboard</h1>

                    <p>
                        Welcome to the MYTHICorp front desk.
                    </p>

                    <div className="dashboard-boxes">

                        <Link
                            href={`${portalPath}/patient_check_in/`}
                            className="dashboard-box"
                        >
                            <h3>Patient Check-In</h3>
                            <p>Check in arriving patients.</p>
                        </Link>

                        <Link
                            href={`${portalPath}/appointments/`}
                            className="dashboard-box"
                        >
                            <h3>Appointments</h3>
                            <p>View and schedule appointments.</p>
                        </Link>

                        <Link
                            href={`${portalPath}/patient_search/`}
                            className="dashboard-box"
                        >
                            <h3>Patient Search</h3>
                            <p>Find existing patient records.</p>
                        </Link>

                        <Link
                            href={`${portalPath}/patient_registration/`}
                            className="dashboard-box"
                        >
                            <h3>Patient Registration</h3>
                            <p>Register a new patient.</p>
                        </Link>

                    </div>

                    {databaseError && (
                        <div className="checkin-error" role="alert">
                            Some dashboard statistics could not
                            be retrieved from the database.
                        </div>
                    )}

                    <div className="dashboard-information">

                        <div className="information-card">
                            <h3>Total Patients</h3>
                            <p>{totalPatients}</p>
                        </div>

                        <div className="information-card">
                            <h3>Total Appointments</h3>
                            <p>{totalAppointments}</p>
                        </div>

                        <div className="information-card">
                            <h3>Checked In</h3>
                            <p>{totalCheckedIn}</p>
                        </div>

                    </div>

                </section>

            </main>

        </div>
    );
}
