import type { Job, JobSource } from "../types";

export type BoardConfig = { provider: JobSource; slug: string; region?: "eu" };

/** seed/ats-boards.json: company id → board. */
export type BoardsFile = Record<string, BoardConfig>;

/** data/jobs.json, written by scripts/sync-jobs.ts in fallback mode. */
export type JobsFile = {
  generatedAt: string;
  source: "live" | "snapshot";
  companies: Record<
    string,
    {
      provider: JobSource;
      boardUrl: string;
      /** Relevant open roles on the board (can be more than `jobs` for the snapshot). */
      total: number;
      jobs: Job[];
    }
  >;
};
