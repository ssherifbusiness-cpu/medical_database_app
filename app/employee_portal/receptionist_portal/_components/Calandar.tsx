'use client'

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react"

type CalandarProps = {
  onDateSelect: (date: string) => void
  selectedDate: string
}

export default function Calandar({ onDateSelect, selectedDate }: CalandarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()

  const days = Array.from(
    { length: daysInMonth },
    (_, index) => index + 1
  )

  function previousMonth() {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  function nextMonth() {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  return (
    <div className="flex flex-col gap-2 p-2">
      <div className="flex justify-between">
        <button className="flex hover:bg-[var(--background-offset)] px-3 rounded-lg text-sm items-center gap-2 justify-center" type="button" onClick={previousMonth}>
          <ArrowLeft />
          <div>Previous</div>
        </button>
        <h2 className="text-lg">{currentDate.toLocaleString("default", { month: "long", year: "numeric", })}</h2>
        <button className="flex hover:bg-[var(--background-offset)] px-3 rounded-lg text-sm items-center gap-2 justify-center" type="button" onClick={nextMonth}>
          <div>Next</div>
          <ArrowRight />
        </button>
      </div>

      <div className="px-4 flex gap-2 bg-[var(--background-offset)] items-center justify-center rounded-full">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
          .map(day => (
            <div className="rounded text-center w-10" key={day}>{day}</div>
          ))}
      </div>

      <div className="grid grid-cols-7 text-center">
        {Array.from({ length: firstDay }).map((_, index) => (
          <div key={`empty-${index}`} />
        ))}

        {days.map(day => {
          const formattedDate = [
            year,
            String(month + 1).padStart(2, "0"),
            String(day).padStart(2, "0"),
          ].join("-")

          const isSelected = selectedDate === formattedDate

          return (
            <button
              className={`w-10 border border-[var(--background)] hover:border-[var(--foreground)] hover:bg-[var(--color-action)] hover:text-white rounded-full

              ${isSelected
                  ? "bg-[var(--color-action)] border-[var(--foreground)]"
                  : ""
                }`}
              type="button"
              key={day}
              onClick={() => onDateSelect(formattedDate)}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
