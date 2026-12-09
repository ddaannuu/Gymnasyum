const { canTransition } = require('../src/lib/statusFlow');

describe('Alur status follow-up', () => {
  test.each([['scheduled', 'sent'], ['sent', 'responded'], ['sent', 'no_response']])('%s -> %s diizinkan', (a, b) =>
    expect(canTransition(a, b)).toBe(true));
  test.each([['scheduled', 'responded'], ['scheduled', 'no_response'], ['responded', 'sent'], ['no_response', 'responded'], ['sent', 'scheduled'], ['x', 'sent']])(
    '%s -> %s ditolak', (a, b) => expect(canTransition(a, b)).toBe(false));
});
