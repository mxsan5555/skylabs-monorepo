-- Label only: the vendor role's display name becomes "Vendor". Its key (`member`), its permissions and
-- every user's assignment are untouched. Idempotent; leaves a custom name an admin chose alone.
UPDATE "Role" SET "name" = 'Vendor' WHERE "key" = 'member' AND "name" = 'Member';
