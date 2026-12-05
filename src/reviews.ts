// Review states as returned by the List reviews API. These differ from the
// `event` values (APPROVE, REQUEST_CHANGES, COMMENT) used to submit a review.
const LABEL_REVIEW_STATES = ["APPROVED", "CHANGES_REQUESTED", "COMMENTED"];

export interface Review {
    state: string;
    commit_id: string | null;
    user?: { login: string } | null;
}

/**
 * Whether a review by one of `reviewers` on the current head commit counts
 * towards removing the rule's labels (e.g. `e-review`).
 */
export function reviewCountsForLabel(
    review: Review,
    reviewers: string[],
    headSha: string,
): boolean {
    return (
        reviewers.includes(review.user?.login?.toLowerCase() as string) &&
        LABEL_REVIEW_STATES.includes(review.state) &&
        review.commit_id == headSha
    );
}
