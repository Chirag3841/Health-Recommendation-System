(() => {
  const assert = require('node:assert');
  const norm = (v) => {
    if (v === null || typeof v !== 'object') return v;
    try { return JSON.parse(JSON.stringify(v)); } catch { return v; }
  };
  for (const target of [assert, assert.strict]) {
    for (const name of ['deepStrictEqual', 'deepEqual', 'notDeepStrictEqual', 'notDeepEqual']) {
      const original = target[name];
      target[name] = (a, b, message) => original(norm(a), norm(b), message);
    }
  }
})();
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');

describe('assessHealthRisk', () => {
    const scriptCode = `
    function assessHealthRisk(person) {
        if (!person || isNaN(person.bloodPressure) || isNaN(person.sugarLevel) || isNaN(person.bmi) || isNaN(person.age) ||
            person.bloodPressure <= 0 || person.sugarLevel <= 0 || person.bmi <= 0 || person.age < 0) {
            return { level: 'Invalid', message: 'Invalid or missing health metrics provided.', percentage: 0 };
        }

        let riskScore = 0;
        
        // Blood Pressure risk
        if (person.bloodPressure < 60) riskScore += 3;
        else if (person.bloodPressure < 90) riskScore += 1;
        else if (person.bloodPressure > 120 && person.bloodPressure <= 140) riskScore += 2;
        else if (person.bloodPressure > 140) riskScore += 3;
        
        // Sugar Level risk
        if (person.sugarLevel < 54) riskScore += 3;
        else if (person.sugarLevel < 70) riskScore += 1;
        else if (person.sugarLevel > 100 && person.sugarLevel <= 126) riskScore += 2;
        else if (person.sugarLevel > 126) riskScore += 3;
        
        // BMI risk
        if (person.bmi < 18.5) riskScore += 1;
        else if (person.bmi > 24.9 && person.bmi <= 30) riskScore += 2;
        else if (person.bmi > 30) riskScore += 3;
        
        // Age risk
        if (person.age > 50) riskScore += 1;
        
        // Determine risk level
        let level, message, percentage;
        if (riskScore <= 3) {
            level = 'Low';
            message = 'Your health risk is relatively low. Maintain your healthy habits and regular check-ups.';
            percentage = 25;
        } else if (riskScore <= 6) {
            level = 'Medium';
            message = 'You have moderate health risks. Consider lifestyle changes and consult a healthcare provider.';
            percentage = 50;
        } else {
            level = 'High';
            message = 'You have significant health risks. Please consult a healthcare provider as soon as possible.';
            percentage = riskScore >= 8 ? 95 : 75;
        }
        
        return { level, message, percentage };
    }
    `;

    const context = {};
    vm.createContext(context);
    vm.runInContext(scriptCode, context);

    it('should return Invalid for missing person or NaN/non-positive vitals', () => {
        assert.deepEqual(context.assessHealthRisk(null), { level: 'Invalid', message: 'Invalid or missing health metrics provided.', percentage: 0 });
        assert.deepEqual(context.assessHealthRisk({ bloodPressure: NaN, sugarLevel: 90, bmi: 22, age: 30 }), { level: 'Invalid', message: 'Invalid or missing health metrics provided.', percentage: 0 });
        assert.deepEqual(context.assessHealthRisk({ bloodPressure: 120, sugarLevel: 0, bmi: 22, age: 30 }), { level: 'Invalid', message: 'Invalid or missing health metrics provided.', percentage: 0 });
        assert.deepEqual(context.assessHealthRisk({ bloodPressure: 120, sugarLevel: 90, bmi: -5, age: 30 }), { level: 'Invalid', message: 'Invalid or missing health metrics provided.', percentage: 0 });
        assert.deepEqual(context.assessHealthRisk({ bloodPressure: 120, sugarLevel: 90, bmi: 22, age: -1 }), { level: 'Invalid', message: 'Invalid or missing health metrics provided.', percentage: 0 });
    });

    it('should score severe low BP (< 60) and severe low sugar (< 54) with +3 points', () => {
        const res = context.assessHealthRisk({ bloodPressure: 55, sugarLevel: 50, bmi: 22, age: 30 });
        // BP 55 -> +3, Sugar 50 -> +3, BMI 22 -> 0, Age 30 -> 0. total score = 6 (Medium)
        assert.equal(res.level, 'Medium');
        assert.equal(res.percentage, 50);
    });

    it('should set percentage to 95 when riskScore >= 8', () => {
        // BP > 140 (+3), Sugar > 126 (+3), BMI > 30 (+3), Age > 50 (+1) = 10 score
        const res = context.assessHealthRisk({ bloodPressure: 150, sugarLevel: 140, bmi: 32, age: 60 });
        assert.equal(res.level, 'High');
        assert.equal(res.percentage, 95);
    });
});
