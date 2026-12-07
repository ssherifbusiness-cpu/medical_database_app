import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const supabase = await createClient()
  const token = request.headers
    .get("Authorization")
    ?.replace("Bearer ", "")

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(token || undefined)

  if (authError || !user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    )
  }

  if (user.app_metadata?.role !== "receptionist") {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403 }
    )
  }
  const { userId } = await params
  const admin = createAdminClient()

  const { data: target, error: targetError } = await admin.auth.admin.getUserById(userId)

  if (targetError || !target.user) {
    return NextResponse.json(
      { error: "Patient not found" },
      { status: 404 }
    )
  }

  if (target.user.app_metadata?.role !== "patient") {
    return NextResponse.json(
      { error: "This user is not a patient" },
      { status: 400 },
    )
  }

  const { data: patient, error: lookupError } = await admin
    .from("patients")
    .select("id")
    .eq("auth_user_id", userId)
    .maybeSingle()

  if (lookupError) {
    return NextResponse.json(
      { error: lookupError.message },
      { status: 500 }
    )
  }
  const { error: deleteAuthError } = await admin.auth.admin.deleteUser(userId);

  if (deleteAuthError) {
    return NextResponse.json(
      { error: deleteAuthError.message },
      { status: 400 }
    )
  }

  if (patient) {
    const { error: deletePatientError } = await admin
      .from("patients")
      .delete()
      .eq("id", patient.id)

    if (deletePatientError) {
      return NextResponse.json(
        {
          error: "Auth user deleted, but patient recorded deletion failed: " +
            deletePatientError.message
        },
        { status: 500 }
      )
    }
  }
  return NextResponse.json({
    success: true,
    message: "Patient deleted"
  })
}
