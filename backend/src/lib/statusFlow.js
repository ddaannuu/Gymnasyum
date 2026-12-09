// Alur status follow-up: Scheduled -> Sent -> Responded / No Response
const TRANSITIONS = {
  scheduled: ['sent'],
  sent: ['responded', 'no_response'],
  responded: [],
  no_response: [],
};
const STATUSES = Object.keys(TRANSITIONS);

const canTransition = (from, to) => (TRANSITIONS[from] || []).includes(to);

module.exports = { TRANSITIONS, STATUSES, canTransition };
