export interface PullRequestReviewLike {
    id?: number;
    user?: { login?: string | null } | null;
    state: string;
    commit_id?: string | null;
    submitted_at?: string;
}

function isNewerReview(
    candidate: PullRequestReviewLike,
    current: PullRequestReviewLike,
): boolean {
    const candidateTime = candidate.submitted_at
        ? Date.parse(candidate.submitted_at)
        : Number.NaN;
    const currentTime = current.submitted_at
        ? Date.parse(current.submitted_at)
        : Number.NaN;

    if (!Number.isNaN(candidateTime) && !Number.isNaN(currentTime)) {
        if (candidateTime !== currentTime) {
            return candidateTime > currentTime;
        }
    } else if (!Number.isNaN(candidateTime)) {
        return true;
    } else if (!Number.isNaN(currentTime)) {
        return false;
    }

    if (candidate.id !== undefined && current.id !== undefined) {
        if (candidate.id !== current.id) {
            return candidate.id > current.id;
        }
    }

    return true;
}

/**
 * Selects the latest submitted (non-pending) review for each reviewer login (lowercased).
 */
export function getLatestReviewsByUser(
    reviews: readonly PullRequestReviewLike[],
): Map<string, PullRequestReviewLike> {
    const latestByUser = new Map<string, PullRequestReviewLike>();

    for (const review of reviews) {
        const login = review.user?.login?.toLowerCase();
        if (!login || review.state === "PENDING") {
            continue;
        }

        const existing = latestByUser.get(login);
        if (!existing || isNewerReview(review, existing)) {
            latestByUser.set(login, review);
        }
    }

    return latestByUser;
}

/**
 * Returns the lowercased logins of reviewers whose latest submitted review
 * is APPROVED for the exact PR head commit SHA.
 */
export function getApprovedReviewersForHead(
    reviews: readonly PullRequestReviewLike[],
    headSha: string | undefined,
): Set<string> {
    const approved = new Set<string>();
    if (!headSha) {
        return approved;
    }

    const latestByUser = getLatestReviewsByUser(reviews);
    for (const [login, review] of latestByUser) {
        if (review.state === "APPROVED" && review.commit_id === headSha) {
            approved.add(login);
        }
    }

    return approved;
}
