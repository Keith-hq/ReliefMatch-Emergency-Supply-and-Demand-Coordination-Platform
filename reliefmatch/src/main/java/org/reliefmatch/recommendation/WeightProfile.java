package org.reliefmatch.recommendation;

/** Approved recommendation presets. Percent weights sum to 100. */
public enum WeightProfile {
    BALANCED(40, 30, 30),
    URGENCY_FIRST(70, 15, 15);

    private final int urgencyWeight;
    private final int expiryWeight;
    private final int distanceWeight;

    WeightProfile(int urgencyWeight, int expiryWeight, int distanceWeight) {
        this.urgencyWeight = urgencyWeight;
        this.expiryWeight = expiryWeight;
        this.distanceWeight = distanceWeight;
    }

    public int urgencyWeight() {
        return urgencyWeight;
    }

    public int expiryWeight() {
        return expiryWeight;
    }

    public int distanceWeight() {
        return distanceWeight;
    }
}
