export const statuses = ["Open", "In progress", "Resolved"];
export const priorities = ["High", "Medium", "Low"];
export const nextStatus = {
  Open: "In progress",
  "In progress": "Resolved",
  Resolved: "Open",
};
