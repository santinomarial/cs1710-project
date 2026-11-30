// Our name-based rule, not an ICE field: universities and hospitals are
// identified from the reported employer name only.
export function employerType(name) {
  if (/universit|college|institute of technology|^virginia tech$/i.test(name)) return "university";
  if (/hospital/i.test(name)) return "hospital";
  return "other";
}

export const employerTypes = {
  university: "Universities",
  hospital: "Hospitals",
  other: "Companies & other organizations",
};
