import { describe, expect, it } from 'vitest';
import { checkAnswer, checkAlternatives, normalize } from './matcher';
import { levels } from './levels';
import type { VoiceStep } from './types';

const answer = (levelId: string, stepId: string) => {
  const step = levels.find((l) => l.id === levelId)!.steps.find((s) => s.id === stepId) as VoiceStep;
  return step.answer.en!;
};

describe('normalize', () => {
  it('lowercases, strips punctuation, converts number words', () => {
    expect(normalize('The seal is intact, cargo weight is TWENTY tons!')).toBe('the seal is intact cargo weight is 20 tons');
    expect(normalize("I don't know")).toBe('i dont know');
  });
});

describe('checkAnswer', () => {
  const formwork = answer('builder-morning', 'formwork');
  const need = answer('builder-morning', 'need');
  const docs = answer('driver-checkpoint', 'documents-say');
  const seal = answer('driver-checkpoint', 'seal');

  it('accepts the exact answer', () => {
    for (const a of [formwork, need, docs, seal]) expect(checkAnswer(a.expected, a).accepted).toBe(true);
  });

  it('accepts typical speech-recognition variants', () => {
    expect(checkAnswer('the form work is ready for pouring concrete', formwork).accepted).toBe(true);
    expect(checkAnswer('formwork ready for concrete', formwork).accepted).toBe(true);
    expect(checkAnswer('i need rotary hammer and measuring tape', need).accepted).toBe(true);
    expect(checkAnswer('here is the c m r waybill and driving licence', docs).accepted).toBe(true);
    expect(checkAnswer('here is the waybill and my driving license', docs).accepted).toBe(true);
    expect(checkAnswer('the seal is intact cargo weight is twenty tons', seal).accepted).toBe(true);
    expect(checkAnswer('seal intact 20 tonnes', seal).accepted).toBe(true);
  });

  it('rejects wrong or incomplete answers', () => {
    expect(checkAnswer('', formwork).accepted).toBe(false);
    expect(checkAnswer('hello', formwork).accepted).toBe(false);
    expect(checkAnswer('the formwork is broken', formwork).accepted).toBe(false);
    expect(checkAnswer('I need a hammer', need).accepted).toBe(false);
    expect(checkAnswer('I need a break', need).accepted).toBe(false);
    expect(checkAnswer('the seal is broken', seal).accepted).toBe(false);
    expect(checkAnswer('where is the ramp', docs).accepted).toBe(false);
  });

  it('rejects the distractor cards of every step', () => {
    for (const l of levels) for (const s of l.steps) {
      if (s.type !== 'voice') continue;
      for (const [code, a] of Object.entries(s.answer)) {
        for (const d of a!.distractors) expect(checkAnswer(d, a!).accepted, `${l.id}/${s.id}/${code}: ${d}`).toBe(false);
      }
    }
  });

  it('passes if any recognition alternative passes', () => {
    const r = checkAlternatives(['the form is red', 'the formwork is ready for pouring concrete'], formwork);
    expect(r.accepted).toBe(true);
    expect(r.heard).toContain('formwork');
  });
});
