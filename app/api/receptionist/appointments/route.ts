import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";

const TIMEZONE = "America/Chicago";
const APPOINTMENT_DURATION = 30;

// Check the user's role
async function authorizeReceptionist(): Promise<
  | { authorized: true }
  | { authorized: false; response: NextResponse }
> {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      ),
    };
  }

  const role = user.app_metadata?.role;

  if (role !== "receptionist" && role !== "admin") {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      ),
    };
  }

  return { authorized: true };
}

// Validate YYYY-MM-DD dates
function isValidDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

// Get the Central Time date
function getCentralDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

// Convert a Central Time date/time to UTC
function centralTimeToUTC(
  date: string,
  hour: number,
  minute: number
) {
  const [year, month, day] = date.split("-").map(Number);

  const target = Date.UTC(year, month - 1, day, hour, minute);

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    timeZoneName: "longOffset",
  });

  let guess = target;

  for (let i = 0; i < 3; i++) {
    const parts = formatter.formatToParts(new Date(guess));

    const offset = parts.find(
      (part) => part.type === "timeZoneName"
    )?.value;

    const match = offset?.match(/GMT([+-])(\d{2}):?(\d{2})/);

    if (!match) {
      throw new Error("Unable to determine Central Time offset");
    }

    const sign = match[1] === "+" ? 1 : -1;

    const offsetMinutes =
      sign * (Number(match[2]) * 60 + Number(match[3]));

    guess = target - offsetMinutes * 60_000;
  }

  return new Date(guess);
}

// GET: Retrieve appointments for a selected date
export async function GET(request: Request) {
  try {
    const auth = await authorizeReceptionist();

    if (!auth.authorized) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);

    const date = searchParams.get("date") || getCentralDate();

    if (!isValidDate(date)) {
      return NextResponse.json(
        { error: "Invalid date" },
        { status: 400 }
      );
    }

    const dayStart = centralTimeToUTC(date, 0, 0);
    const nextDay = new Date(dayStart);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const admin = createAdminClient();

    const { data: appointments, error } = await admin
      .from("appointments")
      .select(`
        id,
        patient_id,
        attending_employee_id,
        scheduled_start_at,
        scheduled_end_at,
        duration_minutes,
        appointment_type,
        status,
        location_room
      `)
      .gte("scheduled_start_at", dayStart.toISOString())
      .lt("scheduled_start_at", nextDay.toISOString())
      .order("scheduled_start_at", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    // Retrieve patient names
    const { data: patients, error: patientError } = await admin
      .from("patients")
      .select("auth_user_id, first_name, last_name");

    if (patientError) {
      return NextResponse.json(
        { error: patientError.message },
        { status: 500 }
      );
    }

    // Retrieve doctor names
    const { data: users, error: usersError } =
      await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });

    if (usersError) {
      return NextResponse.json(
        { error: usersError.message },
        { status: 500 }
      );
    }

    const patientMap = new Map(
      patients.map((patient) => [
        patient.auth_user_id,
        patient,
      ])
    );

    const doctorMap = new Map(
      users.users
        .filter((user) => user.app_metadata?.role === "doctor")
        .map((doctor) => [
          doctor.id,
          {
            first_name: doctor.user_metadata?.first_name ?? "",
            last_name: doctor.user_metadata?.last_name ?? "",
            email: doctor.email ?? "",
          },
        ])
    );

    const formattedAppointments = appointments.map((appointment) => ({
      ...appointment,
      patient: patientMap.get(appointment.patient_id) ?? null,
      doctor: doctorMap.get(appointment.attending_employee_id) ?? null,
    }));

    return NextResponse.json({
      appointments: formattedAppointments,
    });

  } catch (error) {
    console.error("GET appointments error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve appointments" },
      { status: 500 }
    );
  }
}

