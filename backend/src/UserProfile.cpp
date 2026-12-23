#include "../include/UserProfile.h"

UserProfile::UserProfile()
    : age(28),
      gender('f'),
      height(165.0),
      weight(62.0),
      waist(74.0),
      hip(96.0),
      neck(32.0),
      activityLevel(1.375),
      useAsianCutoffs(false) {}

UserProfile::UserProfile(int age, char gender, double height, double weight,
                         double waist, double hip, double neck,
                         double activityLevel, bool useAsianCutoffs)
    : age(age),
      gender(gender),
      height(height),
      weight(weight),
      waist(waist),
      hip(hip),
      neck(neck),
      activityLevel(activityLevel),
      useAsianCutoffs(useAsianCutoffs) {}

// Setter functions
void UserProfile::setAge(int age) { this->age = age; }
void UserProfile::setGender(char gender) { this->gender = gender; }
void UserProfile::setHeight(double height) { this->height = height; }
void UserProfile::setWeight(double weight) { this->weight = weight; }
void UserProfile::setWaist(double waist) { this->waist = waist; }
void UserProfile::setHip(double hip) { this->hip = hip; }
void UserProfile::setNeck(double neck) { this->neck = neck; }
void UserProfile::setActivityLevel(double activityLevel) { this->activityLevel = activityLevel; }
void UserProfile::setUseAsianCutoffs(bool useAsianCutoffs) { this->useAsianCutoffs = useAsianCutoffs; }

// Getter functions
int UserProfile::getAge() const { return age; }
char UserProfile::getGender() const { return gender; }
double UserProfile::getHeight() const { return height; }
double UserProfile::getWeight() const { return weight; }
double UserProfile::getWaist() const { return waist; }
double UserProfile::getHip() const { return hip; }
double UserProfile::getNeck() const { return neck; }
double UserProfile::getActivityLevel() const { return activityLevel; }
bool UserProfile::getUseAsianCutoffs() const { return useAsianCutoffs; }

// Input validation
bool UserProfile::isValid() const {
    return getValidationError().empty();
}

std::string UserProfile::getValidationError() const {
    if (gender != 'f' && gender != 'm') {
        return "Please select Female or Male.";
    }
    if (age < 18 || age > 100) {
        return "Age must be between 18 and 100 (adults only).";
    }
    if (height < 120.0 || height > 230.0) {
        return "Height must be between 120 cm and 230 cm.";
    }
    if (weight < 30.0 || weight > 300.0) {
        return "Weight must be between 30 kg and 300 kg.";
    }
    if (waist < 40.0 || waist > 200.0) {
        return "Waist must be between 40 cm and 200 cm.";
    }
    if (hip < 50.0 || hip > 200.0) {
        return "Hip must be between 50 cm and 200 cm.";
    }
    if (neck < 20.0 || neck > 70.0) {
        return "Neck must be between 20 cm and 70 cm.";
    }
    if (waist <= neck) {
        return "Waist measurement must be larger than neck measurement.";
    }
    if (activityLevel < 1.0 || activityLevel > 2.5) {
        return "Please select a valid activity level.";
    }
    return "";
}
