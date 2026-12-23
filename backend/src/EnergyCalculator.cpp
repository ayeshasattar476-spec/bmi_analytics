#include "../include/EnergyCalculator.h"

double EnergyCalculator::calculateBMR(const UserProfile& profile) const {
    // Mifflin-St Jeor Equation
    double genderOffset = (profile.getGender() == 'm') ? 5.0 : -161.0;
    return 10.0 * profile.getWeight()
         + 6.25 * profile.getHeight()
         - 5.0 * static_cast<double>(profile.getAge())
         + genderOffset;
}

double EnergyCalculator::calculateTDEE(const UserProfile& profile) const {
    double bmr = calculateBMR(profile);
    return bmr * profile.getActivityLevel();
}
