import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveDia, buscarConflito } from '../src/utils/datas.js';

const h = (hora, min = 0) => new Date(2026, 0, 10, hora, min);
const agenda = [{ id: 'a', start: h(10), end: h(11) }];

test('horário noturno continua no mesmo dia', () => assert.equal(chaveDia(h(23, 30)), '2026-01-10'));
test('sobreposição é conflito', () => assert.equal(buscarConflito(agenda, h(10, 30), h(11, 30))?.id, 'a'));
test('encostar no fim não é conflito', () => assert.equal(buscarConflito(agenda, h(11), h(12)), null));
test('editar o próprio não conflita', () => assert.equal(buscarConflito(agenda, h(10), h(11), 'a'), null));
