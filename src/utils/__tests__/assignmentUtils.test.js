import { describe, expect, it } from 'vitest';
import {
  assignmentKey,
  matchesAssignment,
  normalizeDepartmentAlias,
  normalizeToken,
  normalizeWhitespace,
} from '../assignmentUtils.js';

describe('assignmentUtils', () => {
  it('normalizes whitespace and case consistently', () => {
    expect(normalizeWhitespace('  1st   Year  ')).toBe('1st Year');
    expect(normalizeToken('  3rd   YEAR ')).toBe('3rd year');
    expect(normalizeWhitespace(null)).toBe('');
  });

  it('normalizes known department aliases identically to TeacherScopeService', () => {
    expect(normalizeDepartmentAlias('Civil')).toBe('civil');
    expect(normalizeDepartmentAlias('CIVIL')).toBe('civil');
    expect(normalizeDepartmentAlias('  Civil   Engineering  ')).toBe('civil');

    expect(normalizeDepartmentAlias('Mechanical')).toBe('mech');
    expect(normalizeDepartmentAlias('MECH')).toBe('mech');
    expect(normalizeDepartmentAlias('mechanical engineering')).toBe('mech');

    expect(normalizeDepartmentAlias('Computer Science')).toBe('cse');
    expect(normalizeDepartmentAlias('  CSE ')).toBe('cse');

    expect(normalizeDepartmentAlias('Electrical Engineering')).toBe('electrical');
    expect(normalizeDepartmentAlias('Information Science')).toBe('ise');
  });

  it('keeps distinct departments separate and generates matching keys for aliases', () => {
    expect(normalizeDepartmentAlias('CSE')).not.toBe(normalizeDepartmentAlias('ECE'));
    expect(normalizeDepartmentAlias('CIVIL')).not.toBe(normalizeDepartmentAlias('MECH'));
    expect(normalizeDepartmentAlias('AIML')).not.toBe(normalizeDepartmentAlias('ISE'));

    const k1 = assignmentKey({ department: 'Mechanical', year: '2nd Year', section: 'A' });
    const k2 = assignmentKey({ department: '  MECH ', year: ' 2nd  year ', section: ' a ' });
    expect(k1).toBe(k2);

    expect(
      matchesAssignment(
        { department: 'CIVIL', year: '1st Year', section: 'A' },
        { department: 'Civil Engineering', year: ' 1st  year ', section: 'a' },
      ),
    ).toBe(true);

    expect(
      matchesAssignment(
        { department: 'CSE', year: '1st Year', section: 'A' },
        { department: 'ECE', year: '1st Year', section: 'A' },
      ),
    ).toBe(false);

    expect(
      matchesAssignment(
        { department: 'CIVIL', year: '1st Year', section: '' },
        { department: 'Civil', year: '1st Year', section: 'A' },
      ),
    ).toBe(false);
  });
});
