import type { CurrencyCode, Expense, ExpenseCategory, Trip } from '../types';
import { convertCurrency } from './currency';

export interface CategorySummary {
  category: ExpenseCategory;
  totalAmount: number;
  percentage: number;
  count: number;
}

export interface BudgetSummary {
  targetBudget: number;
  currency: CurrencyCode;
  totalSpent: number;
  remainingBudget: number;
  spentPercentage: number;
  isExceeded: boolean;
  categories: CategorySummary[];
}

export interface CollaboratorBalance {
  uid: string;
  name: string;
  color: string;
  totalPaid: number;
  fairShare: number;
  netBalance: number; // > 0: alacaklı, < 0: borçlu
}

export interface DebtSettlement {
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  amount: number;
}

export const ALL_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'transit',
  'stay',
  'food',
  'activity',
  'other',
];

const round2 = (v: number) => Math.round(v * 100) / 100;

export function calculateBudgetSummary(trip: Trip, expenses: Expense[]): BudgetSummary {
  const currency = trip.currency;
  let totalSpent = 0;

  const categoryMap: Record<ExpenseCategory, { amount: number; count: number }> = {
    transit: { amount: 0, count: 0 },
    stay: { amount: 0, count: 0 },
    food: { amount: 0, count: 0 },
    activity: { amount: 0, count: 0 },
    other: { amount: 0, count: 0 },
  };

  for (const exp of expenses) {
    const converted = convertCurrency(exp.amount, exp.currency, currency);
    totalSpent += converted;

    const cat = categoryMap[exp.category] ?? categoryMap.other;
    cat.amount += converted;
    cat.count += 1;
  }

  totalSpent = round2(totalSpent);
  const targetBudget = trip.targetBudget;
  const remainingBudget = round2(targetBudget - totalSpent);
  const spentPercentage = targetBudget > 0 ? Math.round((totalSpent / targetBudget) * 100) : 0;

  const categories: CategorySummary[] = ALL_EXPENSE_CATEGORIES.map((cat) => {
    const data = categoryMap[cat];
    const percentage = totalSpent > 0 ? Math.round((data.amount / totalSpent) * 100) : 0;
    return {
      category: cat,
      totalAmount: round2(data.amount),
      percentage,
      count: data.count,
    };
  }).filter((c) => c.count > 0 || c.totalAmount > 0);

  return {
    targetBudget,
    currency,
    totalSpent,
    remainingBudget,
    spentPercentage,
    isExceeded: totalSpent > targetBudget,
    categories,
  };
}

/**
 * Katılımcıların ne kadar ödediğini, kişi başı düşen payı ve sadeleştirilmiş borç takasını hesaplar.
 */
export function calculateDebtsAndBalances(
  trip: Trip,
  expenses: Expense[],
): { balances: CollaboratorBalance[]; settlements: DebtSettlement[] } {
  const currency = trip.currency;
  const members = trip.collaborators;
  const memberUids = Object.keys(members);

  const totalPaidMap: Record<string, number> = {};
  const fairShareMap: Record<string, number> = {};

  memberUids.forEach((uid) => {
    totalPaidMap[uid] = 0;
    fairShareMap[uid] = 0;
  });

  for (const exp of expenses) {
    const costInTripCurrency = convertCurrency(exp.amount, exp.currency, currency);

    // Ödeyen kişinin hesabına ekle
    if (totalPaidMap[exp.paidBy] !== undefined) {
      totalPaidMap[exp.paidBy] += costInTripCurrency;
    }

    // Harcamanın bölüşüldüğü kişiler (belirtilmemişse tüm katılımcılar)
    const validSplit =
      exp.splitWith && exp.splitWith.length > 0
        ? exp.splitWith.filter((uid) => memberUids.includes(uid))
        : memberUids;

    const splitCount = validSplit.length > 0 ? validSplit.length : memberUids.length;
    const sharePerPerson = costInTripCurrency / splitCount;

    validSplit.forEach((uid) => {
      if (fairShareMap[uid] !== undefined) {
        fairShareMap[uid] += sharePerPerson;
      }
    });
  }

  const balances: CollaboratorBalance[] = memberUids.map((uid) => {
    const member = members[uid] ?? { name: 'Katılımcı', color: '#2563EB' };
    const paid = round2(totalPaidMap[uid] ?? 0);
    const share = round2(fairShareMap[uid] ?? 0);
    const net = round2(paid - share);

    return {
      uid,
      name: member.name,
      color: member.color,
      totalPaid: paid,
      fairShare: share,
      netBalance: net,
    };
  });

  // Borç takası hesaplama (Greedy Settlement Algorithm)
  const creditors: { uid: string; name: string; amount: number }[] = [];
  const debtors: { uid: string; name: string; amount: number }[] = [];

  balances.forEach((b) => {
    if (b.netBalance > 0.5) {
      creditors.push({ uid: b.uid, name: b.name, amount: b.netBalance });
    } else if (b.netBalance < -0.5) {
      debtors.push({ uid: b.uid, name: b.name, amount: Math.abs(b.netBalance) });
    }
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements: DebtSettlement[] = [];
  let cIdx = 0;
  let dIdx = 0;

  while (cIdx < creditors.length && dIdx < debtors.length) {
    const creditor = creditors[cIdx];
    const debtor = debtors[dIdx];
    if (!creditor || !debtor) break;

    const amount = round2(Math.min(creditor.amount, debtor.amount));

    if (amount > 0.5) {
      settlements.push({
        fromUid: debtor.uid,
        fromName: debtor.name,
        toUid: creditor.uid,
        toName: creditor.name,
        amount,
      });
    }

    creditor.amount -= amount;
    debtor.amount -= amount;

    if (creditor.amount <= 0.5) cIdx += 1;
    if (debtor.amount <= 0.5) dIdx += 1;
  }

  return { balances, settlements };
}
