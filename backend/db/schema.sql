-- Skema database Smart Reminder & Follow-up (Gymnasyum)
CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  segment TEXT NOT NULL DEFAULT 'umum' CHECK (segment IN ('ibu','lansia','umum')),
  sessions_left INT NOT NULL DEFAULT 0 CHECK (sessions_left >= 0),
  last_visit_date DATE,
  notes TEXT,
  priority_label TEXT CHECK (priority_label IN ('Low','Medium','High')),
  priority_proba JSONB,
  priority_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS schedules (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  class_type TEXT NOT NULL DEFAULT 'group_class' CHECK (class_type IN ('group_class','private')),
  starts_at TIMESTAMPTZ NOT NULL,
  capacity INT NOT NULL DEFAULT 10 CHECK (capacity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Riwayat kehadiran customer pada jadwal (sumber fitur histori untuk model)
CREATE TABLE IF NOT EXISTS schedule_customers (
  schedule_id INT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  attendance TEXT NOT NULL DEFAULT 'booked' CHECK (attendance IN ('booked','attended','no_show','cancelled')),
  PRIMARY KEY (schedule_id, customer_id)
);

CREATE TABLE IF NOT EXISTS reminders (
  id SERIAL PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  schedule_id INT REFERENCES schedules(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','sent','responded','no_response')),
  draft TEXT,
  draft_stale BOOLEAN NOT NULL DEFAULT false,
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reminder_status_log (
  id SERIAL PRIMARY KEY,
  reminder_id INT NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by INT REFERENCES admins(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reminders_customer ON reminders(customer_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status ON reminders(status);
CREATE INDEX IF NOT EXISTS idx_sc_customer ON schedule_customers(customer_id);
