import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"

export async function POST(request: Request) {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401 }
    )
  }

  if (user.app_metadata?.role != "receptionist") {
    return NextResponse.json(
      { error: "Not authorized" },
      { status: 403 }
    )
  }

  const { email, password, first_name, last_name } = await request.json()

  if (!email.trim() || !password || !first_name?.trim() || !last_name?.trim()) {
    return NextResponse.json(
      { error: "All fields are required" },
      { status: 400 }
    )
  }

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.createUser({
    email: email.trim(),
    password,
    email_confirm: true,
    app_metadata: {
      role: "patient",
    },
    user_metadata: {
      first_name: first_name.trim(),
      last_name: last_name.trim(),
    },
  })

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    )
  }

  const { data: patient, error: patientError } = await admin
    .from("patients")
    .insert({
      auth_user_id: data.user.id,
      first_name: first_name.trim(),
      last_name: last_name.trim(),
    })
    .select()
    .single()

  if (patientError) {
    await admin.auth.admin.deleteUser(data.user.id)

    return NextResponse.json(
      { error: patientError.message },
      { status: 500 }
    )
  }

  return NextResponse.json({
    message: "User created successfully",
    user: data.user,
    patient: patient,
  })
}

export async function GET() {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401 }
    )
  }
  if (user.app_metadata?.role !== "receptionist") {
    return NextResponse.json(
      { error: "Receptionists only" },
      { status: 401 }
    )
  }
  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.listUsers()

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    )
  }
  const patients = data.users.filter(
    (user) => user.app_metadata?.role === "patient"
  )
  return NextResponse.json({

    users: patients,
  })
}
