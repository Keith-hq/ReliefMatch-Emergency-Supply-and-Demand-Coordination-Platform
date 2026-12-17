package org.reliefmatch.recommendation;

import java.util.List;
import java.util.Objects;

/** Immutable output of one global greedy simulation. */
public record RecommendationResult(
        WeightProfile profile,
        List<Suggestion> suggestions,
        List<DemandSummary> demandSummaries,
        List<CategoryStats> categoryStats,
        List<Exclusion> exclusions) {
    public RecommendationResult {
        Objects.requireNonNull(profile, "profile");
        suggestions = List.copyOf(suggestions);
        demandSummaries = List.copyOf(demandSummaries);
        categoryStats = List.copyOf(categoryStats);
        exclusions = List.copyOf(exclusions);
    }

    public int totalSuggestedQuantity() {
        return suggestions.stream().map(Suggestion::quantity).reduce(0, Math::addExact);
    }
}
