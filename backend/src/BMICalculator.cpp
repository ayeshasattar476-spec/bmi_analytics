#include "../include/BMICalculator.h"
#include <cmath>
#include <sstream>

BMICalculator::BMICalculator()
    : overweightThreshold(25.0), obeseThreshold(30.0) {}

BMICalculator::BMICalculator(bool useAsianCutoffs) {
    setAsianCutoffs(useAsianCutoffs);
}

void BMICalculator::setAsianCutoffs(bool useAsianCutoffs) {
    if (useAsianCutoffs) {
        overweightThreshold = 23.0;
        obeseThreshold = 27.5;
    } else {
        overweightThreshold = 25.0;
        obeseThreshold = 30.0;
    }
}

double BMICalculator::calculateBMI(const UserProfile& profile) const {
    double heightInMeters = profile.getHeight() / 100.0;
    return profile.getWeight() / (heightInMeters * heightInMeters);
}

std::string BMICalculator::getBMICategory(double bmi) const {
    if (bmi < 18.5) {
        return "Underweight";
    } else if (bmi < overweightThreshold) {
        return "Healthy range";
    } else if (bmi < obeseThreshold) {
        return "Overweight";
    } else {
        return "Obesity range";
    }
}

double BMICalculator::getMinHealthyWeight(const UserProfile& profile) const {
    double heightInMeters = profile.getHeight() / 100.0;
    return 18.5 * heightInMeters * heightInMeters;
}

double BMICalculator::getMaxHealthyWeight(const UserProfile& profile) const {
    double heightInMeters = profile.getHeight() / 100.0;
    return (overweightThreshold - 0.1) * heightInMeters * heightInMeters;
}

std::string BMICalculator::getHealthyWeightRange(const UserProfile& profile) const {
    long minW = std::lround(getMinHealthyWeight(profile));
    long maxW = std::lround(getMaxHealthyWeight(profile));

    std::ostringstream oss;
    oss << minW << " to " << maxW << " kg";
    return oss.str();
}
