#ifndef USER_PROFILE_H
#define USER_PROFILE_H

#include <string>

/**
 * @class UserProfile
 * @brief Stores and validates a user's body measurements and profile details.
 *
 * Demonstrates encapsulation using private data members, constructors,
 * public getter/setter methods, and input validation.
 */
class UserProfile {
private:
    int age;
    char gender;            // 'f' for female, 'm' for male
    double height;          // in centimeters (cm)
    double weight;          // in kilograms (kg)
    double waist;           // in centimeters (cm)
    double hip;             // in centimeters (cm)
    double neck;            // in centimeters (cm)
    double activityLevel;   // multiplier: 1.2, 1.375, 1.55, 1.725
    bool useAsianCutoffs;   // true for lower Asian BMI thresholds

public:
    // Constructors
    UserProfile();
    UserProfile(int age, char gender, double height, double weight,
                double waist, double hip, double neck,
                double activityLevel, bool useAsianCutoffs = false);

    // Setter functions
    void setAge(int age);
    void setGender(char gender);
    void setHeight(double height);
    void setWeight(double weight);
    void setWaist(double waist);
    void setHip(double hip);
    void setNeck(double neck);
    void setActivityLevel(double activityLevel);
    void setUseAsianCutoffs(bool useAsianCutoffs);

    // Getter functions
    int getAge() const;
    char getGender() const;
    double getHeight() const;
    double getWeight() const;
    double getWaist() const;
    double getHip() const;
    double getNeck() const;
    double getActivityLevel() const;
    bool getUseAsianCutoffs() const;

    // Input validation
    bool isValid() const;
    std::string getValidationError() const;
};

#endif // USER_PROFILE_H
