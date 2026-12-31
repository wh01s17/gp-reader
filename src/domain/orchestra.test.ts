import { expect, test } from 'vitest';
import { abbreviate, sectionOf } from './orchestra';

test('groups the instruments by family', () => {
  expect([40, 41, 42, 43].map(sectionOf)).toEqual(Array(4).fill('strings'));
  expect([68, 71, 73, 70].map(sectionOf)).toEqual(Array(4).fill('woodwinds'));
  expect([56, 57, 58, 60].map(sectionOf)).toEqual(Array(4).fill('brass'));
  expect(sectionOf(120)).toBeNull();
});

test('shortens the names for the margin', () => {
  expect(abbreviate('Flauta')).toBe('Flauta');
  expect(abbreviate('Violonchelo')).toBe('Violonc.');
  expect(abbreviate('Violonchelo 2')).toBe('Viol. 2');
  expect(abbreviate('Contrabajo con arco')).toBe('Cont. arco');
});
