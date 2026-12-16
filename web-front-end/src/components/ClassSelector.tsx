interface ClassSelectorProps {
  selectedClass: string
  onChange: (classId: string) => void
  classes: Array<{ id: string; name: string }>
}

export default function ClassSelector({ selectedClass, onChange, classes }: ClassSelectorProps) {
  return (
    <select
      value={selectedClass}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-md border border-[#c9ced9] bg-white px-3 text-sm font-normal text-[#25272c] outline-none focus:border-[#9fa8b8]"
    >
      {classes.map((cls) => (
        <option key={cls.id} value={cls.id}>
          {cls.name}
        </option>
      ))}
    </select>
  )
}
