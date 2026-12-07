import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"

const TIMEZONE = "America/Chicago"
const APPOINTMENT_DURATION = 30
const OPENING_MINUTES = 9 * 60
const CLOSING_MINUTES = 17 * 60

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

function centralTimeToUTC(
  date: string,
  hour: number,
  minute: number
) {
  const [year, month, day] = date.split("-").map(Number)
  const target = Date.UTC(year, month - 1, day, hour, minute)

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    timeZoneName: "longOffset",
  })
  let guess = target
  for (let i = 0; i < 3; i++) {
    const parts = formatter.formatToParts(new Date(guess))

    const offset = parts.find(
      (part) => part.type === "timeZoneName"
    )?.value
    const match = offset?.match(/GMT([+-])(\d{2}):?(\d{2})/)

    if (!match) {
      throw new Error("Unable to determine timezone offset")
    }
    const sign = match[1] === "+" ? 1 : -1
    const offsetMinutes = sign * (Number(match[2]) * 60 + Number(match[3]))
    guess = target - offsetMinutes * 60000
  }
  return new Date(guess)
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Not Authenticated" },
        { status: 401 }
      )
    }
    const role = user.app_metadata?.role
    if (role !== "receptionist" && role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      )
    }
    const { searchParams } = new URL(request.url)

    const doctorId = searchParams.get("doctorId")
    const date = searchParams.get("date")

    if (!doctorId || !date || !isValidDate(date)) {
      return NextResponse.json(
        { error: "A valid doctor ID and date are requierd" },
        { status: 400 }
      )
    }
    const admin = createAdminClient()
    const { data: doctorResult, error: doctorError } = await admin.auth.admin.getUserById(doctorId)

    if (doctorError || !doctorResult.user || doctorResult.user.app_metadata?.role !== "doctor") {
      return NextResponse.json(
        { eerror: "Invalid doctor" },
        { status: 400 }
      )
    }
    const [year, month, day] = date.split("-").map(Number)
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
    if (weekday === 0 || weekday === 6) {
      return NextResponse.json({ slots: [] })
    }

    const dayStart = centralTimeToUTC(date, 0, 0)
    const dayEnd = centralTimeToUTC(date, 24, 0)

    const { data: appointments, error } = await admin
      .from("appointments")
      .select("scheduled_start_at, scheduled_end_at, duration_minutes, status")
      .eq("attending_employee_id", doctorId)
      .neq("status", "cancelled")
      .lt("scheduled_start_at", dayEnd.toISOString())
      .gt("scheduled_end_at", dayStart.toISOString())

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }
    const now = Date.now()

    const slots = []

    for (
      let minutes = OPENING_MINUTES;
      minutes + APPOINTMENT_DURATION <= CLOSING_MINUTES;
      minutes += APPOINTMENT_DURATION
    ) {
      const hour = Math.floor(minutes / 60)
      const minute = minutes % 60

      const start = centralTimeToUTC(date, hour, minute)
      const end = new Date(
        start.getTime() + APPOINTMENT_DURATION * 60000
      )
      if (start.getTime() <= now) { continue }
      const overlaps = appointments.some((appointment) => {
        const existingStart = new Date(
          appointment.scheduled_start_at
        ).getTime()

        const existingEnd = appointment.scheduled_end_at
          ? new Date(appointment.scheduled_end_at).getTime()
          : existingStart + (appointment.duration_minutes ?? APPOINTMENT_DURATION) * 60000

        return (
          start.getTime() < existingEnd &&
          end.getTime() > existingStart
        )
      })
      if (overlaps) { continue }
      slots.push({
        start: start.toISOString(),
        label: new Intl.DateTimeFormat("en-US", {
          timeZone: TIMEZONE,
          hour: "numeric",
          minute: "2-digit",
        }).format(start)
      })
    }
    return NextResponse.json({ slots })
  } catch (error) {
    console.error("Availability error:", error)
    return NextResponse.json(
      { error: "Failed to retreive availability" },
      { status: 500 }
    )
  }
}

