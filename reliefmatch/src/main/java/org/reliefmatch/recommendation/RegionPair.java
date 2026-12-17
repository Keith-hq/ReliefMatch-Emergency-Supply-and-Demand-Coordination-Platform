package org.reliefmatch.recommendation;

import java.util.Objects;

/** Canonical unordered pair used for the configured symmetric region distances. */
public record RegionPair(String first, String second) implements Comparable<RegionPair> {
    public RegionPair {
        first = requireText(first, "first");
        second = requireText(second, "second");
    }

    public static RegionPair of(String first, String second) {
        Objects.requireNonNull(first, "first");
        Objects.requireNonNull(second, "second");
        return first.compareTo(second) <= 0
                ? new RegionPair(first, second)
                : new RegionPair(second, first);
    }

    @Override
    public int compareTo(RegionPair other) {
        int result = first.compareTo(other.first);
        return result != 0 ? result : second.compareTo(other.second);
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " must not be blank");
        }
        return value;
    }
}
