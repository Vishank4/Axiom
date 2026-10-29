"""Synthetic persona generator for underbanked and alternative credit applicants."""

import random
import uuid
from typing import Dict, List, Tuple
from data.schemas.applicant import (
    ApplicantProfile,
    DemographicAuditData,
    EmploymentType,
    RegionTier,
)

FIRST_NAMES = [
    "Aarav", "Aditi", "Amit", "Ananya", "Arjun", "Deepak", "Divya", "Ishaan",
    "Kavita", "Manish", "Meera", "Neha", "Nikhil", "Pooja", "Rahul", "Riya",
    "Rohan", "Sanjay", "Sneha", "Sunil", "Tanvi", "Varun", "Vikram", "Zoya"
]

LAST_NAMES = [
    "Sharma", "Verma", "Patel", "Gupta", "Singh", "Kumar", "Iyer", "Nair",
    "Chopra", "Reddy", "Mehta", "Joshi", "Bose", "Das", "Rao", "Kulkarni"
]

CITIES_BY_TIER = {
    RegionTier.TIER_1: ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"],
    RegionTier.TIER_2: ["Jaipur", "Lucknow", "Chandigarh", "Indore", "Coimbatore", "Kochi"],
    RegionTier.TIER_3: ["Udaipur", "Nashik", "Warangal", "Dehradun", "Gwalior", "Salem"],
    RegionTier.RURAL: ["Mandya", "Barabanki", "Satara", "Alwar", "Dharmapuri", "Haveri"],
}


class PersonaGenerator:
    """Generates realistic Indian applicant personas with correlated financial parameters."""

    def __init__(self, seed: int = 42):
        self.rng = random.Random(seed)

    def generate_applicant(
        self, 
        forced_employment: EmploymentType = None,
        force_high_risk: bool = False
    ) -> Tuple[ApplicantProfile, DemographicAuditData, Dict[str, float]]:
        applicant_id = f"APP-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:8].upper()}"
        first_name = self.rng.choice(FIRST_NAMES)
        last_name = self.rng.choice(LAST_NAMES)
        email = f"{first_name.lower()}.{last_name.lower()}{self.rng.randint(10, 99)}@example.com"
        phone_masked = f"+91-{self.rng.randint(60, 99)}****{self.rng.randint(1000, 9999)}"
        
        # Demographic distribution (strictly for Fairlearn auditing)
        gender = self.rng.choices(["MALE", "FEMALE", "NON_BINARY"], weights=[0.55, 0.43, 0.02])[0]
        region_tier = self.rng.choices(
            [RegionTier.TIER_1, RegionTier.TIER_2, RegionTier.TIER_3, RegionTier.RURAL],
            weights=[0.35, 0.30, 0.20, 0.15]
        )[0]
        
        # Employment persona mapping
        if forced_employment:
            emp_type = forced_employment
        else:
            emp_type = self.rng.choices(
                [
                    EmploymentType.SALARIED,
                    EmploymentType.GIG_WORKER,
                    EmploymentType.MICRO_VENDOR,
                    EmploymentType.FIRST_TIME_EARNER,
                    EmploymentType.STUDENT
                ],
                weights=[0.35, 0.25, 0.20, 0.12, 0.08]
            )[0]

        # Generate financial parameters according to persona
        if emp_type == EmploymentType.SALARIED:
            age = self.rng.randint(23, 55)
            declared_income = self.rng.randint(30_000, 150_000)
            requested_amount = round(declared_income * self.rng.uniform(1.5, 4.0), -3)
            requested_tenure = self.rng.choice([6, 12, 18, 24, 36])
            existing_obligations = round(declared_income * self.rng.uniform(0.1, 0.35), -2)
            latent_risk_prob = 0.04 if not force_high_risk else 0.45

        elif emp_type == EmploymentType.GIG_WORKER:
            age = self.rng.randint(21, 40)
            declared_income = self.rng.randint(20_000, 60_000)
            requested_amount = round(declared_income * self.rng.uniform(1.0, 2.5), -3)
            requested_tenure = self.rng.choice([3, 6, 9, 12])
            existing_obligations = round(declared_income * self.rng.uniform(0.05, 0.25), -2)
            latent_risk_prob = 0.12 if not force_high_risk else 0.55

        elif emp_type == EmploymentType.MICRO_VENDOR:
            age = self.rng.randint(25, 52)
            declared_income = self.rng.randint(25_000, 90_000)
            requested_amount = round(declared_income * self.rng.uniform(1.2, 3.0), -3)
            requested_tenure = self.rng.choice([3, 6, 12])
            existing_obligations = round(declared_income * self.rng.uniform(0.1, 0.30), -2)
            latent_risk_prob = 0.15 if not force_high_risk else 0.60

        elif emp_type == EmploymentType.FIRST_TIME_EARNER:
            age = self.rng.randint(21, 26)
            declared_income = self.rng.randint(18_000, 45_000)
            requested_amount = round(declared_income * self.rng.uniform(0.8, 2.0), -3)
            requested_tenure = self.rng.choice([3, 6, 12])
            existing_obligations = round(declared_income * self.rng.uniform(0.0, 0.15), -2)
            latent_risk_prob = 0.18 if not force_high_risk else 0.50

        else: # STUDENT
            age = self.rng.randint(18, 24)
            declared_income = self.rng.randint(8_000, 20_000)
            requested_amount = round(declared_income * self.rng.uniform(0.5, 1.5), -3)
            requested_tenure = self.rng.choice([3, 6])
            existing_obligations = 0.0
            latent_risk_prob = 0.22 if not force_high_risk else 0.65

        # Age group categorization
        if age <= 25:
            age_group = "18-25"
        elif age <= 35:
            age_group = "26-35"
        elif age <= 50:
            age_group = "36-50"
        else:
            age_group = "50+"

        profile = ApplicantProfile(
            applicant_id=applicant_id,
            first_name=first_name,
            last_name=last_name,
            email=email,
            phone_masked=phone_masked,
            age=age,
            employment_type=emp_type,
            declared_monthly_income=float(declared_income),
            requested_amount=float(requested_amount),
            requested_tenure_months=requested_tenure,
            existing_monthly_obligations=float(existing_obligations)
        )

        demographics = DemographicAuditData(
            applicant_id=applicant_id,
            gender=gender,
            age_group=age_group,
            region_tier=region_tier,
            employment_category=emp_type.value
        )

        latent_params = {
            "declared_income": float(declared_income),
            "latent_risk_prob": float(latent_risk_prob),
            "income_volatility": 0.08 if emp_type == EmploymentType.SALARIED else 0.35,
            "cash_burn_rate": 0.82 if not force_high_risk else 1.05
        }

        return profile, demographics, latent_params
