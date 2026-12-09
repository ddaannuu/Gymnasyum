// Mock layanan AI selama FastAPI belum siap (lihat Risiko: "memakai mock API").
// Kontrak mengikuti draf OpenAPI: /predict dan /generate-draft.
function predictOne(f) {
  const noShow = +f.no_show_ratio || 0;
  const resp = f.response_rate === null || f.response_rate === undefined ? 0.5 : +f.response_rate;
  const days = Math.min((+f.days_since_last_visit || 0) / 60, 1);
  const lowSessions = (+f.sessions_left || 0) <= 2 ? 1 : 0;
  const score = noShow * 40 + (1 - resp) * 30 + days * 20 + lowSessions * 10;
  const label = score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low';
  const raw = { low: Math.max(0.05, 1 - score / 60), medium: 0.3, high: Math.min(0.9, score / 80) };
  const sum = raw.low + raw.medium + raw.high;
  const probabilities = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, +(v / sum).toFixed(3)]));
  return { customer_id: f.customer_id, label, probabilities };
}

const predict = (customers) => ({ predictions: customers.map(predictOne) });

const SAPAAN = { ibu: 'Halo Bu', lansia: 'Selamat siang Bapak/Ibu', umum: 'Halo' };

function templateDraft(d) {
  const sapa = `${SAPAAN[d.segment] || SAPAAN.umum} ${d.customer_name}`;
  const detail = `${d.class_title} pada ${d.class_date} pukul ${d.class_time}`;
  if (d.priority === 'High')
    return `${sapa}, kami dari Gymnasyum ingin mengingatkan jadwal ${detail}. Sudah cukup lama kami belum bertemu, kami berharap Anda bisa hadir. Mohon konfirmasi kehadirannya ya, atau kabari kami jika ingin menjadwal ulang. Terima kasih 🙏`;
  if (d.priority === 'Medium')
    return `${sapa}, mengingatkan jadwal ${detail}. Mohon konfirmasi kehadirannya ya. Terima kasih!`;
  return `${sapa}, pengingat jadwal ${detail}. Sampai jumpa di Gymnasyum!`;
}

const generateDraft = (d) => ({ draft: templateDraft(d), source: 'template' });

module.exports = { predict, generateDraft, templateDraft };
