import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Poll delivery providers for status updates every 30 minutes
crons.interval(
  "poll-yalidine-statuses",
  { minutes: 30 },
  internal.delivery.pollDeliveryStatuses,
);

export default crons;
