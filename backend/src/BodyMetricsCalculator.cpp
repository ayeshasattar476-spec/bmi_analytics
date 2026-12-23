#include "../include/BodyMetricsCalculator.h"
#include <cmath>

double BodyMetricsCalculator::calculateWaistToHeightRatio(const UserProfile& profile) const {
    return profile.getWaist() / profile.getHeight();
}

std::string BodyMetricsCalculator::getWaistToHeightCategory(double whtr) const {
    if (whtr < 0.4) {
        return "Below usual range";
    } else if (whtr < 0.5) {
        return "Healthy range";
    } else if (whtr < 0.6) {
        return "Increased risk";
    } else {
        return "High risk";
    }
}

double BodyMetricsCalculator::calculateWaistToHipRatio(const UserProfile& profile) const {
    return profile.getWaist() / profile.getHip();
}

std::string BodyMetricsCalculator::getWaistToHipCategory(double whr, char gender) const {
    double threshold = (gender == 'm') ? 0.90 : 0.85;
    if (whr < threshold) {
        return "Lower risk";
    } else {
        return "Raised risk";
    }
}

double BodyMetricsCalculator::calculateBodyFat(const UserProfile& profile) const {
    double height = profile.getHeight();
    double waist = profile.getWaist();
    double hip = profile.getHip();
    double neck = profile.getNeck();

    // US Navy Body Fat Formula
    if (profile.getGender() == 'm') {
        double denominator = 1.0324 - 0.19077 * std::log10(waist - neck)
                           + 0.15456 * std::log10(height);
        return 495.0 / denominator - 450.0;
    } else {
        double denominator = 1.29579 - 0.35004 * std::log10(waist + hip - neck)
                           + 0.22100 * std::log10(height);
        return 495.0 / denominator - 450.0;
    }
}

bool BodyMetricsCalculator::isBodyFatValid(double bodyFat) const {
    return bodyFat > 2.0 && bodyFat < 70.0;
}

double BodyMetricsCalculator::calculateLeanMass(const UserProfile& profile, double bodyFat) const {
    return profile.getWeight() * (1.0 - bodyFat / 100.0);
}
