import type { FormSummary, Workspace } from "@/types/form";

export const MOCK_WORKSPACES: Workspace[] = [
  {
    id: "ws-personal",
    name: "My workspace",
    plan: "Free",
  },
  {
    id: "ws-product",
    name: "Product & Research",
    plan: "Plus",
  },
];

/**
 * Temporary client-side sample forms used until backend API integration
 * is implemented in a later module.
 */
export const INITIAL_MOCK_FORMS: FormSummary[] = [
  {
    id: "frm-customer-onboarding",
    title: "Customer Onboarding Survey",
    status: "published",
    responseCount: 142,
    updatedAt: "2026-12-12T03:00:00.000Z",
    createdAt: "2026-11-18T10:00:00.000Z",
    questionCount: 6,
    shareUrl: "https://form.typeform.local/to/customer-onboarding",
    accentColor: "#262627",
    questions: [
      {
        id: "q-1",
        type: "short_text",
        title: "What's your name?",
        required: true,
      },
      {
        id: "q-2",
        type: "email",
        title: "Which email should we use for your workspace?",
        required: true,
      },
      {
        id: "q-3",
        type: "multiple_choice",
        title: "What brings you here today?",
        required: true,
        options: [
          { id: "opt-1", label: "Customer feedback" },
          { id: "opt-2", label: "Lead generation" },
          { id: "opt-3", label: "User research" },
        ],
      },
    ],
  },
  {
    id: "frm-q4-product-feedback",
    title: "Q4 Product Feedback & NPS",
    status: "published",
    responseCount: 89,
    updatedAt: "2026-12-11T04:00:00.000Z",
    createdAt: "2026-11-25T14:30:00.000Z",
    questionCount: 5,
    shareUrl: "https://form.typeform.local/to/q4-product-feedback",
    accentColor: "#3B82F6",
    questions: [
      {
        id: "q-4",
        type: "rating",
        title: "How likely are you to recommend us to a colleague?",
        required: true,
      },
      {
        id: "q-5",
        type: "long_text",
        title: "What is one thing we could improve?",
        required: false,
      },
    ],
  },
  {
    id: "frm-design-sprint-rsvp",
    title: "Design Sprint Workshop RSVP",
    status: "draft",
    responseCount: 0,
    updatedAt: "2026-12-08T15:00:00.000Z",
    createdAt: "2026-12-01T09:15:00.000Z",
    questionCount: 4,
    accentColor: "#D97706",
    questions: [
      {
        id: "q-6",
        type: "yes_no",
        title: "Will you be joining the in-person session?",
        required: true,
      },
    ],
  },
  {
    id: "frm-beta-access-waitlist",
    title: "Beta Access Waitlist",
    status: "published",
    responseCount: 1204,
    updatedAt: "2026-12-06T12:00:00.000Z",
    createdAt: "2026-10-12T16:45:00.000Z",
    questionCount: 3,
    shareUrl: "https://form.typeform.local/to/beta-access-waitlist",
    accentColor: "#15803D",
    questions: [
      {
        id: "q-7",
        type: "email",
        title: "Where should we send your invite?",
        required: true,
      },
    ],
  },
  {
    id: "frm-candidate-intake",
    title: "Frontend Engineer Candidate Intake",
    status: "draft",
    responseCount: 0,
    updatedAt: "2026-11-28T11:20:00.000Z",
    createdAt: "2026-11-20T08:00:00.000Z",
    questionCount: 7,
    accentColor: "#7C3AED",
    questions: [
      {
        id: "q-8",
        type: "short_text",
        title: "Link to your portfolio or GitHub profile",
        required: false,
      },
    ],
  },
];
