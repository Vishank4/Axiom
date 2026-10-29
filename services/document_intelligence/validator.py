"""Arithmetic and cross-document validation rules for bank statements and salary slips."""

from datetime import date
from typing import List, Tuple
from data.schemas.transactions import (
    StatementReconciliation,
    TransactionDirection,
    TransactionEntry,
)


class LedgerReconciliationValidator:
    """Verifies internal mathematical consistency of extracted transaction streams."""

    def validate_statement_ledger(
        self,
        transactions: List[TransactionEntry],
        stated_opening_balance: float,
        stated_closing_balance: float,
        stated_total_credits: float = None,
        stated_total_debits: float = None,
        account_number_masked: str = "XXXX-XXXX-0000"
    ) -> StatementReconciliation:
        if not transactions:
            return StatementReconciliation(
                account_number_masked=account_number_masked,
                statement_start_date=date.today(),
                statement_end_date=date.today(),
                opening_balance=stated_opening_balance,
                closing_balance=stated_closing_balance,
                total_credits=0.0,
                total_debits=0.0,
                transaction_count=0,
                calculated_closing_balance=stated_opening_balance,
                discrepancy_amount=round(abs(stated_closing_balance - stated_opening_balance), 2),
                is_arithmetically_valid=(abs(stated_closing_balance - stated_opening_balance) < 0.01),
                validation_notes=["No transactions found in statement."]
            )

        # Sort transactions chronologically
        sorted_txs = sorted(transactions, key=lambda tx: tx.date)
        start_date = sorted_txs[0].date
        end_date = sorted_txs[-1].date

        sum_credits = 0.0
        sum_debits = 0.0
        running_balance = stated_opening_balance
        broken_chain_count = 0
        validation_notes: List[str] = []

        for idx, tx in enumerate(sorted_txs):
            if tx.direction == TransactionDirection.CREDIT:
                sum_credits += tx.amount
                running_balance += tx.amount
            else:
                sum_debits += tx.amount
                running_balance -= tx.amount

            running_balance = round(running_balance, 2)
            # Check individual running balance consistency
            if abs(running_balance - tx.balance_after) > 0.05:
                broken_chain_count += 1
                if broken_chain_count <= 3:
                    validation_notes.append(
                        f"Ledger discrepancy at txn {tx.transaction_id} on {tx.date}: "
                        f"Calculated {running_balance} vs Stated {tx.balance_after}."
                    )

        sum_credits = round(sum_credits, 2)
        sum_debits = round(sum_debits, 2)
        calculated_closing = running_balance
        discrepancy = round(abs(stated_closing_balance - calculated_closing), 2)

        # Verify totals if explicitly stated on statement header
        if stated_total_credits is not None and abs(stated_total_credits - sum_credits) > 0.05:
            validation_notes.append(
                f"Total credits mismatch: Extracted sum {sum_credits} vs Header stated {stated_total_credits}."
            )
        if stated_total_debits is not None and abs(stated_total_debits - sum_debits) > 0.05:
            validation_notes.append(
                f"Total debits mismatch: Extracted sum {sum_debits} vs Header stated {stated_total_debits}."
            )

        is_valid = (discrepancy < 0.05) and (broken_chain_count == 0)
        if is_valid:
            validation_notes.append("Mathematical verification passed: All transactions reconcile with zero discrepancy.")

        return StatementReconciliation(
            account_number_masked=account_number_masked,
            statement_start_date=start_date,
            statement_end_date=end_date,
            opening_balance=stated_opening_balance,
            closing_balance=stated_closing_balance,
            total_credits=sum_credits,
            total_debits=sum_debits,
            transaction_count=len(sorted_txs),
            calculated_closing_balance=calculated_closing,
            discrepancy_amount=discrepancy,
            is_arithmetically_valid=is_valid,
            validation_notes=validation_notes
        )

    def cross_check_salary_slip(
        self,
        salary_slip_net_pay: float,
        statement_transactions: List[TransactionEntry],
        tolerance_pct: float = 0.05
    ) -> Tuple[bool, str]:
        """Cross-checks whether declared salary slip net pay appears in bank credits within tolerance."""
        salary_credits = [
            tx.amount for tx in statement_transactions 
            if tx.direction == TransactionDirection.CREDIT and "SALARY" in tx.narration.upper()
        ]
        if not salary_credits:
            return False, "No credit transactions containing 'SALARY' found in bank statement."

        for credit_amt in salary_credits:
            diff_pct = abs(credit_amt - salary_slip_net_pay) / max(salary_slip_net_pay, 1.0)
            if diff_pct <= tolerance_pct:
                return True, f"Matched bank credit of INR {credit_amt:.2f} with salary slip net pay INR {salary_slip_net_pay:.2f} (diff {diff_pct*100:.1f}%)."

        closest_credit = min(salary_credits, key=lambda x: abs(x - salary_slip_net_pay))
        return False, f"Salary slip net pay (INR {salary_slip_net_pay:.2f}) does not match bank salary credits (closest credit: INR {closest_credit:.2f})."
