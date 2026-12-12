CREATE TABLE IF NOT EXISTS notices (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course      VARCHAR(20)  NOT NULL,
    title       VARCHAR(120) NOT NULL,
    body        TEXT         NOT NULL,
    author      VARCHAR(60)  NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
