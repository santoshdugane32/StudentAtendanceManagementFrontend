const DEPARTMENT_ALIASES = {
  cse: 'cse',
  'computer science': 'cse',
  ece: 'ece',
  civil: 'civil',
  'civil engineering': 'civil',
  mech: 'mech',
  mechanical: 'mech',
  'mechanical engineering': 'mech',
  electrical: 'electrical',
  'electrical engineering': 'electrical',
  ise: 'ise',
  'information science': 'ise',
  aiml: 'aiml',
};

export function normalizeWhitespace(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

export function normalizeToken(value) {
  return normalizeWhitespace(value).toLowerCase();
}

export function normalizeDepartmentAlias(value) {
  const token = normalizeToken(value);
  if (!token) return '';
  return Object.prototype.hasOwnProperty.call(DEPARTMENT_ALIASES, token)
    ? DEPARTMENT_ALIASES[token]
    : token;
}

export function assignmentKey(assignment) {
  return [
    normalizeDepartmentAlias(assignment?.department),
    normalizeToken(assignment?.year),
    normalizeToken(assignment?.section),
  ].join('|');
}

export function matchesAssignment(student, assignment) {
  const sDept = normalizeDepartmentAlias(student?.department);
  const aDept = normalizeDepartmentAlias(assignment?.department);
  const sYear = normalizeToken(student?.year);
  const aYear = normalizeToken(assignment?.year);
  const sSection = normalizeToken(student?.section);
  const aSection = normalizeToken(assignment?.section);

  if (!sDept || !aDept || !sYear || !aYear || !sSection || !aSection) {
    return false;
  }

  return sDept === aDept && sYear === aYear && sSection === aSection;
}
