'use client'
type Patient = {
  id: number;
  auth_user_id: string | null;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  created_at: string;
};

type Doctor = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
};
import { createClient } from "@/utils/supabase/client"
import { useEffect, useRef, useState } from "react";
import { Trash } from "lucide-react"
import Calandar from "./Calandar"
import AppointmentTime from "./AppointmentTime";

export default function NewAppointment() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const [errorMessage, setErrorMessage] = useState('')
  const [patients, setPatients] = useState<Patient[]>([])
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [search, setSearch] = useState("")
  const [appointmentDate, setAppointmentDate] = useState("")
  const [appointmentTime, setAppointmentTime] = useState("")
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)


  useEffect(() => {
    async function fetchPatients() {
      const supabase = createClient()

      const { data, error } = await supabase
        .from("patients")
        .select("*")

      if (error) {
        setErrorMessage(error.message)
        return
      }
      setPatients(data ?? [])
    }
    fetchPatients()
  }, [])

  useEffect(() => {
    async function fetchDoctors() {
      const response = await fetch("/api/doctors")
      const result = await response.json()
      if (!response.ok) {
        setErrorMessage(result.error || "Failed to fetch doctors")
        return
      }
      setDoctors(result.doctors)
    }
    fetchDoctors()
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current && !menuRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }

    } document.addEventListener('mouseup', handleClickOutside);

    return () => {
      document.removeEventListener('mouseup', handleClickOutside);
    }
  }, []);


  async function newAppointment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("")

    if (!selectedPatient?.auth_user_id) {
      setErrorMessage("Please select a patient");
      return
    }

    if (!selectedDoctor) {
      setErrorMessage("Please select a doctor")
      return
    }
    if (!appointmentDate || !appointmentTime) {
      setErrorMessage("Please select a date and time")
      return
    }

    const response = await fetch("/api/receptionist/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        patient_id: selectedPatient.auth_user_id,
        attending_employee_id: selectedDoctor.id,
        scheduled_start_at: appointmentTime,
        duration_minutes: 30,
        appointment_type: "general"
      })
    })

    const result = await response.json()

    if (!response.ok) {
      setErrorMessage(result.error || "Failed to create appointment")
      return
    }

    setOpen(false)
    setSelectedPatient(null)
    setSelectedDoctor(null)
    setAppointmentDate("")
    setAppointmentTime("")


  }

  return (
    <div ref={menuRef} className="">
      <button onClick={() => { setOpen(!open) }} className="action_button">+ New Appointment</button>
      {open && (
        <div className="z-2  fixed inset-0 m-auto w-[75vw] h-[75vh]">
          <button onClick={() => setOpen(!open)} className="z-3 bg-red-100 border-red-400 border-4 absolute rounded-full p-1 top-0 -right-12 flex w-10 h-10 items-center justify-center hover:bg-red-200 right-0 right-[-16] top-[-16]">❌</button>
          <div className="card overflow-scroll z-2">

            <form onSubmit={newAppointment} className="flex flex-col gap-4">
              {errorMessage && (
                <div className="text-white text-xs bg-red-400 p-2 rounded flex justify-between">
                  <b><p className="">{errorMessage}</p></b>
                  <p className="bg-red-500 rounded-full">❕</p>
                </div>
              )}

              <h1 className="text-2xl"><b>Create a new appointment</b></h1>

              <select
                required
                className="outline p-2"
                value={selectedDoctor?.id ?? ""}
                onChange={(e) => {
                  const doctor = doctors.find(
                    (doctor) => doctor.id === e.target.value
                  )
                  setSelectedDoctor(doctor ?? null)
                }}
              >
                <option value="" disabled >Pick A Doctor</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.first_name || doctor.last_name
                      ? `${doctor.first_name} ${doctor.last_name} `
                      : doctor.email
                    }
                  </option>
                ))}
              </select>
              {
                selectedDoctor && (
                  <div className="border p-2 flex flex-col gap-2">
                    <label htmlFor="search-patients">Search</label>
                    <input id="search-patients" className="p-2 " type="search" placeholder="Search Patients..." value={search} onChange={(e) => setSearch(e.target.value)} />
                    <div className="overflow-scroll max-h-20">
                      <table className="w-full items-center text-center">
                        <tbody>
                          {patients.filter((patient) =>
                            `${patient.first_name} ${patient.last_name} `.toLowerCase().includes(search.toLowerCase())
                          ).map((patient) =>
                            <tr key={patient.id} onClick={() => {
                              setSelectedPatient(patient)
                              setErrorMessage("")
                            }} className={`cursor - pointer ${selectedPatient?.id === patient.id ? "bg-[var(--color-action)]" : ""} `}>
                              <td className="">{patient.first_name} {patient.last_name}</td>
                            </tr>
                          )
                          }
                          {patients.length === 0 && (
                            <tr>
                              <td>No Patients Found</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    {selectedPatient && (
                      <div className="p-8 rounded">
                        <p className="text-lg">Selected Patient</p>
                        <div className="flex gap-2">
                          <p>{selectedPatient.first_name} {selectedPatient.last_name}</p>
                          <button type="button" onClick={() => setSelectedPatient(null)}>
                            <Trash />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              }
              {selectedPatient && (
                <div>
                  <Calandar onDateSelect={setAppointmentDate} selectedDate={appointmentDate} />

                  {appointmentDate && (
                    <div className="flex flex-col gap-2">
                      <label htmlFor="appointment-time">Appointment Time</label>
                      <AppointmentTime
                        doctorId={selectedDoctor!.id}
                        selectedDate={appointmentDate}
                        selectedTime={appointmentTime}
                        onTimeSelect={setAppointmentTime}
                      />
                    </div>
                  )}
                </div>
              )}
              <button className="action_button w-full" type="submit" >Submit button</button>
            </form>
          </div >
        </div >
      )
      }
    </div >

  )
}
