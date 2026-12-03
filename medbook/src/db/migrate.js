const { pool } = require("./pool");

async function migrate() {
  await pool.query(`
    create table if not exists patients (
      id serial primary key,
      name varchar(150) not null,
      phone varchar(30) not null
    );

    create table if not exists users (
      id serial primary key,
      name varchar(150) not null,
      email varchar(150) unique not null,
      demo_password varchar(80) not null default 'demo123',
      role varchar(20) not null check (role in ('patient', 'staff')),
      patient_id integer references patients(id)
    );

    alter table users add column if not exists demo_password varchar(80) not null default 'demo123';

    create table if not exists specializations (
      id serial primary key,
      name varchar(120) unique not null
    );

    create table if not exists doctors (
      id serial primary key,
      name varchar(150) not null,
      title varchar(150) not null,
      room varchar(50) not null,
      specialization_id integer not null references specializations(id)
    );

    create table if not exists slots (
      id serial primary key,
      doctor_id integer not null references doctors(id),
      date date not null,
      start_time time not null,
      end_time time not null,
      status varchar(20) not null default 'available' check (status in ('available', 'booked'))
    );

    create table if not exists appointments (
      id serial primary key,
      patient_id integer not null references patients(id),
      slot_id integer not null references slots(id),
      status varchar(20) not null default 'booked' check (status in ('booked', 'confirmed', 'cancelled')),
      type varchar(20) not null default 'in_person' check (type in ('in_person', 'online')),
      created_at timestamptz not null default now()
    );

    create unique index if not exists one_active_appointment_per_slot
      on appointments(slot_id)
      where status in ('booked', 'confirmed');
    create index if not exists slots_doctor_date on slots(doctor_id, date);
    create index if not exists appointments_patient on appointments(patient_id);

    -- 001-waiting-list (data-model.md §1–2). Mọi lệnh idempotent.
    alter table users drop constraint if exists users_role_check;
    alter table users add constraint users_role_check
      check (role in ('patient', 'staff', 'doctor', 'admin'));
    alter table users add column if not exists doctor_id integer references doctors(id);
    create unique index if not exists users_doctor_id_key
      on users(doctor_id) where doctor_id is not null;

    create table if not exists waitlist_entries (
      id serial primary key,
      patient_id integer not null references patients(id),
      specialization_id integer not null references specializations(id),
      doctor_id integer references doctors(id),
      priority smallint not null check (priority in (1, 2, 3)),
      preferred_from date,
      preferred_to date,
      status varchar(20) not null default 'waiting'
        check (status in ('waiting', 'scheduled', 'left', 'removed', 'expired')),
      joined_at timestamptz not null default now(),
      created_by integer not null references users(id),
      closed_at timestamptz,
      check (preferred_from is null or preferred_to is null or preferred_from <= preferred_to)
    );
    create unique index if not exists one_waiting_entry_per_patient_specialization
      on waitlist_entries(patient_id, specialization_id) where status = 'waiting';
    create index if not exists waitlist_entries_queue
      on waitlist_entries(specialization_id, status, priority, joined_at, id);

    create table if not exists priority_changes (
      id serial primary key,
      entry_id integer not null references waitlist_entries(id),
      old_priority smallint not null,
      new_priority smallint not null,
      reason text not null check (length(trim(reason)) > 0),
      changed_by integer not null references users(id),
      changed_at timestamptz not null default now()
    );

    create table if not exists offer_rounds (
      id serial primary key,
      slot_id integer not null references slots(id),
      status varchar(20) not null default 'open'
        check (status in ('open', 'filled', 'no_candidate', 'insufficient_time', 'stopped')),
      started_at timestamptz not null default now(),
      ended_at timestamptz
    );
    create unique index if not exists one_open_round_per_slot
      on offer_rounds(slot_id) where status = 'open';

    create table if not exists slot_events (
      id serial primary key,
      slot_id integer not null references slots(id),
      source varchar(30) not null check (source in ('appointment_cancelled', 'slot_reopened')),
      hold_applied boolean not null,
      round_id integer references offer_rounds(id),
      created_at timestamptz not null default now(),
      processed_at timestamptz,
      check (hold_applied = (round_id is not null))
    );
    create index if not exists slot_events_pending
      on slot_events(id) where processed_at is null;

    create table if not exists offers (
      id serial primary key,
      round_id integer not null references offer_rounds(id),
      slot_id integer not null references slots(id),
      entry_id integer not null references waitlist_entries(id),
      patient_id integer not null references patients(id),
      status varchar(20) not null default 'pending'
        check (status in ('pending', 'accepted', 'declined', 'expired', 'withdrawn', 'cancelled')),
      sent_at timestamptz not null default now(),
      expires_at timestamptz not null,
      ended_at timestamptz,
      end_reason varchar(30),
      withdrawn_by integer references users(id),
      withdraw_reason text,
      staff_alerted_at timestamptz,
      appointment_id integer references appointments(id),
      check (status <> 'withdrawn' or length(trim(coalesce(withdraw_reason, ''))) > 0)
    );
    create unique index if not exists one_pending_offer_per_slot
      on offers(slot_id) where status = 'pending';
    create unique index if not exists one_pending_offer_per_patient
      on offers(patient_id) where status = 'pending';
    create index if not exists offers_pending_expiry on offers(expires_at) where status = 'pending';
    create index if not exists offers_round_patient on offers(round_id, patient_id);

    create table if not exists notifications (
      id serial primary key,
      recipient_user_id integer references users(id),
      recipient_role varchar(20),
      type varchar(30) not null check (type in (
        'offer_created', 'offer_accepted', 'offer_expired', 'offer_withdrawn', 'offer_cancelled',
        'slot_filled', 'no_candidate', 'insufficient_time', 'urgent_offer_pending'
      )),
      message text not null,
      offer_id integer references offers(id),
      slot_id integer references slots(id),
      created_at timestamptz not null default now(),
      check ((recipient_user_id is null) <> (recipient_role is null))
    );
    create index if not exists notifications_user
      on notifications(recipient_user_id, created_at desc);
    create index if not exists notifications_role
      on notifications(recipient_role, created_at desc);

    create table if not exists waitlist_settings (
      id smallint primary key check (id = 1),
      response_minutes integer not null default 15 check (response_minutes between 5 and 60),
      min_lead_minutes integer not null default 120 check (min_lead_minutes <= 1440),
      updated_by integer references users(id),
      updated_at timestamptz,
      check (min_lead_minutes >= response_minutes)
    );

    create table if not exists settings_changes (
      id serial primary key,
      field varchar(30) not null check (field in ('response_minutes', 'min_lead_minutes')),
      old_value integer not null,
      new_value integer not null,
      changed_by integer not null references users(id),
      changed_at timestamptz not null default now()
    );

  `);
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((error) => {
      console.error(error);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { migrate };
