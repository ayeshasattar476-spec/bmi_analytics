#ifndef HEALTH_REPORT_H
#define HEALTH_REPORT_H

#include "UserProfile.h"
#include "BMICalculator.h"
#include "BodyMetricsCalculator.h"
#include "EnergyCalculator.h"
#include <string>

/**
 * @class HealthReport
 * @brief Collects all calculated body analytics into a single report object
 *        and formats it as JSON for the web frontend.
 */
class HealthReport {
private:
    double bmi;
    std::string bmiCategory;
    double minHealthyWeight;
    double maxHealthyWeight;
    std::string healthyWeightRange;

    double waistToHeightRatio;
    std::string waistToHeightCategory;

    double waistToHipRatio;
    std::string waistToHipCategory;

    double bodyFatPercentage;
    bool bodyFatValid;
    double leanBodyMass;

    double bmr;
    double tdee;

    double weightKg;
    bool usedAsianCutoffs;

public:
    HealthReport();

    // Generates the complete report by collaborating with the calculator objects
    void generate(const UserProfile& profile);

    // Getters
    double getBMI() const;
    std::string getBMICategory() const;
    std::string getHealthyWeightRange() const;
    double getWaistToHeightRatio() const;
    std::string getWaistToHeightCategory() const;
    double getWaistToHipRatio() const;
    std::string getWaistToHipCategory() const;
    double getBodyFatPercentage() const;
    bool isBodyFatValid() const;
    double getLeanBodyMass() const;
    double getBMR() const;
    double getTDEE() const;

    // Serializes the report to a JSON string
    std::string toJson() const;
};

#endif // HEALTH_REPORT_H
