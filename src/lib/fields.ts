import type { FieldId } from "./types";

type Field = {
  label: string;
  weight: number;
  many: boolean;
  required: boolean;
  question: string;
};

export const FIELDS: Record<FieldId, Field> = {
  project: {
    label: "Project",
    weight: 100,
    many: false,
    required: true,
    question: "What exactly would you like us to build?",
  },
  pages: {
    label: "Number of pages",
    weight: 90,
    many: false,
    required: true,
    question: "How many pages do you need, and what are they?",
  },
  page_names: {
    label: "Page names",
    weight: 72,
    many: false,
    required: false,
    question: "Which pages should there be? For example Home, About, Contact.",
  },
  features: {
    label: "Features",
    weight: 95,
    many: true,
    required: true,
    question: "What should visitors be able to do on it? For example book, buy or send a message.",
  },
  payment: {
    label: "Online payment",
    weight: 82,
    many: false,
    required: false,
    question: "Should customers pay online? If yes, which methods (UPI, card, cash on delivery)?",
  },
  style: {
    label: "Look and style",
    weight: 55,
    many: true,
    required: false,
    question: "Do you have brand colours, or two or three sites whose look you like?",
  },
  content: {
    label: "Text and photos",
    weight: 80,
    many: true,
    required: true,
    question: "Who will provide the text, photos and logo, and by when?",
  },
  tech: {
    label: "Technical needs",
    weight: 50,
    many: true,
    required: false,
    question: "Are there any technical needs we should know about?",
  },
  hosting: {
    label: "Domain and hosting",
    weight: 48,
    many: false,
    required: true,
    question: "Do you already have a domain name and hosting?",
  },
  audience: {
    label: "Audience",
    weight: 30,
    many: false,
    required: false,
    question: "Who will mainly use it?",
  },
  deadline: {
    label: "Deadline",
    weight: 88,
    many: false,
    required: true,
    question: "What exact date do you need it by?",
  },
  budget: {
    label: "Budget",
    weight: 78,
    many: false,
    required: true,
    question: "What budget do you have in mind?",
  },
  approval: {
    label: "Who approves",
    weight: 45,
    many: false,
    required: true,
    question: "Who gives the final approval on your side?",
  },
  done: {
    label: "Definition of done",
    weight: 70,
    many: false,
    required: true,
    question: "What must be working or handed over for you to call the project finished?",
  },
  exclusions: {
    label: "Not included",
    weight: 20,
    many: true,
    required: false,
    question: "Is there anything you do not want included?",
  },
};
