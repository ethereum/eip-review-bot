import {
    PullRequestReviewLike,
    getApprovedReviewersForHead,
    getLatestReviewsByUser,
} from "../reviews";

describe("getLatestReviewsByUser", () => {
    it("selects the latest review by submitted_at even when reviews are out of order", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 2,
                user: { login: "Alice" },
                state: "CHANGES_REQUESTED",
                commit_id: "sha-b",
                submitted_at: "2026-01-02T00:00:00Z",
            },
            {
                id: 1,
                user: { login: "alice" },
                state: "APPROVED",
                commit_id: "sha-b",
                submitted_at: "2026-01-01T00:00:00Z",
            },
        ];

        const latest = getLatestReviewsByUser(reviews);
        expect(latest.get("alice")?.state).toBe("CHANGES_REQUESTED");
        expect(latest.get("alice")?.id).toBe(2);
    });

    it("breaks timestamp ties using review id", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 10,
                user: { login: "bob" },
                state: "DISMISSED",
                commit_id: "sha-a",
                submitted_at: "2026-01-01T00:00:00Z",
            },
            {
                id: 9,
                user: { login: "bob" },
                state: "APPROVED",
                commit_id: "sha-a",
                submitted_at: "2026-01-01T00:00:00Z",
            },
        ];

        const latest = getLatestReviewsByUser(reviews);
        expect(latest.get("bob")?.state).toBe("DISMISSED");
        expect(latest.get("bob")?.id).toBe(10);
    });

    it("ignores PENDING reviews and reviews without a user login", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 1,
                user: { login: "carol" },
                state: "APPROVED",
                commit_id: "sha-head",
                submitted_at: "2026-01-01T00:00:00Z",
            },
            {
                id: 2,
                user: { login: "carol" },
                state: "PENDING",
                commit_id: "sha-head",
            },
            {
                id: 3,
                user: null,
                state: "APPROVED",
                commit_id: "sha-head",
                submitted_at: "2026-01-02T00:00:00Z",
            },
        ];

        const latest = getLatestReviewsByUser(reviews);
        expect(latest.size).toBe(1);
        expect(latest.get("carol")?.state).toBe("APPROVED");
    });
});

describe("getApprovedReviewersForHead", () => {
    it("does not count an APPROVED review from an earlier commit", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 1,
                user: { login: "reviewerA" },
                state: "APPROVED",
                commit_id: "commit-a",
                submitted_at: "2026-01-01T00:00:00Z",
            },
        ];

        const approved = getApprovedReviewersForHead(reviews, "commit-b");
        expect(approved.size).toBe(0);
    });

    it("counts a reviewer whose latest review is APPROVED for the exact head commit once", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 1,
                user: { login: "ReviewerA" },
                state: "APPROVED",
                commit_id: "commit-a",
                submitted_at: "2026-01-01T00:00:00Z",
            },
            {
                id: 2,
                user: { login: "reviewera" },
                state: "APPROVED",
                commit_id: "commit-b",
                submitted_at: "2026-01-02T00:00:00Z",
            },
            {
                id: 3,
                user: { login: "REVIEWERA" },
                state: "APPROVED",
                commit_id: "commit-b",
                submitted_at: "2026-01-03T00:00:00Z",
            },
        ];

        const approved = getApprovedReviewersForHead(reviews, "commit-b");
        expect(Array.from(approved)).toEqual(["reviewera"]);
    });

    it("does not count a reviewer whose latest review replaced an approval", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 1,
                user: { login: "alice" },
                state: "APPROVED",
                commit_id: "commit-b",
                submitted_at: "2026-01-01T00:00:00Z",
            },
            {
                id: 2,
                user: { login: "alice" },
                state: "CHANGES_REQUESTED",
                commit_id: "commit-b",
                submitted_at: "2026-01-02T00:00:00Z",
            },
            {
                id: 3,
                user: { login: "bob" },
                state: "APPROVED",
                commit_id: "commit-b",
                submitted_at: "2026-01-01T00:00:00Z",
            },
            {
                id: 4,
                user: { login: "bob" },
                state: "DISMISSED",
                commit_id: "commit-b",
                submitted_at: "2026-01-02T00:00:00Z",
            },
            {
                id: 5,
                user: { login: "carol" },
                state: "APPROVED",
                commit_id: "commit-b",
                submitted_at: "2026-01-01T00:00:00Z",
            },
            {
                id: 6,
                user: { login: "carol" },
                state: "COMMENTED",
                commit_id: "commit-b",
                submitted_at: "2026-01-02T00:00:00Z",
            },
        ];

        const approved = getApprovedReviewersForHead(reviews, "commit-b");
        expect(approved.size).toBe(0);
    });

    it("does not count a reviewer whose latest review is APPROVED for an older commit after an approval on head", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 1,
                user: { login: "alice" },
                state: "APPROVED",
                commit_id: "commit-b",
                submitted_at: "2026-01-01T00:00:00Z",
            },
            {
                id: 2,
                user: { login: "alice" },
                state: "APPROVED",
                commit_id: "commit-a",
                submitted_at: "2026-01-02T00:00:00Z",
            },
        ];

        const approved = getApprovedReviewersForHead(reviews, "commit-b");
        expect(approved.size).toBe(0);
    });

    it("returns an empty set when headSha is missing or review commit_id is null", () => {
        const reviews: PullRequestReviewLike[] = [
            {
                id: 1,
                user: { login: "alice" },
                state: "APPROVED",
                commit_id: null,
                submitted_at: "2026-01-01T00:00:00Z",
            },
        ];

        expect(getApprovedReviewersForHead(reviews, undefined).size).toBe(0);
        expect(getApprovedReviewersForHead(reviews, "").size).toBe(0);
        expect(getApprovedReviewersForHead(reviews, "commit-b").size).toBe(0);
    });
});
