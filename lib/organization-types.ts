type OrganizationType="universities"|"research_labs"|"labs"|"medical_facilities"|"independent_researcher"|"other_research";

export type { OrganizationType };

export const ORGANIZATION_TYPES: { value: OrganizationType; label: string }[] = [
  { value: "universities", label: "Universities" },
  { value: "research_labs", label: "Research Labs / Institutions" },
  { value: "labs", label: "Labs" },
  { value: "medical_facilities", label: "Medical Facilities" },
  { value: "independent_researcher", label: "Independent Researcher" },
  { value: "other_research", label: "Other Research" },
];

export function organizationTypeLabel(type: OrganizationType | undefined | null): string {
  if (!type) return "";
  return ORGANIZATION_TYPES.find((t) => t.value === type)?.label ?? type;
}

/** Only Labs and Research Labs require an NMI number. */
export function organizationRequiresNmi(type: OrganizationType | "" | null | undefined): boolean {
  if (!type) return false;
  return type === "labs" || type === "research_labs";
}

export function organizationNameLabel(type: OrganizationType): string {
  switch (type) {
    case "independent_researcher":
      return "Your name or research entity";
    case "labs":
      return "Lab name";
    case "universities":
      return "University name";
    case "medical_facilities":
      return "Facility name";
    case "research_labs":
      return "Lab / institution name";
    case "other_research":
      return "Organization name";
    default:
      return "Organization / lab name";
  }
}

/** Display string for admin / account views */
export function formatOrganization(
  type: OrganizationType | undefined | null,
  name: string | undefined | null,
): string | null {
  if (!type && !name?.trim()) return null;
  const label = organizationTypeLabel(type);
  if (label && name?.trim()) return `${label} — ${name.trim()}`;
  if (name?.trim()) return name.trim();
  if (label) return label;
  return null;
}
