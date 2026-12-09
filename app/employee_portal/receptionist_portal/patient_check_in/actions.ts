


"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

async function getReceptionistClient() {
    const supabase = await createClient();

    const { data: { user }, error } =
        await supabase.auth.getUser();

    if (error || !user) {
        throw new Error("You must be logged in.");
    }

    if (user.app_metadata?.role !== "receptionist") {
        throw new Error("Unauthorized access.");
    }

    return supabase;
}

// Search for patients
export async function searchPatients(
    firstName: string,
    lastName: string,
    dateOfBirth: string
) {
    const supabase = await getReceptionistClient();

    firstName = firstName.trim();
    lastName = lastName.trim();

    if (!firstName && !lastName && !dateOfBirth) {
        throw new Error("Enter patient information.");
    }

    let query = supabase
        .from("patients")
        .select(`
            id,
            auth_user_id,
            first_name,
            last_name,
            date_of_birth,
            height_in,
            weight_lb,
            measurements_updated_at
        `);

    if (firstName) {
        query = query.ilike("first_name", firstName);
    }

    if (lastName) {
        query = query.ilike("last_name", lastName);
    }

    if (dateOfBirth) {
        query = query.eq("date_of_birth", dateOfBirth);
    }

    const { data, error } = await query
        .order("last_name")
        .limit(50);

    if (error) {
        console.error(error);
        throw new Error("Unable to search for patients.");
    }

    return data ?? [];
}

// Retrieve patient appointments
export async function getPatientAppointments(
    patientAuthId: string
) {
    const supabase = await getReceptionistClient();

    const { data, error } = await supabase
        .from("appointments")
        .select(`
            id,
            patient_id,
            scheduled_start_at,
            duration_minutes,
            appointment_type,
            location_room,
            status
        `)
        .eq("patient_id", patientAuthId)
        .in("status", ["scheduled", "checked_in"])
        .order("scheduled_start_at", { ascending: true })
        .limit(50);

    if (error) {
        console.error(error);
        throw new Error("Unable to retrieve appointments.");
    }

    return data ?? [];
}

export async function checkInPatient(
    appointmentId: number,
    patientAuthId: string
) {
    const supabase = await getReceptionistClient();

    const { data, error } = await supabase
        .from("appointments")
        .update({ status: "checked_in" })
        .eq("id", appointmentId)
        .eq("patient_id", patientAuthId)
        .eq("status", "scheduled")
        .select("id");

    if (error) {
        console.log(error.message);
        return false;
    }

    return data.length > 0;
}

export async function savePatientMeasurements(
    patientId: number,
    heightIn: number | null,
    weightLb: number | null
) {
    const supabase = await getReceptionistClient();
    const { data: { user } } = await supabase.auth.getUser();

    const invalid = (value: number | null, min: number, max: number) =>
        value !== null && (!Number.isFinite(value) || value < min || value > max);

    if (!user || (heightIn === null && weightLb === null)
        || invalid(heightIn, 12, 108) || invalid(weightLb, 1, 1500)) {
        throw new Error("Unable to save measurements.");
    }

    const { data, error } = await supabase
        .from("patients")
        .update({
            ...(heightIn !== null ? { height_in: heightIn } : {}),
            ...(weightLb !== null ? { weight_lb: weightLb } : {}),
            measurements_updated_at: new Date().toISOString(),
            measurements_updated_by: user.id
        })
        .eq("id", patientId)
        .select("id")
        .maybeSingle();

    if (error || !data) {
        console.error(error);
        throw new Error("Unable to save measurements.");
    }
}