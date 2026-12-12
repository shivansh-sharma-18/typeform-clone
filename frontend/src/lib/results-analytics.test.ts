import assert from "node:assert/strict";
import test from "node:test";
import {
  computeNumberStats,
  computeRatingStats,
  formatResponseTimestamp,
  parseIsoTimestamp,
} from "./results-analytics";
import type { FormResponse, Question } from "../types/form";

test("parseIsoTimestamp preserves Z, explicit offsets, and treats naive strings as UTC", () => {
  const withZ = parseIsoTimestamp("2026-12-12T12:25:58.192643Z");
  const naiveT = parseIsoTimestamp("2026-12-12T12:25:58.192643");
  const naiveSpace = parseIsoTimestamp("2026-12-12 12:25:58.192643");
  const withOffset = parseIsoTimestamp("2026-12-12T17:55:58.192643+05:30");

  assert.equal(withZ.getTime(), naiveT.getTime());
  assert.equal(withZ.getTime(), naiveSpace.getTime());
  assert.equal(withZ.getTime(), withOffset.getTime());
});

test("formatResponseTimestamp converts UTC timestamp to Asia/Kolkata accurately", () => {
  const formattedZ = formatResponseTimestamp(
    "2026-12-12T12:25:58.192643Z",
    "Asia/Kolkata"
  );
  const formattedNaive = formatResponseTimestamp(
    "2026-12-12T12:25:58.192643",
    "Asia/Kolkata"
  );

  assert.equal(formattedZ, "Dec 12, 2026, 5:55 PM");
  assert.equal(formattedNaive, "Dec 12, 2026, 5:55 PM");
});

test("computeNumberStats and computeRatingStats handle empty and skipped answers safely", () => {
  const numQuestion: Question = {
    id: "q-num",
    type: "number",
    title: "Team size",
    required: false,
  };
  const ratingQuestion: Question = {
    id: "q-rate",
    type: "rating",
    title: "Score",
    required: false,
    ratingConfig: { min: 1, max: 5, minLabel: "Low", maxLabel: "High" },
  };
  const responses: FormResponse[] = [
    {
      id: "r1",
      formId: "f1",
      answers: [
        { questionId: "q-num", value: 10 },
        { questionId: "q-rate", value: null },
      ],
      submittedAt: "2026-12-12T12:00:00Z",
    },
    {
      id: "r2",
      formId: "f1",
      answers: [
        { questionId: "q-num", value: 20 },
        { questionId: "q-rate", value: 5 },
      ],
      submittedAt: "2026-12-12T12:05:00Z",
    },
  ];

  assert.deepEqual(computeNumberStats(numQuestion, []), {
    count: 0,
    average: null,
    min: null,
    max: null,
  });
  assert.deepEqual(computeNumberStats(numQuestion, responses), {
    count: 2,
    average: 15,
    min: 10,
    max: 20,
  });

  const ratingStats = computeRatingStats(ratingQuestion, responses);
  assert.equal(ratingStats.count, 1);
  assert.equal(ratingStats.average, 5);
  assert.equal(ratingStats.distribution.length, 5);
  assert.equal(ratingStats.distribution[4].percentage, 100);
});
