import { formatLocalISO, isValidISODate, parseLocalDate, roundMoney } from './validation';
import { generateId } from './storage';

export const FREQUENCIES = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

/**
 * Advances an ISO date by one recurrence interval with safe month-end clamping
 * (e.g., Jan 31 -> Feb 28/29 -> Mar 31 using anchorDay).
 */
export function advanceOccurrenceDate(currentIso, frequency, anchorDay = null) {
  const dt = parseLocalDate(currentIso);
  if (!dt) return currentIso;

  if (frequency === 'daily') {
    const next = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + 1);
    return formatLocalISO(next);
  }

  if (frequency === 'weekly') {
    const next = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + 7);
    return formatLocalISO(next);
  }

  // Monthly with anchor day clamping
  const targetDay = anchorDay ?? dt.getDate();
  const nextMonthFirst = new Date(dt.getFullYear(), dt.getMonth() + 1, 1);
  const maxDayInMonth = new Date(nextMonthFirst.getFullYear(), nextMonthFirst.getMonth() + 1, 0).getDate();
  const clampedDay = Math.min(targetDay, maxDayInMonth);
  return formatLocalISO(new Date(nextMonthFirst.getFullYear(), nextMonthFirst.getMonth(), clampedDay));
}

/**
 * Processes all active recurring rules up to `todayIso` (inclusive).
 * Guarantees idempotency via `recurringKey = "${rule.id}:${occurrenceDate}"`
 * so the exact same occurrence is NEVER generated twice.
 * Caps backfill to 60 occurrences per rule to protect browser storage.
 */
export function processDueRecurringRules(rules, existingTransactions, todayIso) {
  if (!Array.isArray(rules) || rules.length === 0 || !isValidISODate(todayIso)) {
    return { updatedRules: rules || [], newTransactions: [], generatedCount: 0 };
  }

  const existingKeys = new Set();
  existingTransactions.forEach((t) => {
    if (t.recurringKey) existingKeys.add(t.recurringKey);
  });

  const newTransactions = [];
  const MAX_BACKFILL = 60;

  const updatedRules = rules.map((rule) => {
    if (!rule || rule.active === false) return rule;
    if (!isValidISODate(rule.startDate)) return rule;

    const anchorDay = parseInt(rule.startDate.slice(8, 10), 10);
    let cursor = isValidISODate(rule.nextDate) ? rule.nextDate : rule.startDate;
    const endCap = rule.endDate && isValidISODate(rule.endDate) ? rule.endDate : null;
    let lastGen = rule.lastGeneratedDate || '';
    let generatedForRule = 0;

    while (cursor <= todayIso && generatedForRule < MAX_BACKFILL) {
      if (endCap && cursor > endCap) {
        return {
          ...rule,
          nextDate: cursor,
          lastGeneratedDate: lastGen,
          active: false,
        };
      }

      const key = `${rule.id}:${cursor}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        newTransactions.push({
          id: generateId('txn_rec'),
          title: rule.title,
          amount: roundMoney(rule.amount),
          type: rule.type,
          category: rule.category,
          date: cursor,
          paymentMethod: rule.paymentMethod || 'Bank Transfer',
          notes: rule.notes ? `${rule.notes} (Recurring · ${rule.frequency})` : `Auto-logged recurring (${rule.frequency})`,
          recurringRuleId: rule.id,
          recurringKey: key,
          createdAt: new Date().toISOString(),
        });
      }

      lastGen = cursor;
      cursor = advanceOccurrenceDate(cursor, rule.frequency, anchorDay);
      generatedForRule += 1;
    }

    const reachedEnd = Boolean(endCap && cursor > endCap);
    return {
      ...rule,
      nextDate: cursor,
      lastGeneratedDate: lastGen,
      active: reachedEnd ? false : rule.active,
    };
  });

  return {
    updatedRules,
    newTransactions,
    generatedCount: newTransactions.length,
  };
}
