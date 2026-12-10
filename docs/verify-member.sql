-- In the D1 Console for lucky-anatomy-db, replace FIREBASE_UID_HERE
-- with the test user's UID from Firebase Authentication > Users.
WITH identity(id) AS (
  SELECT 'firebase/lucky-anatomy-c12eb/FIREBASE_UID_HERE'
), target(uid) AS (
  SELECT COALESCE(
    (SELECT uid FROM google_links WHERE identity = identity.id),
    identity.id
  ) FROM identity
)
SELECT COUNT(m.uid) AS member_rows,
       COUNT(a.uid) AS access_rows,
       datetime(m.joined, 'unixepoch') AS joined_utc,
       datetime(a.trial_end, 'unixepoch') AS trial_end_utc,
       (a.trial_end - m.joined) / 3600.0 AS trial_hours
FROM target
LEFT JOIN members AS m ON m.uid = target.uid
LEFT JOIN member_access AS a ON a.uid = target.uid;
