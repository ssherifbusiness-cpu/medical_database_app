'use client'
import { useEffect, useState } from "react";

type Slot = {
  start: string
  label: string
}

type AppointmentTimeProps = {
  doctorId: string
  selectedDate: string
  selectedTime: string
  onTimeSelect: (time: string) => void
}

export default function AppointmentTime({
  doctorId,
  selectedDate,
  selectedTime,
  onTimeSelect,
}: AppointmentTimeProps) {
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  useEffect(() => {
    if (!doctorId || !selectedDate) {
      return
    }
    const controller = new AbortController()
    async function fetchAvailability() {
      setLoading(true)
      setErrorMessage("")
      setSlots([])
      onTimeSelect("")

      try {
        const response = await fetch(
          `/api/receptionist/appointments/availability?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(selectedDate)}`,
          { signal: controller.signal }
        )
        const result = await response.json()
        if (!response.ok) {
          setErrorMessage(
            result.error || "Failed to load available times"
          )
          return
        }
        setSlots(result.slots ?? [])
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return
        }
        setErrorMessage("Something went wrong loading nappointment times")
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }
    console.log("Doctor ID:", doctorId);
    console.log("Selected date:", selectedDate);
    fetchAvailability()

    return () => controller.abort()

  }, [doctorId, selectedDate])

  if (loading) {
    return <p> Loading available times...</p >
  }
  if (errorMessage) {
    return (
      <p className="text-red-500">{errorMessage}</p>
    )
  }
  if (slots.length === 0) {
    return (
      <p>No available appointment times for this date</p>
    )
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {slots.map((slot) => (
        <button
          type="button"
          key={slot.start}
          onClick={() => onTimeSelect(slot.start)}
          className={`border rounded p-3 hover:bg-[var(--color-action)] ${selectedTime === slot.start
            ? "bg-[var(--color-action)] border-black"
            : ""
            }`}> {slot.label}</button>
      ))}
    </div>
  )
}

