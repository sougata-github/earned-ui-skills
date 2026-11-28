// The answer the film plays after send, practical for the prompt: Q3 churn
// by plan and a short summary for the team. The numbers are the film's own
// sample data.

export const TITLE = "Q3 churn by plan"

export const REASONING =
  "The team wants Q3 churn split by plan and a note they can paste into a channel. Churn here means a plan's cancellations in the quarter over its customers on July 1, so I need the billing export, not the product events. I'll read subscriptions.csv, keep cancellations from July to September and group them by plan, with Q2 for comparison. Trials never paid, so they stay out. Then a chart, and the summary in plain words."

/** The task, running then done, and its steps (running, done). */
export const TASK = {
  running: "Pulling the Q3 billing data",
  done: "Pulled the Q3 billing data",
  steps: [
    ["Reading billing/subscriptions.csv", "Read billing/subscriptions.csv"],
    ["Keeping cancellations from July to September", "Kept cancellations from July to September"],
    ["Grouping churn by plan", "Grouped churn by plan"],
  ],
} as const

export const COMMAND = "pnpm tsx scripts/churn-chart.ts"

export const STACK = `TypeError: Cannot read properties of null (reading 'plan')
    at toRow (scripts/churn-chart.ts:18:31)
    at Array.map (<anonymous>)
    at buildSeries (scripts/churn-chart.ts:42:20)
    at main (scripts/churn-chart.ts:57:3)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)`

export type Block = { kind: "p" | "li" | "quote"; text: string }

export const REPLY: Block[] = [
  { kind: "p", text: "Churn rose on Starter and held or fell on the larger plans." },
  { kind: "li", text: "Starter: 6.1% a month, up from 4.8% in Q2" },
  { kind: "li", text: "Team: 3.2%, flat on Q2" },
  { kind: "li", text: "Business: 1.4%, down from 1.9%" },
  { kind: "p", text: "A draft for the team:" },
  {
    kind: "quote",
    text: "Q3 churn came almost entirely from Starter, most of it in the first 60 days. Team held steady and Business improved. Next, we try an onboarding check-in for new Starter accounts.",
  },
  {
    kind: "p",
    text: "12 rows have no plan, which broke the chart script, so they are left out of these numbers. Want me to fix the export and draw the chart?",
  },
]

export const words = (text: string) => text.split(" ")
export const REASONING_WORDS = words(REASONING).length
export const REPLY_WORDS = REPLY.reduce((n, block) => n + words(block.text).length, 0)
