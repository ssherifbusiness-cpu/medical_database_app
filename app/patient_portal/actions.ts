"use server";
import { createClient } from "@/utils/supabase/server";

async function getPatientClient() {
    const supabase = await createClient();

    const { data: { user }, error } =
        await supabase.auth.getUser();

    if (error || !user) {
        throw new Error("You must be logged in.");
    }

    if (user.app_metadata?.role !== "patient") {
        throw new Error("Unauthorized access.");
    }

    return { supabase, user };
}

export async function getPortalData() {
    const { supabase, user } = await getPatientClient();

    const { data: patient, error: patientError } = await supabase
        .from("patients")
        .select("id, first_name, last_name, date_of_birth, height_in, weight_lb, measurements_updated_at")
        .eq("auth_user_id", user.id)
        .maybeSingle();

    const { data: appointments, error: appointmentError } =
        await supabase.rpc("get_my_appointments");

    const { data: medications, error: medicationError } = patient
        ? await supabase
            .from("medications")
            .select("id, name, dosage, route, frequency, status")
            .eq("patient_id", patient.id)
            .order("start_date", { ascending: false })
        : { data: [], error: null };

    const error = patientError || appointmentError || medicationError;

    if (error) {
        console.error(error);
        throw new Error("Unable to load portal data.");
    }

    return { patient, appointments: appointments ?? [], medications: medications ?? [] };
}