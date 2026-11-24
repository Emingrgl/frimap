import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type { DocumentData, Unsubscribe } from 'firebase/firestore';
import { getDb } from '../config/firebase';
import type { Expense, ExpenseInput, UserProfile } from '../types';
import { emitTripNotification } from './notificationService';
import { getTripErrorMessage } from './tripService';

function expensesCollection(tripId: string) {
  return collection(getDb(), 'trips', tripId, 'expenses');
}

function mapExpense(id: string, data: DocumentData): Expense {
  return {
    id,
    title: data.title ?? '',
    category: data.category ?? 'other',
    amount: Number(data.amount) || 0,
    currency: data.currency ?? 'TRY',
    paidBy: data.paidBy ?? '',
    paidByName: data.paidByName ?? '',
    date: data.date ?? '',
    createdAt: data.createdAt,
    splitWith: data.splitWith ?? undefined,
  };
}

export function subscribeToExpenses(
  tripId: string,
  onData: (expenses: Expense[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const q = query(expensesCollection(tripId), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapExpense(d.id, d.data())));
    },
    (error) => onError(getTripErrorMessage(error)),
  );
}

export async function addExpense(
  tripId: string,
  input: ExpenseInput,
  user: UserProfile,
): Promise<string> {
  try {
    const docRef = await addDoc(expensesCollection(tripId), {
      title: input.title.trim(),
      amount: input.amount,
      currency: input.currency,
      category: input.category,
      paidBy: input.paidBy || user.uid,
      paidByName: input.paidByName || user.displayName,
      date: input.date,
      createdAt: serverTimestamp(),
      splitWith: input.splitWith ?? [],
    });
    void emitTripNotification({
      tripId,
      type: 'expense_added',
      title: 'Yeni harcama eklendi',
      body: `${user.displayName}, "${input.title.trim()}" (${input.amount} ${input.currency}) harcamasını ekledi.`,
      actor: user,
    });
    return docRef.id;
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}

export async function updateExpense(
  tripId: string,
  expenseId: string,
  input: ExpenseInput,
  actor?: UserProfile,
): Promise<void> {
  try {
    await updateDoc(doc(getDb(), 'trips', tripId, 'expenses', expenseId), {
      title: input.title.trim(),
      amount: input.amount,
      currency: input.currency,
      category: input.category,
      paidBy: input.paidBy,
      paidByName: input.paidByName,
      date: input.date,
      splitWith: input.splitWith ?? [],
    });
    if (actor) {
      void emitTripNotification({
        tripId,
        type: 'expense_updated',
        title: 'Harcama güncellendi',
        body: `${actor.displayName}, "${input.title.trim()}" harcamasını güncelledi.`,
        actor,
      });
    }
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}

export async function deleteExpense(
  tripId: string,
  expenseId: string,
  actor?: UserProfile,
  expenseTitle?: string,
): Promise<void> {
  try {
    await deleteDoc(doc(getDb(), 'trips', tripId, 'expenses', expenseId));
    if (actor) {
      void emitTripNotification({
        tripId,
        type: 'expense_removed',
        title: 'Harcama silindi',
        body: expenseTitle
          ? `${actor.displayName}, "${expenseTitle}" harcamasını sildi.`
          : `${actor.displayName} bir harcamayı sildi.`,
        actor,
      });
    }
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}
