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
  ["Product", /\b(product (manager|lead|owner|director)|head of product|vp,? product|chief product)\b/i],
  ["Data & AI", /\b(machine learning|ml|ai|computer vision|data scien\w*|scientist|data engineer|data platform|analytics engineer|data analyst)\b/i],
  ["Engineering", /\b(engineer(ing)?|developer|technical staff|programmer|architect|devops|sre|cto|firmware|fpga|qa|test automation|security)\b/i],
  ["Operations", /\b(operations|support|procurement|researcher|recruit\w*|talent|people|hr|finance|accountant|legal|counsel|office|delivery manager|customer success|manufacturing|supply chain|executive assistant)\b/i],
];

export function jobCategory(title: string): JobCategory {
  for (const [cat, re] of RULES) if (re.test(title)) return cat;
  return "Other";
}
