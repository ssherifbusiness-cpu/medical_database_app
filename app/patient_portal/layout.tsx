import Sidebar from "./_components/Sidebar";
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'


export default async function PatientLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user || user.app_metadata?.role !== "patient") {
    redirect("/");
  }
  
    const { data: patient } = await supabase
    .from("patients")
    .select("first_name, last_name")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  const patientName = [patient?.first_name, patient?.last_name].filter(Boolean).join(" ");

  const displayName =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email?.split("@")[0] ??
    "";

  return (
    <div className="flex w-max min-w-full">
      <div className="sticky top-[var(--header-height)] h-[calc(100vh-var(--header-height))] shrink-0 z-1">
        <Sidebar name={patientName || displayName} />
      </div>
      <div className="p-2 min-w-0 flex-1 p-2 overflow-x-auto">
        {children}
      </div>
    </div>
  );
}
