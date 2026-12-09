const { predict, templateDraft } = require('../src/lib/mockAi');

describe('Mock /predict', () => {
  test('customer berisiko tinggi -> High, customer aktif -> Low', () => {
    const { predictions } = predict([
      { customer_id: 1, days_since_last_visit: 60, no_show_ratio: 0.8, response_rate: 0.1, sessions_left: 1 },
      { customer_id: 2, days_since_last_visit: 2, no_show_ratio: 0, response_rate: 1, sessions_left: 8 },
    ]);
    expect(predictions.map((p) => p.label)).toEqual(['High', 'Low']);
    const sum = Object.values(predictions[0].probabilities).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 1);
  });
});

describe('Template draft cadangan', () => {
  const base = { customer_name: 'Sri', segment: 'ibu', class_title: 'Zumba', class_date: 'Senin, 7 Desember 2026', class_time: '08:00' };
  test('memuat nama, kelas, tanggal, dan jam', () => {
    const d = templateDraft({ ...base, priority: 'Medium' });
    ['Sri', 'Zumba', 'Senin, 7 Desember 2026', '08:00'].forEach((t) => expect(d).toContain(t));
  });
  test('nada High lebih personal dibanding Low', () =>
    expect(templateDraft({ ...base, priority: 'High' }).length).toBeGreaterThan(templateDraft({ ...base, priority: 'Low' }).length));
});
