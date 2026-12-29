import type { Order, Service, Stage } from "../generated/prisma/client";
import { prisma } from "./db";
import { getDueDate, getUrgency } from "./due-dates";
import { formatDay, SERVICE_LABELS } from "./labels";
import { getStep } from "./stage-rules";

// Everything the customer page may show. Hold reasons, staff names and the
// words "late" and "at risk" are for the team, so they are left out.
export type CustomerStatus = {
  reference: string;
  service: string;
  step: number; // 0 is Received, 4 is Delivered
  paused: boolean;
  headline: string;
  nextStep: string;
  timing: string;
};

const MESSAGES: Record<Stage, { headline: string; nextStep: string }> = {
  RECEIVED: {
    headline: "We have your order",
    nextStep: "Next, we'll check your documents.",
  },
  DOCS_CHECKED: {
    headline: "We've checked your documents",
    nextStep: "Next, we'll submit your request.",
  },
  SUBMITTED: {
    headline: "We've submitted your request",
    nextStep: "We're waiting for your document to be issued.",
  },
  ISSUED: {
    headline: "Your document has been issued",
    nextStep: "Next, we'll deliver it to you.",
  },
  DELIVERED: {
    headline: "Your order has been delivered",
    nextStep: "There's nothing more you need to do.",
  },
  ON_HOLD: {
    headline: "Your order is paused",
    nextStep: "We need to sort something out first. Contact us and we'll tell you what's needed.",
  },
};

type StatusInput = {
  reference: string;
  service: Service;
  receivedOn: string;
  stage: Stage;
  stageSince: string;
  heldFrom: Stage | null;
};

function getTiming(order: StatusInput, today: string): string {
  if (order.stage === "DELIVERED") return `Delivered on ${formatDay(order.stageSince)}.`;
  if (getUrgency(order, today) === "LATE") {
    return "This is taking longer than we planned. We're sorry for the delay.";
  }
  if (order.stage === "ON_HOLD") return "We'll give you a date once your order is moving again.";
  return `We expect to finish by ${formatDay(getDueDate(order))}.`;
}

export function toCustomerStatus(order: StatusInput, today: string): CustomerStatus {
  return {
    reference: order.reference,
    service: SERVICE_LABELS[order.service],
    step: getStep(order),
    paused: order.stage === "ON_HOLD",
    ...MESSAGES[order.stage],
    timing: getTiming(order, today),
  };
}

// Gives null for a wrong reference and for a wrong email, so nobody can use
// this page to find out which order numbers exist.
export async function findCustomerOrder(reference: string, email: string): Promise<Order | null> {
  return prisma.order.findFirst({
    where: { reference: reference.trim().toUpperCase(), email: email.trim().toLowerCase() },
  });
}
