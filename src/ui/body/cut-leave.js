const fingerprint = (plan) => JSON.stringify([plan.parts, [...plan.owners]]);

export function rememberPlan(cut) {
  cut.opened = fingerprint(cut.plan);
}

export const corrected = (cut) => fingerprint(cut.plan) !== cut.opened;
