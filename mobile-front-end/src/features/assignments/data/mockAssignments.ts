export type AssignmentStatus = "ToDo" | "Completed" | "Late";

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  teacher: string;
  dueDate: string;
  description: string;
  status: AssignmentStatus;
  attachments: string[];
}

export const mockAssignments: Assignment[] = [
  {
    id: "math-quadratics",
    title: "Quadratic Equations Practice",
    subject: "Mathematics",
    teacher: "Mr. D. Perera",
    dueDate: "Nov 21, 2026",
    description: "Complete exercises 3.1 to 3.4 in the Mathematics workbook.",
    status: "ToDo",
    attachments: ["Quadratic_Equations.pdf"]
  },
  {
    id: "science-plant-cells",
    title: "Plant Cell Diagram",
    subject: "Science",
    teacher: "Ms. Silva",
    dueDate: "Nov 22, 2026",
    description: "Draw and label a plant cell, then submit the answer sheet at school.",
    status: "ToDo",
    attachments: ["Plant_Cell_Guide.pdf"]
  },
  {
    id: "english-essay",
    title: "My School Essay",
    subject: "English",
    teacher: "Mrs. Fernando",
    dueDate: "Nov 20, 2026",
    description: "Write a 250-word essay describing your favourite school activity.",
    status: "Late",
    attachments: []
  },
  {
    id: "history-kandy",
    title: "Kandy Kingdom Timeline",
    subject: "History",
    teacher: "Mr. Jayasinghe",
    dueDate: "Nov 18, 2026",
    description: "Create a timeline of the main events of the Kingdom of Kandy.",
    status: "Completed",
    attachments: ["History_Timeline.docx"]
  }
];
