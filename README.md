# AI Seizure Event Tracker

A seizure-care web app for pets. It is the second iteration of an earlier journal prototype ([epileptic-luna](https://github.com/zing96/epileptic-luna)) and shifts the focus from logging to analysis over time.

Live prototype: https://tracker.gavinz.work

## The problem

Seizures are hard to understand one event at a time. The useful questions are about patterns: how events cluster, whether severity is trending, how recovery looks, and whether a caregiver's hunch that an event is coming turns out to be right. Caregivers also have to bring a clear record to a vet.

## What it does

- **One-tap capture.** Starting an event starts the timer immediately. Details are filled in afterward, because the moment itself is the wrong time for forms.
- **Longitudinal record.** Events, clusters, recovery, severity, notes, and caregiver predictions are stored per patient.
- **Pattern analysis.** An AI step reads the full record and proposes four to seven patterns. Each one carries a category, a timeframe, a confidence level, a statement of what the data cannot tell us, and links to the specific events it is based on.
- **Vet report.** A printable summary of the record.

## How the AI step is constrained

- The prompt tells the model to be conservative, never diagnose, never recommend medication changes, and always state limitations.
- Every insight must cite event ids. Ids that do not exist in the record are discarded before anything is saved.
- Confidence is limited to low, moderate, or high, and anything else defaults to moderate.
- Insights are shown with their evidence and limitations, not as bare conclusions.

## Status and limits

This is an unfinished prototype built with AI-assisted development.

- It is built around a single patient record.
- Insight quality has not been evaluated systematically. The evidence-id check guards against invented citations, not against weak reasoning.
- It is not medical software and gives no veterinary advice.

## Stack

TanStack Start, React 19, TypeScript, Tailwind CSS, Supabase (Postgres), and Gemini 2.5 Flash through the Lovable AI gateway. Date handling has unit tests in `src/lib`.

## Run locally

```sh
npm install
npm run dev
```

A Supabase project and the environment variables used in `src/integrations/supabase` are required.
