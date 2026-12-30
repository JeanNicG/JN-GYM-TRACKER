import assert from 'node:assert/strict';
import { test } from 'node:test';

import { estimateOneRepMaxKg, summarizeSessions } from '../src/domain/exerciseProgress.ts';
import { layOutChartPoints } from '../src/domain/lineChart.ts';
import { getMonthWeeks, parseLocalDate, shiftMonth, toLocalDate } from '../src/domain/localDate.ts';
import {
  changeExercise,
  convertWeightInput,
  EMPTY_DRAFT,
  findInvalidField,
  forgetIds,
  hasUnsavedNumbers,
  parseSetForm,
  stepInput,
  toFormInput,
} from '../src/domain/setFormInput.ts';
import { getScaleRange, pickVisibleLabels } from '../src/domain/weightScale.ts';
import { fromKilograms, toKilograms } from '../src/domain/weightUnit.ts';
import { findExerciseByName, getPreviousSession, searchExercises } from '../src/domain/workoutSet.ts';

const validForm = { exerciseName: ' Squat ', weight: '62,5', reps: '8', rir: '' };

test('a late evening keeps its local date', () => {
  assert.equal(toLocalDate(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(toLocalDate(parseLocalDate('2026-03-08')), '2026-03-08');
});

test('month weeks start on Monday and cover every day', () => {
  const february = getMonthWeeks({ year: 2027, monthIndex: 1 });
  assert.equal(february.length, 4);
  assert.equal(february[0][0], '2027-02-01');
  const august = getMonthWeeks({ year: 2026, monthIndex: 7 });
  assert.equal(august.length, 6);
  assert.equal(august[0][5], '2026-08-01');
  assert.equal(august.flat().filter(Boolean).length, 31);
  assert.deepEqual(shiftMonth({ year: 2026, monthIndex: 11 }, 1), { year: 2027, monthIndex: 0 });
});

test('pounds survive the round trip through kilograms', () => {
  assert.equal(Number(fromKilograms(toKilograms(225, 'lb'), 'lb').toFixed(2)), 225);
});

test('a set form accepts a decimal comma, bodyweight and an empty RIR', () => {
  assert.deepEqual(parseSetForm(validForm, 'kg'), {
    exerciseName: 'Squat',
    weightKg: 62.5,
    reps: 8,
    rir: null,
  });
  assert.equal(parseSetForm({ ...validForm, weight: '0', rir: '0' }, 'kg')?.rir, 0);
});

test('a set form rejects invalid fields', () => {
  const invalidFields = [
    { exerciseName: ' ' },
    { weight: '' },
    { weight: ',' },
    { weight: '-5' },
    { weight: '1,2,3' },
    { reps: '0' },
    { reps: '2.5' },
    { rir: 'x' },
  ];
  for (const invalidField of invalidFields) {
    const form = { ...validForm, ...invalidField };
    assert.equal(parseSetForm(form, 'kg'), null);
    assert.equal(findInvalidField(form, 'kg'), Object.keys(invalidField)[0]);
  }
});

test('a logged set fills the form with values that parse back', () => {
  const heavySet = { weightKg: toKilograms(1102.5, 'lb'), reps: 5, rir: 2 };
  assert.deepEqual(toFormInput(heavySet, 'lb', 'en'), { weight: '1102.5', reps: '5' });
  const frenchInput = toFormInput({ ...heavySet, weightKg: 77.5 }, 'kg', 'fr');
  assert.deepEqual(frenchInput, { weight: '77,5', reps: '5' });
  assert.equal(parseSetForm({ ...validForm, ...frenchInput }, 'kg')?.weightKg, 77.5);
});

test('sessions keep the set with the highest estimated 1RM', () => {
  assert.equal(estimateOneRepMaxKg({ weightKg: 100, reps: 1, rir: 0 }), 100);
  const sessions = summarizeSessions([
    { workoutDate: '2026-01-01', weightKg: 100, reps: 5, rir: 0 },
    { workoutDate: '2026-01-01', weightKg: 100, reps: 5, rir: 3 },
    { workoutDate: '2026-01-03', weightKg: 90, reps: 3, rir: null },
  ]);
  assert.deepEqual(
    sessions.map(({ workoutDate, bestSet }) => [workoutDate, bestSet.rir]),
    [['2026-01-01', 3], ['2026-01-03', null]],
  );
});

test('the best bodyweight set is the one with the most reps', () => {
  const [session] = summarizeSessions([
    { workoutDate: '2026-01-01', weightKg: 0, reps: 8, rir: 0 },
    { workoutDate: '2026-01-01', weightKg: 0, reps: 12, rir: 0 },
    { workoutDate: '2026-01-01', weightKg: 0, reps: 10, rir: 0 },
  ]);
  assert.equal(session.bestSet.reps, 12);
});

test('accented exercise names match regardless of case', () => {
  const lateralRaise = { id: 1, name: 'Élévation latérale' };
  assert.equal(findExerciseByName([lateralRaise], ' élévation LATÉRALE '), lateralRaise);
  assert.equal(findExerciseByName([lateralRaise], 'Élévation'), undefined);
});

test('a search finds exercises by any part of their name', () => {
  const exercises = [{ id: 1, name: 'Bench press' }, { id: 2, name: 'Squat' }];
  assert.deepEqual(searchExercises(exercises, ' PRESS'), [exercises[0]]);
  assert.deepEqual(searchExercises(exercises, ''), exercises);
});

test('the previous session has every set of the last earlier date', () => {
  const toSet = (workoutDate: string, reps: number) => ({ workoutDate, weightKg: 100, reps, rir: null });
  const history = [toSet('2026-01-01', 5), toSet('2026-01-03', 8), toSet('2026-01-03', 7), toSet('2026-01-05', 9)];
  assert.deepEqual(getPreviousSession(history, '2026-01-05').map(({ reps }) => reps), [8, 7]);
  assert.deepEqual(getPreviousSession(history, '2026-01-01'), []);
});

test('stepping a number keeps its decimals and stops at the minimum', () => {
  assert.equal(stepInput('102.5', 2.5, 0, 'en'), '105');
  assert.equal(stepInput('77,5', -5, 0, 'fr'), '72,5');
  assert.equal(stepInput('', 2.5, 0, 'en'), '2.5');
  assert.equal(stepInput('1', -1, 1, 'en'), '1');
});

test('only typed numbers count as unsaved', () => {
  const filled = { ...EMPTY_DRAFT, weight: '100', reps: '5', filledWeight: '100', filledReps: '5' };
  assert.equal(hasUnsavedNumbers(EMPTY_DRAFT), false);
  assert.equal(hasUnsavedNumbers(filled), false);
  assert.equal(hasUnsavedNumbers({ ...filled, reps: '6' }), true);
  assert.equal(hasUnsavedNumbers({ ...filled, rir: '0' }), true);
});

test('a draft keeps what was typed but no ids once the data was replaced', () => {
  const typed = { ...EMPTY_DRAFT, exerciseName: 'Squat', weight: '100' };
  const { exerciseId, programId, ...rest } = forgetIds({ ...typed, exerciseId: 1, programId: 2 });
  assert.deepEqual([exerciseId, programId], [undefined, undefined]);
  assert.deepEqual(rest, typed);
});

test('changing the exercise only drops typed numbers when another one is picked', () => {
  const squat = { id: 1, name: 'Squat' };
  const row = { id: 2, name: 'Row' };
  const filled = { ...EMPTY_DRAFT, weight: '100', reps: '5', filledWeight: '100', filledReps: '5' };
  const typed = { ...filled, reps: '6' };
  const change = (draft: typeof typed, exercise: any, selectedExercise: any, isPicked: boolean) => {
    const result = changeExercise(draft, { name: 'x', exercise, selectedExercise, isPicked });
    const { weight } = { ...draft, ...result.change };
    return [weight, result.change.exerciseId, result.needsLastSet];
  };
  assert.deepEqual(change(typed, squat, undefined, false), ['100', 1, false]);
  assert.deepEqual(change(typed, squat, undefined, true), ['100', 1, false]);
  assert.deepEqual(change(typed, undefined, squat, false), ['100', undefined, false]);
  assert.deepEqual(change(typed, row, squat, true), ['', 2, true]);
  assert.deepEqual(change(filled, row, squat, false), ['', 2, true]);
  assert.deepEqual(change(filled, undefined, squat, false), ['', undefined, false]);
  assert.deepEqual(change(filled, squat, squat, true), ['100', 1, false]);
  assert.deepEqual(change(EMPTY_DRAFT as typeof typed, squat, undefined, true), ['', 1, true]);
});

test('switching the unit converts the weight, and switching back restores it', () => {
  assert.equal(convertWeightInput('100', 'kg', 'lb', 'en'), '220.46');
  assert.equal(convertWeightInput('102.5', 'lb', 'kg', 'fr'), '46,49');
  assert.equal(convertWeightInput('0', 'kg', 'lb', 'en'), '0');
  assert.equal(convertWeightInput('', 'kg', 'lb', 'en'), '');
  assert.equal(convertWeightInput('1,2,3', 'kg', 'lb', 'en'), '1,2,3');
  for (const [from, to, step] of [['kg', 'lb', 1.25], ['lb', 'kg', 2.5]] as const) {
    for (let weight = 0; weight <= 500; weight += step) {
      const converted = convertWeightInput(String(weight), from, to, 'en');
      assert.equal(convertWeightInput(converted, to, from, 'en'), String(weight));
    }
  }
});

test('chart points are placed by date and stay finite for equal values', () => {
  const layOut = (...entries: [string, number][]) =>
    layOutChartPoints(entries.map(([date, value]) => ({ date, value })), 100, 50);
  assert.deepEqual(layOut(['2026-01-01', 80]), [{ x: 50, y: 25 }]);
  assert.deepEqual(layOut(['2026-01-01', 80], ['2026-01-02', 80]), [{ x: 0, y: 25 }, { x: 100, y: 25 }]);
  assert.deepEqual(layOut(['2026-01-01', 80], ['2026-01-02', 90], ['2026-01-11', 85]), [
    { x: 0, y: 50 },
    { x: 10, y: 0 },
    { x: 100, y: 25 },
  ]);
});

test('the weight scale uses round steps and never goes below zero', () => {
  assert.deepEqual(getScaleRange([]), { start: 0, end: 100, majorStep: 20 });
  assert.deepEqual(getScaleRange([102.5]), { start: 90, end: 120, majorStep: 10 });
  assert.deepEqual(getScaleRange([60, 102.5]), { start: 40, end: 140, majorStep: 20 });
  assert.deepEqual(getScaleRange([0]), { start: 0, end: 10, majorStep: 10 });
  assert.deepEqual(getScaleRange([20, 140]), { start: 0, end: 200, majorStep: 50 });
});

test('a label is left out when it would overlap a more important one', () => {
  const toLabel = (center: number, labelWidth: number) => ({ center, labelWidth });
  const labels = [toLabel(100, 40), toLabel(125, 20), toLabel(130, 20), toLabel(60, 40)];
  assert.deepEqual(pickVisibleLabels(labels), [labels[0], labels[2], labels[3]]);
  assert.deepEqual(pickVisibleLabels([]), []);
});
