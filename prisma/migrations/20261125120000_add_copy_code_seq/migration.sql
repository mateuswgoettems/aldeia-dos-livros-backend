CREATE SEQUENCE "copy_code_seq";
SELECT setval('copy_code_seq', COALESCE((SELECT MAX(code::bigint) FROM "Copy" WHERE code ~ '^[0-9]+$'), 0) + 1, false);
