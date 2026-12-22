CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS shows (
                                     id              BIGSERIAL PRIMARY KEY,
                                     title           VARCHAR(200) NOT NULL,
    venue           VARCHAR(200) NOT NULL,
    start_time      TIMESTAMPTZ  NOT NULL,
    total_rows      INT          NOT NULL,
    seats_per_row   INT          NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS show_seats (
                                          id              BIGSERIAL PRIMARY KEY,
                                          show_id         BIGINT       NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    seat_row        VARCHAR(5)   NOT NULL,
    seat_number     INT          NOT NULL,
    seat_label      VARCHAR(10)  NOT NULL,
    tier            VARCHAR(20)  NOT NULL DEFAULT 'REGULAR',
    price_cents     BIGINT       NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'AVAILABLE',
    version         BIGINT       NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_show_seat_label UNIQUE (show_id, seat_label)
    );

CREATE INDEX IF NOT EXISTS idx_show_seats_show_status ON show_seats (show_id, status);

CREATE TABLE IF NOT EXISTS bookings (
                                        id                  BIGSERIAL PRIMARY KEY,
                                        booking_ref         UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    show_id             BIGINT       NOT NULL REFERENCES shows(id),
    user_id             VARCHAR(100) NOT NULL,
    idempotency_key     VARCHAR(128) NOT NULL UNIQUE,
    status              VARCHAR(30)  NOT NULL,
    total_amount_cents  BIGINT       NOT NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    expires_at          TIMESTAMPTZ  NOT NULL
    );

CREATE TABLE IF NOT EXISTS booking_seats (
                                             id              BIGSERIAL PRIMARY KEY,
                                             booking_id      BIGINT      NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    show_seat_id    BIGINT      NOT NULL REFERENCES show_seats(id),
    price_cents     BIGINT      NOT NULL,
    active          BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_booking_seat
    ON booking_seats (show_seat_id)
    WHERE active = TRUE;

CREATE TABLE IF NOT EXISTS outbox_events (
                                             id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type  VARCHAR(50)  NOT NULL,
    aggregate_id    VARCHAR(100) NOT NULL,
    event_type      VARCHAR(100) NOT NULL,
    payload         JSONB        NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    retry_count     INT          NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    published_at    TIMESTAMPTZ
    );

CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox_events (status, created_at)
    WHERE status = 'PENDING';