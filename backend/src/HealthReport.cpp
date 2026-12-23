#include "../include/HealthReport.h"
#include <cmath>
#include <iomanip>
#include <sstream>

HealthReport::HealthReport()
    : bmi(0.0),
      minHealthyWeight(0.0),
      maxHealthyWeight(0.0),
      waistToHeightRatio(0.0),
      waistToHipRatio(0.0),
      bodyFatPercentage(0.0),
      bodyFatValid(false),
      leanBodyMass(0.0),
      bmr(0.0),
      tdee(0.0),
      weightKg(0.0),
      usedAsianCutoffs(false) {}

void HealthReport::generate(const UserProfile& profile) {
    // 1. BMI calculations using BMICalculator object
    BMICalculator bmiCalc(profile.getUseAsianCutoffs());
    bmi = bmiCalc.calculateBMI(profile);
    bmiCategory = bmiCalc.getBMICategory(bmi);
    minHealthyWeight = bmiCalc.getMinHealthyWeight(profile);
    maxHealthyWeight = bmiCalc.getMaxHealthyWeight(profile);
    healthyWeightRange = bmiCalc.getHealthyWeightRange(profile);

    // 2. Body composition & ratios using BodyMetricsCalculator object
    BodyMetricsCalculator metricsCalc;
    waistToHeightRatio = metricsCalc.calculateWaistToHeightRatio(profile);
    waistToHeightCategory = metricsCalc.getWaistToHeightCategory(waistToHeightRatio);

    waistToHipRatio = metricsCalc.calculateWaistToHipRatio(profile);
    waistToHipCategory = metricsCalc.getWaistToHipCategory(waistToHipRatio, profile.getGender());

    bodyFatPercentage = metricsCalc.calculateBodyFat(profile);
    bodyFatValid = metricsCalc.isBodyFatValid(bodyFatPercentage);
    leanBodyMass = bodyFatValid ? metricsCalc.calculateLeanMass(profile, bodyFatPercentage) : 0.0;

    // 3. Energy calculations using EnergyCalculator object
    EnergyCalculator energyCalc;
    bmr = energyCalc.calculateBMR(profile);
    tdee = energyCalc.calculateTDEE(profile);

    weightKg = profile.getWeight();
    usedAsianCutoffs = profile.getUseAsianCutoffs();
}

double HealthReport::getBMI() const { return bmi; }
std::string HealthReport::getBMICategory() const { return bmiCategory; }
std::string HealthReport::getHealthyWeightRange() const { return healthyWeightRange; }
double HealthReport::getWaistToHeightRatio() const { return waistToHeightRatio; }
std::string HealthReport::getWaistToHeightCategory() const { return waistToHeightCategory; }
double HealthReport::getWaistToHipRatio() const { return waistToHipRatio; }
std::string HealthReport::getWaistToHipCategory() const { return waistToHipCategory; }
double HealthReport::getBodyFatPercentage() const { return bodyFatPercentage; }
bool HealthReport::isBodyFatValid() const { return bodyFatValid; }
double HealthReport::getLeanBodyMass() const { return leanBodyMass; }
double HealthReport::getBMR() const { return bmr; }
std::string HealthReport::toJson() const {
    std::ostringstream oss;
    oss << std::fixed;
    oss << "{\n";
    oss << "  \"success\": true,\n";
    oss << "  \"bmi\": " << std::setprecision(1) << bmi << ",\n";
    oss << "  \"bmiCategory\": \"" << bmiCategory << "\",\n";
    oss << "  \"minHealthyWeight\": " << std::setprecision(1) << minHealthyWeight << ",\n";
    oss << "  \"maxHealthyWeight\": " << std::setprecision(1) << maxHealthyWeight << ",\n";
    oss << "  \"healthyWeightRange\": \"" << healthyWeightRange << "\",\n";
    oss << "  \"waistToHeightRatio\": " << std::setprecision(2) << waistToHeightRatio << ",\n";
    oss << "  \"waistToHeightCategory\": \"" << waistToHeightCategory << "\",\n";
    oss << "  \"waistToHipRatio\": " << std::setprecision(2) << waistToHipRatio << ",\n";
    oss << "  \"waistToHipCategory\": \"" << waistToHipCategory << "\",\n";
    oss << "  \"bodyFatValid\": " << (bodyFatValid ? "true" : "false") << ",\n";
    oss << "  \"bodyFatPercentage\": " << std::setprecision(1) << (bodyFatValid ? bodyFatPercentage : 0.0) << ",\n";
    oss << "  \"leanBodyMass\": " << std::setprecision(1) << (bodyFatValid ? leanBodyMass : 0.0) << ",\n";
    oss << "  \"bmr\": " << std::lround(bmr) << ",\n";
    oss << "  \"tdee\": " << std::lround(tdee) << ",\n";
    oss << "  \"weightKg\": " << std::setprecision(1) << weightKg << ",\n";
    oss << "  \"usedAsianCutoffs\": " << (usedAsianCutoffs ? "true" : "false") << "\n";
    oss << "}";
    return oss.str();
}
double HealthReport::getTDEE() const { return tdee; }
