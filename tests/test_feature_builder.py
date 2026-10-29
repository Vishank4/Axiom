import math
import unittest
from data.generators.persona_generator import PersonaGenerator
from data.generators.tampering_generator import TamperingInjector
from data.generators.transaction_generator import TransactionGenerator
from data.schemas.applicant import EmploymentType
from services.features.feature_builder import FeatureBuilder


class TestFeatureBuilderAndContracts(unittest.TestCase):

    def test_persona_generation(self):
        generator = PersonaGenerator(seed=42)
        profile, demographics, latent = generator.generate_applicant()
        
        self.assertTrue(profile.applicant_id.startswith("APP-"))
        self.assertGreaterEqual(profile.age, 18)
        self.assertGreater(profile.declared_monthly_income, 0)
        self.assertIn(demographics.gender, ["MALE", "FEMALE", "NON_BINARY"])
        self.assertGreater(latent["latent_risk_prob"], 0)

    def test_transaction_generation_reconciliation(self):
        p_gen = PersonaGenerator(seed=12)
        t_gen = TransactionGenerator(seed=12)
        
        profile, _, latent = p_gen.generate_applicant(forced_employment=EmploymentType.SALARIED)
        transactions, reconciliation = t_gen.generate_statement(profile, latent, days_of_history=90)
        
        self.assertGreater(len(transactions), 0)
        self.assertTrue(reconciliation.is_arithmetically_valid)
        self.assertLess(reconciliation.discrepancy_amount, 0.01)
        
        expected_closing = round(reconciliation.opening_balance + reconciliation.total_credits - reconciliation.total_debits, 2)
        self.assertTrue(math.isclose(reconciliation.closing_balance, expected_closing, abs_tol=0.01))

    def test_arithmetic_tampering_caught(self):
        p_gen = PersonaGenerator(seed=99)
        t_gen = TransactionGenerator(seed=99)
        tamper_gen = TamperingInjector(seed=99)
        
        profile, _, latent = p_gen.generate_applicant()
        txs, recon = t_gen.generate_statement(profile, latent, days_of_history=90)
        
        tampered_txs, tampered_recon, flag = tamper_gen.inject_arithmetic_tampering(txs, recon)
        self.assertFalse(tampered_recon.is_arithmetically_valid)
        self.assertGreater(tampered_recon.discrepancy_amount, 0.0)
        self.assertTrue(flag.is_hard_block)

    def test_feature_builder_pipeline(self):
        p_gen = PersonaGenerator(seed=55)
        t_gen = TransactionGenerator(seed=55)
        fb = FeatureBuilder()
        
        profile, _, latent = p_gen.generate_applicant()
        txs, recon = t_gen.generate_statement(profile, latent, days_of_history=180)
        
        f_vec = fb.build_feature_vector(profile, txs, recon)
        
        self.assertGreater(f_vec.cash_flow.average_bank_balance_abb, 0)
        self.assertGreater(f_vec.income_stability.mean_monthly_inflow, 0)
        self.assertTrue(f_vec.document_trust.arithmetic_reconciliation_passed)
        
        # Check flattened vector
        for k, v in f_vec.flattened_vector.items():
            self.assertFalse(math.isnan(v), f"Feature {k} is NaN")
            self.assertFalse(math.isinf(v), f"Feature {k} is Inf")
        
        self.assertGreater(len(f_vec.feature_provenance), 0)


if __name__ == "__main__":
    unittest.main()

