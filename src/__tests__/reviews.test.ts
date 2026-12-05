import { reviewCountsForLabel } from "../reviews";

describe("reviewCountsForLabel", () => {
    const editors = ["lightclient", "samwilsn", "jochem-brouwer"];
    const headSha = "aa826116eba48af74bff06e2d044a3955dc97d23";
    const oldSha = "0123456789abcdef0123456789abcdef01234567";

    it.each(["APPROVED", "CHANGES_REQUESTED", "COMMENTED"])(
        "counts an editor's %s review on the head commit",
        (state) => {
            const review = {
                state,
                commit_id: headSha,
                user: { login: "Jochem-Brouwer" },
            };
            expect(reviewCountsForLabel(review, editors, headSha)).toBe(true);
        },
    );

    it("does not count an editor's review on an older commit", () => {
        const review = {
            state: "CHANGES_REQUESTED",
            commit_id: oldSha,
            user: { login: "jochem-brouwer" },
        };
        expect(reviewCountsForLabel(review, editors, headSha)).toBe(false);
    });

    it("does not count a review from a non-editor", () => {
        const review = {
            state: "COMMENTED",
            commit_id: headSha,
            user: { login: "someone-else" },
        };
        expect(reviewCountsForLabel(review, editors, headSha)).toBe(false);
    });

    it.each(["DISMISSED", "PENDING"])("does not count a %s review", (state) => {
        const review = {
            state,
            commit_id: headSha,
            user: { login: "lightclient" },
        };
        expect(reviewCountsForLabel(review, editors, headSha)).toBe(false);
    });
});
