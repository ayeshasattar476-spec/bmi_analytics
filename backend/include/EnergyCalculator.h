#ifndef ENERGY_CALCULATOR_H
#define ENERGY_CALCULATOR_H

#include "UserProfile.h"

/**
 * @class EnergyCalculator
 * @brief Calculates Resting Energy Use (BMR) using the Mifflin-St Jeor equation
 *        and Daily Energy Needs (TDEE) using the user's activity factor.
 */
class EnergyCalculator {
public:
    EnergyCalculator() = default;

    double calculateBMR(const UserProfile& profile) const;
    double calculateTDEE(const UserProfile& profile) const;
};

#endif // ENERGY_CALCULATOR_H
