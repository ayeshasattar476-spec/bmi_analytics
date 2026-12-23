#ifndef BODY_METRICS_CALCULATOR_H
#define BODY_METRICS_CALCULATOR_H

#include "UserProfile.h"
#include <string>

/**
 * @class BodyMetricsCalculator
 * @brief Calculates waist-to-height ratio, waist-to-hip ratio,
 *        estimated body fat (US Navy method), and lean body mass.
 */
class BodyMetricsCalculator {
public:
    BodyMetricsCalculator() = default;

    double calculateWaistToHeightRatio(const UserProfile& profile) const;
    std::string getWaistToHeightCategory(double whtr) const;

    double calculateWaistToHipRatio(const UserProfile& profile) const;
    std::string getWaistToHipCategory(double whr, char gender) const;

    double calculateBodyFat(const UserProfile& profile) const;
    bool isBodyFatValid(double bodyFat) const;

    double calculateLeanMass(const UserProfile& profile, double bodyFat) const;
};

#endif // BODY_METRICS_CALCULATOR_H
