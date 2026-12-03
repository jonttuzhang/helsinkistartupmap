/**
 * Rough job function from a title, for the role filter on /jobs. Rules are checked in order;
 * the first match wins. Titles we can't place go to "Other". It is a convenience, not data:
 * the posting is always the source of truth.
 */
export const JOB_CATEGORIES = ["Engineering", "Data & AI", "Product", "Design", "Sales & Marketing", "Operations", "Other"] as const;
export type JobCategory = (typeof JOB_CATEGORIES)[number];

const RULES: [JobCategory, RegExp][] = [
  ["Sales & Marketing", /\b(sales|account executive|account manager|marketing|demand generation|gtm|go-to-market|pre-sales|solutions? engineer|business development|partnerships?|growth|brand|communications?|pr)\b/i],
  ["Design", /\b(design(er)?|ux|ui|artist|art director|illustrat\w*|animator)\b/i],
  ["Product", /\b(product (manager|management|lead|owner|director)|head of product|vp,? product|chief product|producer|game lead|program manager|release manager)\b/i],
  ["Data & AI", /\b(machine learning|ml|ai|computer vision|data scien\w*|scientist|data engineer|data platform|analytics engineer|data analyst|gis|image annotation)\b/i],
  ["Operations", /\b(tax|financial|finance|internal controls|sourcing|buyer|procurement|total rewards|expense|business partner|line of business)\b/i],
  ["Engineering", /\b(engineer(ing)?|developer|technical staff|programmer|architect|devops|sre|cto|firmware|fpga|qa|test|verification|technician|electronics|software|systems|editor & tools|configuration|security)\b/i],
  ["Operations", /\b(operations|support|researcher|recruit\w*|talent|people|hr|accountant|legal|counsel|office|delivery manager|customer success|manufacturing|production|supply chain|executive assistant|coordinator|safety|protective|strategy|training|mission|director|associate|specialist)\b/i],
];

export function jobCategory(title: string): JobCategory {
  for (const [cat, re] of RULES) if (re.test(title)) return cat;
  return "Other";
}
