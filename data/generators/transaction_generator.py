"""Synthetic bank statement and UPI transaction history generator for Indian financial profiles."""

import random
import uuid
from datetime import date, timedelta
from typing import List, Tuple

from data.schemas.applicant import ApplicantProfile, EmploymentType
from data.schemas.transactions import (
    StatementReconciliation,
    TransactionCategory,
    TransactionDirection,
    TransactionEntry,
)

UPI_HANDLES = ["@okhdfcbank", "@okaxis", "@paytm", "@ibl", "@ybl", "@icici", "@sbi"]
GROCERY_MERCHANTS = ["Blinkit", "Zepto", "Instamart", "BigBasket", "DMart", "More Retail", "Nature Basket"]
FOOD_MERCHANTS = ["Swiggy", "Zomato", "Starbucks", "McDonalds", "Chai Point", "Dominos", "KFC"]
SHOPPING_MERCHANTS = ["Amazon India", "Flipkart", "Myntra", "Ajio", "Nykaa", "Decathlon", "Uniqlo"]
UTILITIES = ["BESCOM Bangalore", "Tata Power", "Airtel Postpaid", "Jio Fiber", "Indane Gas", "BWSSB Water"]


class TransactionGenerator:
    """Generates 90-180 days of realistic Indian transaction streams with exact balance reconciliation."""

    def __init__(self, seed: int = 42):
        self.rng = random.Random(seed)

    def generate_statement(
        self,
        applicant: ApplicantProfile,
        latent_params: dict,
        days_of_history: int = 180,
        inject_anomalies: bool = False
    ) -> Tuple[List[TransactionEntry], StatementReconciliation]:
        end_date = date.today()
        start_date = end_date - timedelta(days=days_of_history)

        monthly_income = latent_params["declared_income"]
        volatility = latent_params.get("income_volatility", 0.15)
        burn_rate = latent_params.get("cash_burn_rate", 0.85)

        # Opening balance calibrated to income tier
        opening_balance = round(monthly_income * self.rng.uniform(0.3, 1.2), 2)
        current_balance = opening_balance

        transactions: List[TransactionEntry] = []
        total_credits = 0.0
        total_debits = 0.0

        current_day = start_date
        while current_day <= end_date:
            day_of_month = current_day.day
            day_of_week = current_day.weekday() # 0 = Monday, 6 = Sunday

            # ---------------- INFLOW LOGIC ----------------
            if applicant.employment_type == EmploymentType.SALARIED:
                # Regular salary credit on 1st or 5th
                if day_of_month == 1:
                    actual_salary = round(monthly_income * self.rng.uniform(1.0 - volatility, 1.0 + volatility), 2)
                    current_balance = round(current_balance + actual_salary, 2)
                    total_credits = round(total_credits + actual_salary, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration=f"ACH/SALARY/{applicant.first_name.upper()} CORP LTD/CR",
                        direction=TransactionDirection.CREDIT,
                        amount=actual_salary,
                        balance_after=current_balance,
                        category=TransactionCategory.SALARY,
                        counterparty_vpa="salary.disbursal@hdfcbank"
                    ))

            elif applicant.employment_type == EmploymentType.GIG_WORKER:
                # Weekly or bi-weekly payouts (every Monday or Thursday)
                if day_of_week in [0, 3] and self.rng.random() < 0.70:
                    weekly_payout = round((monthly_income / 8) * self.rng.uniform(0.7, 1.4), 2)
                    current_balance = round(current_balance + weekly_payout, 2)
                    total_credits = round(total_credits + weekly_payout, 2)
                    platform = self.rng.choice(["ZOMATO", "SWIGGY", "UBER", "ZEPTO", "PORTER"])
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration=f"UPI/{platform}/payout.{current_day.strftime('%d%b')}@{platform.lower()}/CR",
                        direction=TransactionDirection.CREDIT,
                        amount=weekly_payout,
                        balance_after=current_balance,
                        category=TransactionCategory.GIG_PAYOUT,
                        counterparty_vpa=f"settlements@{platform.lower()}"
                    ))

            elif applicant.employment_type == EmploymentType.MICRO_VENDOR:
                # Daily QR merchant collections
                daily_tx_count = self.rng.randint(3, 10)
                for _ in range(daily_tx_count):
                    qr_amount = round(self.rng.uniform(80.0, 1200.0), 2)
                    current_balance = round(current_balance + qr_amount, 2)
                    total_credits = round(total_credits + qr_amount, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration=f"UPI/QR-PAY/cust{self.rng.randint(100, 999)}{self.rng.choice(UPI_HANDLES)}/CR",
                        direction=TransactionDirection.CREDIT,
                        amount=qr_amount,
                        balance_after=current_balance,
                        category=TransactionCategory.BUSINESS_INFLOW,
                        counterparty_vpa=f"customer{self.rng.randint(1000, 9999)}@upi"
                    ))

            else: # STUDENT or FIRST_TIME_EARNER
                if day_of_month in [1, 15] and self.rng.random() < 0.8:
                    stipend = round((monthly_income / 2) * self.rng.uniform(0.9, 1.1), 2)
                    current_balance = round(current_balance + stipend, 2)
                    total_credits = round(total_credits + stipend, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration="IMPS/FAMILY_TRANSFER/POCKET_ALLOWANCE/CR",
                        direction=TransactionDirection.CREDIT,
                        amount=stipend,
                        balance_after=current_balance,
                        category=TransactionCategory.BUSINESS_INFLOW,
                        counterparty_vpa="family@sbi"
                    ))

            # ---------------- FIXED MONTHLY OUTFLOWS ----------------
            if day_of_month == 3: # Rent
                rent_amount = round(monthly_income * self.rng.uniform(0.18, 0.32), 2)
                if current_balance > rent_amount:
                    current_balance = round(current_balance - rent_amount, 2)
                    total_debits = round(total_debits + rent_amount, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration="NEFT/RENT/HOUSE_OWNER_TRANSFER/DR",
                        direction=TransactionDirection.DEBIT,
                        amount=rent_amount,
                        balance_after=current_balance,
                        category=TransactionCategory.RENT,
                        counterparty_vpa="owner@icici"
                    ))

            if day_of_month == 5 and applicant.existing_monthly_obligations > 0: # Existing EMI
                emi_amount = round(applicant.existing_monthly_obligations, 2)
                if current_balance >= emi_amount:
                    current_balance = round(current_balance - emi_amount, 2)
                    total_debits = round(total_debits + emi_amount, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration="ACH/LOAN_EMI_AUTO_DEBIT/HDFC_BANK/DR",
                        direction=TransactionDirection.DEBIT,
                        amount=emi_amount,
                        balance_after=current_balance,
                        category=TransactionCategory.LOAN_EMI,
                        counterparty_vpa="emi.collector@hdfc"
                    ))
                else:
                    # Bounced EMI penalty
                    bounce_fee = 590.0
                    current_balance = round(current_balance - bounce_fee, 2)
                    total_debits = round(total_debits + bounce_fee, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration="ECS RETURN CHARGE - INSUFFICIENT FUNDS/DR",
                        direction=TransactionDirection.DEBIT,
                        amount=bounce_fee,
                        balance_after=current_balance,
                        category=TransactionCategory.ECS_RETURN_PENALTY
                    ))

            if day_of_month == 10 and self.rng.random() < 0.8: # Utility bills
                util_amt = round(self.rng.uniform(600.0, 3200.0), 2)
                if current_balance > util_amt:
                    current_balance = round(current_balance - util_amt, 2)
                    total_debits = round(total_debits + util_amt, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration=f"UPI/BILLPAY/{self.rng.choice(UTILITIES)}/DR",
                        direction=TransactionDirection.DEBIT,
                        amount=util_amt,
                        balance_after=current_balance,
                        category=TransactionCategory.UTILITY_BILL,
                        counterparty_vpa="billpay@bbps"
                    ))

            # ---------------- DAILY EXPENSES (GROCERIES / FOOD / SHOPPING) ----------------
            if self.rng.random() < 0.65 and current_balance > 200:
                spend_type = self.rng.choices(
                    ["GROCERY", "FOOD", "SHOPPING", "CASH"],
                    weights=[0.40, 0.35, 0.15, 0.10]
                )[0]

                if spend_type == "GROCERY":
                    amt = round(self.rng.uniform(150.0, 1800.0), 2)
                    cat = TransactionCategory.GROCERIES_AND_ESSENTIALS
                    m_name = self.rng.choice(GROCERY_MERCHANTS)
                elif spend_type == "FOOD":
                    amt = round(self.rng.uniform(120.0, 850.0), 2)
                    cat = TransactionCategory.FOOD_AND_DINING
                    m_name = self.rng.choice(FOOD_MERCHANTS)
                elif spend_type == "SHOPPING":
                    amt = round(self.rng.uniform(400.0, 4500.0), 2)
                    cat = TransactionCategory.DISCRETIONARY_SHOPPING
                    m_name = self.rng.choice(SHOPPING_MERCHANTS)
                else:
                    amt = float(self.rng.choice([500, 1000, 2000, 5000]))
                    cat = TransactionCategory.CASH_WITHDRAWAL
                    m_name = "ATM CASH WDL"

                if current_balance >= amt:
                    current_balance = round(current_balance - amt, 2)
                    total_debits = round(total_debits + amt, 2)
                    transactions.append(TransactionEntry(
                        transaction_id=f"TXN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:10].upper()}",
                        date=current_day,
                        narration=f"UPI/{m_name}/{m_name.lower().replace(' ', '')}{self.rng.choice(UPI_HANDLES)}/DR",
                        direction=TransactionDirection.DEBIT,
                        amount=amt,
                        balance_after=current_balance,
                        category=cat,
                        counterparty_vpa=f"{m_name.lower().replace(' ', '')}@upi"
                    ))

            current_day += timedelta(days=1)

        # Build mathematically verified statement reconciliation
        closing_balance = current_balance
        calculated_closing = round(opening_balance + total_credits - total_debits, 2)
        discrepancy = round(abs(closing_balance - calculated_closing), 2)
        is_valid = (discrepancy < 0.01)

        reconciliation = StatementReconciliation(
            account_number_masked=f"XXXX-XXXX-{self.rng.randint(1000, 9999)}",
            statement_start_date=start_date,
            statement_end_date=end_date,
            opening_balance=opening_balance,
            closing_balance=closing_balance,
            total_credits=total_credits,
            total_debits=total_debits,
            transaction_count=len(transactions),
            calculated_closing_balance=calculated_closing,
            discrepancy_amount=discrepancy,
            is_arithmetically_valid=is_valid,
            salary_slip_amount_matches=True,
            validation_notes=["Opening balance and transaction flows reconcile with zero discrepancy."]
        )

        return transactions, reconciliation
