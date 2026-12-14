import pattern from './removed_solution_scenarios.json' with {type:'json'};

// Customer/space scenario layouts have their own IDs.
const retired=new RegExp(pattern);
export const isSolutionScenario = f => retired.test(f || '');