// POST: Create an appointment
export async function POST(request: Request) {
  try {
    const auth = await authorizeReceptionist();

    if (!auth.authorized) {
      return auth.response;
    }

    const body = await request.json();

    const {
      patient_id,
      attending_employee_id,
      scheduled_start_at,
      duration_minutes = 30,
      appointment_type = "general",
    } = body;

    if (
      !patient_id ||
      !attending_employee_id ||
      !scheduled_start_at
    ) {
      return NextResponse.json(
        { error: "Patient, doctor, and appointment time are required" },
        { status: 400 }
      );
    }

    if (duration_minutes !== APPOINTMENT_DURATION) {
      return NextResponse.json(
        { error: "Appointments must be 30 minutes long" },
        { status: 400 }
      );
    }

    const start = new Date(scheduled_start_at);

    if (
      typeof scheduled_start_at !== "string" ||
      !Number.isFinite(start.getTime())
    ) {
      return NextResponse.json(
        { error: "Invalid appointment time" },
        { status: 400 }
      );
    }

    // Read the appointment time in Central Time
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(start);

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value])
    );

    const localDate =
      `${values.year}-${values.month}-${values.day}`;

    const hour = Number(values.hour);
    const minute = Number(values.minute);
    const second = Number(values.second);

    // Only Monday-Friday
    const [year, month, day] = localDate.split("-").map(Number);

    const weekday = new Date(
      Date.UTC(year, month - 1, day)
    ).getUTCDay();

    if (weekday === 0 || weekday === 6) {
      return NextResponse.json(
        { error: "Appointments are only available Monday through Friday" },
        { status: 400 }
      );
    }

    // 9 AM through 4:30 PM start times
    if (
      hour < 9 ||
      hour >= 17 ||
      (minute !== 0 && minute !== 30) ||
      second !== 0
    ) {
      return NextResponse.json(
        { error: "Appointment must start between 9 AM and 5 PM Central Time, on a 30-minute interval" },
        { status: 400 }
      );
    }

    // Verify that the time is not in the past
    if (start <= new Date()) {
      return NextResponse.json(
        { error: "Cannot schedule an appointment in the past" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Verify patient account
    const { data: patientResult, error: patientError } =
      await admin.auth.admin.getUserById(patient_id);

    if (
      patientError ||
      !patientResult.user ||
      patientResult.user.app_metadata?.role !== "patient"
    ) {
      return NextResponse.json(
        { error: "Invalid patient" },
        { status: 400 }
      );
    }

    // Verify doctor account
    const { data: doctorResult, error: doctorError } =
      await admin.auth.admin.getUserById(attending_employee_id);

    if (
      doctorError ||
      !doctorResult.user ||
      doctorResult.user.app_metadata?.role !== "doctor"
    ) {
      return NextResponse.json(
        { error: "Invalid doctor" },
        { status: 400 }
      );
    }

    // Calculate appointment end
    const end = new Date(
      start.getTime() + APPOINTMENT_DURATION * 60_000
    );

    // Check for overlapping appointments
    const { data: conflicts, error: conflictError } = await admin
      .from("appointments")
      .select("id")
      .eq("attending_employee_id", attending_employee_id)
      .eq("status", "scheduled")
      .lt("scheduled_start_at", end.toISOString())
      .gt("scheduled_end_at", start.toISOString());

    if (conflictError) {
      return NextResponse.json(
        { error: conflictError.message },
        { status: 500 }
      );
    }

    if (conflicts && conflicts.length > 0) {
      return NextResponse.json(
        { error: "This doctor already has an appointment at that time" },
        { status: 409 }
      );
    }

    // Create appointment
    const { data: appointment, error: insertError } = await admin
      .from("appointments")
      .insert({
        patient_id,
        attending_employee_id,
        scheduled_start_at: start.toISOString(),
        duration_minutes: APPOINTMENT_DURATION,
        appointment_type,
        status: "scheduled",
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: "Appointment created successfully",
        appointment,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("POST appointment error:", error);

    return NextResponse.json(
      { error: "Failed to create appointment" },
      { status: 500 }
    );
  }
}

