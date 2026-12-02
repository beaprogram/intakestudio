export const demo = {
  grove: {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Grove Community Centre",
    form: "30000000-0000-4000-8000-000000000001",
    version: "40000000-0000-4000-8000-000000000001",
  },
  bay: {
    id: "10000000-0000-4000-8000-000000000002",
    name: "Bay Arts Society",
    form: "30000000-0000-4000-8000-000000000002",
    version: "40000000-0000-4000-8000-000000000002",
  },
};
export const accounts = {
  "grove-applicant": {
    id: "20000000-0000-4000-8000-000000000001",
    org: demo.grove.id,
    name: "Alex Reader",
    role: "applicant",
  },
  "grove-staff": {
    id: "20000000-0000-4000-8000-000000000002",
    org: demo.grove.id,
    name: "Morgan Hall",
    role: "staff",
  },
  "bay-applicant": {
    id: "20000000-0000-4000-8000-000000000003",
    org: demo.bay.id,
    name: "Jordan River",
    role: "applicant",
  },
  "bay-staff": {
    id: "20000000-0000-4000-8000-000000000004",
    org: demo.bay.id,
    name: "Taylor Reed",
    role: "staff",
  },
};
export const firstFields = [
  {
    key: "contact",
    label: "Contact name",
    type: "text",
    required: true,
    options: [],
  },
  {
    key: "summary",
    label: "Why are you applying?",
    type: "textarea",
    required: true,
    options: [],
  },
  {
    key: "slot",
    label: "Preferred session",
    type: "select",
    required: false,
    options: ["Afternoon", "Evening"],
  },
];
