#ifndef BMI_CALCULATOR_H
#define BMI_CALCULATOR_H

#include "UserProfile.h"
#include <string>

/**
 * @class BMICalculator
 * @brief Calculates Body Mass Index (BMI), BMI category, and healthy weight range.
 *
 * Supports both standard WHO cut-offs and lower cut-offs for Asian backgrounds.
 */
class BMICalculator {
private:
    double overweightThreshold;
    double obeseThreshold;

public:
    BMICalculator();
    explicit BMICalculator(bool useAsianCutoffs);

    void setAsianCutoffs(bool useAsianCutoffs);

    double calculateBMI(const UserProfile& profile) const;
    std::string getBMICategory(double bmi) const;
    double getMinHealthyWeight(const UserProfile& profile) const;
    double getMaxHealthyWeight(const UserProfile& profile) const;
    std::string getHealthyWeightRange(const UserProfile& profile) const;
};

#endif // BMI_CALCULATOR_H
