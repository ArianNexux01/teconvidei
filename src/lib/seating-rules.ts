/** Tipos das regras de mesa ("juntos" e "separados") e da distribuição proposta. */

export type SeatingRuleKind = 'TOGETHER' | 'APART';

export const RULE_LABEL: Record<SeatingRuleKind, string> = {
  TOGETHER: 'Juntos',
  APART: 'Separados',
};

export interface RuleGuest {
  id: string;
  name: string;
  tableId?: string | null;
}

export interface SeatingRule {
  id: string;
  kind: SeatingRuleKind;
  note: string | null;
  guestA: RuleGuest;
  guestB: RuleGuest;
  createdAt: string;
}

export interface SeatingConflicts {
  apartTogether: Array<{ ruleId: string; guestA: RuleGuest; guestB: RuleGuest; tableId: string; tableName: string }>;
  togetherApart: Array<{ ruleId: string; guestA: RuleGuest; guestB: RuleGuest; tableA: string; tableB: string }>;
  wishes: Array<{ guest: RuleGuest; wish: string; suggestions: RuleGuest[] }>;
}

export interface SeatingPlan {
  applied: boolean;
  assigned: number;
  moved: number;
  unplaced: RuleGuest[];
  together: { kept: number; total: number };
  conflicts: Array<{ guestA: string; guestB: string; tableName: string }>;
  separated: Array<{ guestA: string; guestB: string }>;
  tables: Array<{
    id: string;
    name: string;
    capacity: number;
    seats: number;
    guests: Array<{ id: string; name: string; plusOne: boolean; changed: boolean }>;
  }>;
}
